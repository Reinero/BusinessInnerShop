import { createHash } from 'node:crypto';
import * as XLSX from 'xlsx';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import {
  AuthorizationSDK,
  DRIZZLE_DATABASE,
  type PostgresJsDatabase,
  type UserSimpleDTO,
} from '@lark-apaas/fullstack-nestjs-core';
import { and, asc, count, desc, eq, inArray, isNull, lte, min, ne, sql, sum } from 'drizzle-orm';

import {
  ORDER_ACTIONS,
  ORDER_STATUSES,
  type CartItemInput,
  type CatalogResponse,
  type InventoryOverviewItem,
  type InventoryOverviewResponse,
  type OperationsAdminListResponse,
  type OperationsAdminView,
  type PurchaseIdentityListResponse,
  type OrderAction,
  type OrderActionResponse,
  type OrderItemView,
  type OrderListResponse,
  type OrderStatus,
  type OrderView,
  type ShippingInfoRequest,
  type SubmitOrderRequest,
  type SubmitOrderResponse,
} from '@shared/api.interface';
import {
  inventoryBatches,
  orderActionCommands,
  orderItems,
  orders,
  orderSubmitCommands,
  products,
  purchaseSettings,
} from '@server/database/schema';

type OrderRow = typeof orders.$inferSelect;
type OrderItemRow = typeof orderItems.$inferSelect;
type PurchaseSettingsRow = typeof purchaseSettings.$inferSelect;

interface CatalogAggregateRow {
  id: string;
  skuCode: string;
  name: string;
  specification: string;
  category: string;
  priceCents: number;
  isSample: boolean;
  availableQty: string | null;
  nearestExpiryDate: string | null;
  batchCount: number;
}

interface InventoryAggregateRow extends CatalogAggregateRow {
  initialQty: string | null;
  reservedQty: string | null;
  soldQty: string | null;
}

@Injectable()
export class PurchaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger: Logger = new Logger(PurchaseService.name);
  private expiryTimer: ReturnType<typeof setInterval> | undefined;

  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: PostgresJsDatabase,
    private readonly authorizationSDK: AuthorizationSDK,
  ) {}

  onModuleInit(): void {
    this.expiryTimer = setInterval(() => {
      void this.expireUnfinishedOrders();
    }, 30_000);
    this.expiryTimer.unref();
    void this.expireUnfinishedOrders();
  }

  onModuleDestroy(): void {
    if (this.expiryTimer) clearInterval(this.expiryTimer);
  }

  private async expireUnfinishedOrders(): Promise<void> {
    try {
      const expiredRows: Pick<OrderRow, 'id'>[] = await this.db
        .select({ id: orders.id })
        .from(orders)
        .where(and(
          eq(orders.status, 'SUBMITTED'),
          isNull(orders.shippingInfoCompletedAt),
          lte(orders.createdAt, new Date(Date.now() - 15 * 60 * 1000)),
        ))
        .orderBy(asc(orders.createdAt), asc(orders.id))
        .limit(100);
      await Promise.all(expiredRows.map((order: Pick<OrderRow, 'id'>) =>
        this.insertActionCommand(
          order.id,
          'CANCEL',
          '__system_shipping_expiry__',
          true,
          `shipping-expiry-${order.id}`,
        )));
    } catch (error: unknown) {
      this.logger.error(
        '清理超时未填写收货信息订单失败',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  async listOperationsAdmins(): Promise<OperationsAdminListResponse> {
    const response = await this.authorizationSDK.members.list('purchase_ops_admin', {
      type: 'User',
      page: 1,
      pageSize: 200,
    });
    return {
      admins: (response.members.userList ?? []).map((user: UserSimpleDTO) => ({
        userId: user.userID ?? user.miaodaUserID ?? '',
        name: this.resolveI18nName(user.name),
        avatar: user.avatar ?? null,
        email: user.email ?? null,
      })).filter((user) => Boolean(user.userId)),
      total: response.total,
    };
  }

  async listPurchaseIdentities(): Promise<PurchaseIdentityListResponse> {
    await this.ensureEmployeeRole();
    const [employeeResponse, adminResponse] = await Promise.all([
      this.authorizationSDK.members.list('purchase_employee', { page: 1, pageSize: 200 }),
      this.authorizationSDK.members.list('purchase_ops_admin', { page: 1, pageSize: 200 }),
    ]);
    return {
      employees: this.mapRoleUsers(employeeResponse.members.userList ?? []),
      admins: this.mapRoleUsers(adminResponse.members.userList ?? []),
      adminBroadScope: Boolean(
        adminResponse.members.allEmployees
        || adminResponse.members.public
        || adminResponse.members.presetGroup?.isContainsAdmin
        || (adminResponse.members.departmentList?.length ?? 0) > 0
        || (adminResponse.members.groupChatList?.length ?? 0) > 0,
      ),
    };
  }

  async addRoleMember(roleId: string, userIdInput: string): Promise<void> {
    const userId = String(userIdInput ?? '').trim();
    if (!userId) throw new BadRequestException('请选择员工');
    if (roleId === 'purchase_employee') await this.ensureEmployeeRole();
    await this.authorizationSDK.members.add(roleId, {
      members: { userList: [{ userID: userId }] },
    });
  }

  async removeRoleMember(roleId: string, userIdInput: string): Promise<void> {
    const userId = String(userIdInput ?? '').trim();
    if (!userId) throw new BadRequestException('员工 ID 无效');
    await this.authorizationSDK.members.remove(roleId, {
      members: { userList: [{ userID: userId }] },
    });
  }

  async hardenAdminRole(actorId: string): Promise<void> {
    const current = await this.authorizationSDK.members.list('purchase_ops_admin', {
      page: 1,
      pageSize: 200,
    });
    const userIds = new Set(
      (current.members.userList ?? [])
        .map((user: UserSimpleDTO) => user.userID ?? user.miaodaUserID ?? '')
        .filter(Boolean),
    );
    userIds.add(actorId);
    await this.authorizationSDK.members.clear('purchase_ops_admin');
    await this.authorizationSDK.members.add('purchase_ops_admin', {
      members: { userList: Array.from(userIds).map((userID) => ({ userID })) },
    });
  }

  private async ensureEmployeeRole(): Promise<void> {
    try {
      await this.authorizationSDK.roles.get('purchase_employee');
    } catch {
      try {
        await this.authorizationSDK.roles.create({
          role: {
            bizID: 'purchase_employee',
            name: '内购员工',
            description: '允许访问员工内购、本人订单与收货信息',
          },
        });
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        if (!message.toLowerCase().includes('exist')) throw error;
      }
    }
  }

  private mapRoleUsers(users: UserSimpleDTO[]): OperationsAdminView[] {
    return users.map((user: UserSimpleDTO) => ({
      userId: user.userID ?? user.miaodaUserID ?? '',
      name: this.resolveI18nName(user.name),
      avatar: user.avatar ?? null,
      email: user.email ?? null,
    })).filter((user: OperationsAdminView) => Boolean(user.userId));
  }

  async addOperationsAdmin(userIdInput: string): Promise<OperationsAdminListResponse> {
    const userId = String(userIdInput ?? '').trim();
    if (!userId) throw new BadRequestException('请选择要添加的员工');
    await this.authorizationSDK.members.add('purchase_ops_admin', {
      members: { userList: [{ userID: userId }] },
    });
    return this.listOperationsAdmins();
  }

  async removeOperationsAdmin(
    actorId: string,
    targetUserIdInput: string,
  ): Promise<OperationsAdminListResponse> {
    const targetUserId = String(targetUserIdInput ?? '').trim();
    if (!targetUserId) throw new BadRequestException('管理员 ID 无效');
    if (actorId === targetUserId) {
      throw new ForbiddenException('不能移除自己的管理员权限，请由其他管理员操作');
    }
    await this.authorizationSDK.members.remove('purchase_ops_admin', {
      members: { userList: [{ userID: targetUserId }] },
    });
    return this.listOperationsAdmins();
  }

  private resolveI18nName(name: UserSimpleDTO['name']): string {
    if (!name) return '未命名员工';
    return name['zh_cn'] ?? name['2052'] ?? Object.values(name)[0] ?? '未命名员工';
  }

  async getCatalog(): Promise<CatalogResponse> {
    await this.expireUnfinishedOrders();
    const rows: CatalogAggregateRow[] = await this.db
      .select({
        id: products.id,
        skuCode: products.skuCode,
        name: products.name,
        specification: products.specification,
        category: products.category,
        priceCents: products.priceCents,
        isSample: products.isSample,
        availableQty: sum(inventoryBatches.availableQty),
        nearestExpiryDate: min(inventoryBatches.expiryDate),
        batchCount: count(inventoryBatches.id),
      })
      .from(products)
      .leftJoin(inventoryBatches, eq(inventoryBatches.productId, products.id))
      .where(eq(products.isActive, true))
      .groupBy(
        products.id,
        products.skuCode,
        products.name,
        products.specification,
        products.category,
        products.priceCents,
        products.isSample,
      )
      .orderBy(asc(products.category), asc(products.name));

    const settingsRows: PurchaseSettingsRow[] = await this.db
      .select()
      .from(purchaseSettings)
      .where(eq(purchaseSettings.id, 1))
      .limit(1);
    const settings: PurchaseSettingsRow | undefined = settingsRows[0];
    if (!settings) throw new NotFoundException('内购规则尚未配置');

    return {
      products: rows.map((row: CatalogAggregateRow) => ({
        id: row.id,
        skuCode: row.skuCode,
        name: row.name,
        specification: row.specification,
        category: row.category,
        priceCents: row.priceCents,
        isSample: row.isSample,
        availableQty: Number(row.availableQty ?? 0),
        nearestExpiryDate: row.nearestExpiryDate,
        batchCount: Number(row.batchCount),
      })),
      settings: {
        minimumRegularQty: settings.minimumRegularQty,
        baseShippingFeeCents: settings.baseShippingFeeCents,
        extraRegularFeeCents: settings.extraRegularFeeCents,
        sampleFeeCents: settings.sampleFeeCents,
        maximumQtyPerSku: settings.maximumQtyPerSku,
        shippingRegion: settings.shippingRegion,
      },
    };
  }

  async submitOrder(
    buyerId: string,
    buyerName: string,
    request: SubmitOrderRequest,
  ): Promise<SubmitOrderResponse> {
    const items: CartItemInput[] = this.normalizeItems(request.items);
    const idempotencyKey: string = this.validateIdempotencyKey(request.idempotencyKey);
    const requestHash: string = createHash('sha256')
      .update(JSON.stringify(items))
      .digest('hex');

    const existingRows: OrderRow[] = await this.db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.buyerId, buyerId),
          eq(orders.idempotencyKey, idempotencyKey),
        ),
      )
      .limit(1);
    const replayed: boolean = existingRows.length > 0;

    try {
      await this.db
        .insert(orderSubmitCommands)
        .values({
          buyerId,
          buyerName: buyerName || '飞书员工',
          idempotencyKey,
          requestHash,
          cart: items,
        })
        .onConflictDoNothing();
    } catch (error: unknown) {
      this.translateDatabaseError(error);
    }

    const createdRows: OrderRow[] = await this.db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.buyerId, buyerId),
          eq(orders.idempotencyKey, idempotencyKey),
        ),
      )
      .limit(1);
    const created: OrderRow | undefined = createdRows[0];
    if (!created) throw new ConflictException('订单提交结果尚未生成，请稍后重试');

    if (created.requestHash !== requestHash) {
      throw new ConflictException('同一幂等键不能提交不同的购物车');
    }

    return {
      order: await this.buildOrderView(created),
      replayed,
    };
  }

  async listMyOrders(buyerId: string): Promise<OrderListResponse> {
    await this.expireUnfinishedOrders();
    const rows: OrderRow[] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.buyerId, buyerId))
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(50);
    return { orders: await this.buildOrderViews(rows) };
  }

  async getMyOrder(orderId: string, buyerId: string): Promise<OrderView> {
    await this.expireUnfinishedOrders();
    return this.getOrderView(orderId, buyerId);
  }

  async updateShippingInfo(
    orderId: string,
    buyerId: string,
    input: ShippingInfoRequest,
  ): Promise<OrderActionResponse> {
    await this.expireUnfinishedOrders();
    const shippingInfo: ShippingInfoRequest = this.normalizeShippingInfo(input);
    const updatedRows: OrderRow[] = await this.db
      .update(orders)
      .set({
        ...shippingInfo,
        shippingInfoCompletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(
        eq(orders.id, orderId),
        eq(orders.buyerId, buyerId),
        inArray(orders.status, ['SUBMITTED', 'CONFIRMED']),
        sql`(${orders.shippingInfoCompletedAt} IS NOT NULL OR ${orders.createdAt} + INTERVAL '15 minutes' > CURRENT_TIMESTAMP)`,
      ))
      .returning();
    if (!updatedRows[0]) {
      const ownedRows: OrderRow[] = await this.db
        .select()
        .from(orders)
        .where(and(eq(orders.id, orderId), eq(orders.buyerId, buyerId)))
        .limit(1);
      if (!ownedRows[0]) throw new NotFoundException('订单不存在');
      if (ownedRows[0].status === 'CANCELLED' && !ownedRows[0].shippingInfoCompletedAt) {
        throw new ConflictException('已超过 15 分钟填写时限，订单已自动取消并恢复库存');
      }
      throw new ConflictException('订单已进入配货阶段，收货信息不能再修改');
    }
    return { order: await this.buildOrderView(updatedRows[0]) };
  }

  async cancelMyOrder(
    orderId: string,
    buyerId: string,
    idempotencyKeyInput: string,
  ): Promise<OrderActionResponse> {
    const idempotencyKey: string = this.validateIdempotencyKey(idempotencyKeyInput);
    const ownedRows: OrderRow[] = await this.db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.buyerId, buyerId)))
      .limit(1);
    if (!ownedRows[0]) throw new NotFoundException('订单不存在');

    await this.insertActionCommand(orderId, 'CANCEL', buyerId, false, idempotencyKey);
    return { order: await this.getOrderView(orderId, buyerId) };
  }

  async listOperationsOrders(): Promise<OrderListResponse> {
    await this.expireUnfinishedOrders();
    const rows: OrderRow[] = await this.db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(100);
    return { orders: await this.buildOrderViews(rows) };
  }

  async performOperationsAction(
    orderId: string,
    actorId: string,
    actionInput: string,
    idempotencyKeyInput: string,
  ): Promise<OrderActionResponse> {
    const action: OrderAction = this.toOrderAction(actionInput);
    const idempotencyKey: string = this.validateIdempotencyKey(idempotencyKeyInput);
    await this.insertActionCommand(orderId, action, actorId, true, idempotencyKey);
    return { order: await this.getOrderView(orderId) };
  }

  async getInventoryOverview(): Promise<InventoryOverviewResponse> {
    const rows: InventoryAggregateRow[] = await this.db
      .select({
        id: products.id,
        skuCode: products.skuCode,
        name: products.name,
        specification: products.specification,
        category: products.category,
        priceCents: products.priceCents,
        isSample: products.isSample,
        initialQty: sum(inventoryBatches.initialQty),
        availableQty: sum(inventoryBatches.availableQty),
        reservedQty: sum(inventoryBatches.reservedQty),
        soldQty: sum(inventoryBatches.soldQty),
        nearestExpiryDate: min(inventoryBatches.expiryDate),
        batchCount: count(inventoryBatches.id),
      })
      .from(products)
      .leftJoin(inventoryBatches, eq(inventoryBatches.productId, products.id))
      .groupBy(
        products.id,
        products.skuCode,
        products.name,
        products.specification,
        products.category,
        products.priceCents,
        products.isSample,
      )
      .orderBy(asc(products.category), asc(products.name));

    const items: InventoryOverviewItem[] = rows.map((row: InventoryAggregateRow) => ({
      id: row.id,
      skuCode: row.skuCode,
      name: row.name,
      specification: row.specification,
      category: row.category,
      priceCents: row.priceCents,
      isSample: row.isSample,
      initialQty: Number(row.initialQty ?? 0),
      availableQty: Number(row.availableQty ?? 0),
      reservedQty: Number(row.reservedQty ?? 0),
      soldQty: Number(row.soldQty ?? 0),
      nearestExpiryDate: row.nearestExpiryDate,
      batchCount: Number(row.batchCount),
    }));

    return {
      items,
      totalInitialQty: items.reduce(
        (total: number, item: InventoryOverviewItem) => total + item.initialQty,
        0,
      ),
      totalAvailableQty: items.reduce(
        (total: number, item: InventoryOverviewItem) => total + item.availableQty,
        0,
      ),
      totalReservedQty: items.reduce(
        (total: number, item: InventoryOverviewItem) => total + item.reservedQty,
        0,
      ),
      totalSoldQty: items.reduce(
        (total: number, item: InventoryOverviewItem) => total + item.soldQty,
        0,
      ),
    };
  }

  async exportOperationsOrders(): Promise<Buffer> {
    const rows: OrderRow[] = await this.db
      .select()
      .from(orders)
      .where(ne(orders.status, 'CANCELLED'))
      .orderBy(asc(orders.createdAt), asc(orders.id))
      .limit(5000);
    const orderViews: OrderView[] = await this.buildOrderViews(rows);
    const exportRows: Record<string, string | number>[] = orderViews.flatMap((order: OrderView) => (
      order.items.map((item: OrderItemView) => ({
        订单号: order.orderNo,
        订单状态: this.orderStatusLabel(order.status),
        下单时间: order.createdAt.replace('T', ' ').slice(0, 19),
        员工姓名: order.buyerName,
        收货人: order.shippingInfo?.recipientName ?? '待登记',
        手机号码: order.shippingInfo?.mobile ?? '',
        省份: order.shippingInfo?.province ?? '',
        城市: order.shippingInfo?.city ?? '',
        区县: order.shippingInfo?.district ?? '',
        详细地址: order.shippingInfo?.addressDetail ?? '',
        商品编码: item.skuCode,
        商品名称: item.productName,
        规格: item.specification,
        类别: item.category,
        数量: item.quantity,
        单价: item.unitPriceCents / 100,
        商品小计: item.subtotalCents / 100,
        订单邮费: order.shippingFeeCents / 100,
        订单应付金额: order.payableAmountCents / 100,
      }))
    ));
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportRows.length > 0
      ? exportRows
      : [{ 提示: '当前没有可供货的未取消订单' }]);
    worksheet['!cols'] = [
      { wch: 28 }, { wch: 12 }, { wch: 20 }, { wch: 12 }, { wch: 12 },
      { wch: 16 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 36 },
      { wch: 18 }, { wch: 42 }, { wch: 18 }, { wch: 10 }, { wch: 8 },
      { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 14 },
    ];
    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '供货订单');
    return Buffer.from(XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }));
  }

  private normalizeItems(itemsInput: CartItemInput[]): CartItemInput[] {
    if (!Array.isArray(itemsInput) || itemsInput.length === 0 || itemsInput.length > 50) {
      throw new BadRequestException('购物车需包含 1 至 50 个商品');
    }
    const items: CartItemInput[] = itemsInput.map((item: CartItemInput) => ({
      productId: String(item.productId ?? '').trim(),
      quantity: Number(item.quantity),
    }));
    const productIds: Set<string> = new Set<string>();
    for (const item of items) {
      if (!item.productId || !Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new BadRequestException('商品和购买数量无效');
      }
      if (productIds.has(item.productId)) {
        throw new BadRequestException('购物车中存在重复商品');
      }
      productIds.add(item.productId);
    }
    return items.sort((left: CartItemInput, right: CartItemInput) =>
      left.productId.localeCompare(right.productId));
  }

  private normalizeShippingInfo(input: ShippingInfoRequest): ShippingInfoRequest {
    const normalized: ShippingInfoRequest = {
      recipientName: String(input?.recipientName ?? '').trim(),
      mobile: String(input?.mobile ?? '').replace(/\s+/gu, ''),
      province: String(input?.province ?? '').trim().replace(/^广东$/u, '广东省'),
      city: String(input?.city ?? '').trim(),
      district: String(input?.district ?? '').trim(),
      addressDetail: String(input?.addressDetail ?? '').trim(),
    };
    if (normalized.recipientName.length < 2 || normalized.recipientName.length > 30) {
      throw new BadRequestException('请填写 2 至 30 个字符的收货人姓名');
    }
    if (!/^1[3-9]\d{9}$/u.test(normalized.mobile)) {
      throw new BadRequestException('请填写有效的中国大陆手机号码');
    }
    if (normalized.province !== '广东省') {
      throw new BadRequestException('当前内购仅支持广东省内配送');
    }
    if (!normalized.city || normalized.city.length > 30
      || !normalized.district || normalized.district.length > 30) {
      throw new BadRequestException('请完整填写城市和区县');
    }
    if (normalized.addressDetail.length < 5 || normalized.addressDetail.length > 200) {
      throw new BadRequestException('详细地址需填写 5 至 200 个字符');
    }
    return normalized;
  }

  private orderStatusLabel(status: OrderStatus): string {
    if (status === 'SUBMITTED') return '待确认';
    if (status === 'CONFIRMED') return '待配货';
    if (status === 'FULFILLING') return '配货中';
    if (status === 'COMPLETED') return '已完成';
    return '已取消';
  }

  private validateIdempotencyKey(value: string): string {
    const key: string = String(value ?? '').trim();
    if (!/^[A-Za-z0-9_-]{8,128}$/u.test(key)) {
      throw new BadRequestException('幂等键格式无效');
    }
    return key;
  }

  private toOrderAction(value: string): OrderAction {
    if (value === ORDER_ACTIONS[0]) return ORDER_ACTIONS[0];
    if (value === ORDER_ACTIONS[1]) return ORDER_ACTIONS[1];
    if (value === ORDER_ACTIONS[2]) return ORDER_ACTIONS[2];
    if (value === ORDER_ACTIONS[3]) return ORDER_ACTIONS[3];
    throw new BadRequestException('不支持的订单操作');
  }

  private toOrderStatus(value: string): OrderStatus {
    if (value === ORDER_STATUSES[0]) return ORDER_STATUSES[0];
    if (value === ORDER_STATUSES[1]) return ORDER_STATUSES[1];
    if (value === ORDER_STATUSES[2]) return ORDER_STATUSES[2];
    if (value === ORDER_STATUSES[3]) return ORDER_STATUSES[3];
    if (value === ORDER_STATUSES[4]) return ORDER_STATUSES[4];
    throw new ConflictException(`未知订单状态：${value}`);
  }

  private async insertActionCommand(
    orderId: string,
    action: OrderAction,
    actorId: string,
    isAdmin: boolean,
    idempotencyKey: string,
  ): Promise<void> {
    try {
      await this.db
        .insert(orderActionCommands)
        .values({ orderId, action, actorId, isAdmin, idempotencyKey })
        .onConflictDoNothing();
    } catch (error: unknown) {
      this.translateDatabaseError(error);
    }
  }

  private async getOrderView(orderId: string, buyerId?: string): Promise<OrderView> {
    const rows: OrderRow[] = buyerId
      ? await this.db
          .select()
          .from(orders)
          .where(and(eq(orders.id, orderId), eq(orders.buyerId, buyerId)))
          .limit(1)
      : await this.db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    const row: OrderRow | undefined = rows[0];
    if (!row) throw new NotFoundException('订单不存在');
    return this.buildOrderView(row);
  }

  private async buildOrderViews(rows: OrderRow[]): Promise<OrderView[]> {
    return Promise.all(rows.map((row: OrderRow) => this.buildOrderView(row)));
  }

  private async buildOrderView(row: OrderRow): Promise<OrderView> {
    const itemRows: OrderItemRow[] = await this.db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, row.id))
      .orderBy(asc(orderItems.createdAt), asc(orderItems.id));
    const items: OrderItemView[] = itemRows.map((item: OrderItemRow) => ({
      id: item.id,
      productId: item.productId,
      skuCode: item.skuCode,
      productName: item.productName,
      specification: item.specification,
      category: item.category,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
      subtotalCents: item.subtotalCents,
    }));
    return {
      id: row.id,
      orderNo: row.orderNo,
      buyerName: row.buyerName,
      status: this.toOrderStatus(row.status),
      totalItemQty: row.totalItemQty,
      totalAmountCents: row.totalAmountCents,
      shippingFeeCents: row.shippingFeeCents,
      payableAmountCents: row.payableAmountCents,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      shippingInfoExpiresAt: new Date(row.createdAt.getTime() + 15 * 60 * 1000).toISOString(),
      shippingInfo: row.shippingInfoCompletedAt
        && row.recipientName
        && row.mobile
        && row.province
        && row.city
        && row.district
        && row.addressDetail
        ? {
            recipientName: row.recipientName,
            mobile: row.mobile,
            province: row.province,
            city: row.city,
            district: row.district,
            addressDetail: row.addressDetail,
            completedAt: row.shippingInfoCompletedAt.toISOString(),
          }
        : null,
      items,
    };
  }

  private translateDatabaseError(error: unknown): never {
    const message: string = error instanceof Error ? error.message : String(error);
    const stack: string = error instanceof Error ? error.stack ?? message : message;
    this.logger.error('订单数据库命令执行失败', stack);
    if (message.includes('INSUFFICIENT_STOCK')) {
      throw new ConflictException(`库存不足：${message.split('INSUFFICIENT_STOCK:')[1] ?? ''}`);
    }
    if (message.includes('IDEMPOTENCY_CONFLICT')) {
      throw new ConflictException('同一幂等键不能提交不同的购物车');
    }
    if (message.includes('MINIMUM_REGULAR_QTY')) {
      throw new BadRequestException('每单至少购买两件正装');
    }
    if (message.includes('INVALID_ORDER_TRANSITION')) {
      throw new ConflictException('订单当前状态不允许此操作');
    }
    if (message.includes('SHIPPING_INFO_REQUIRED')) {
      throw new ConflictException('订单尚未登记收货信息，不能确认');
    }
    if (message.includes('ORDER_ACCESS_DENIED')) {
      throw new NotFoundException('订单不存在');
    }
    if (
      message.includes('EMPTY_CART')
      || message.includes('INVALID_CART_ITEM')
      || message.includes('DUPLICATE_PRODUCT')
      || message.includes('PRODUCT_NOT_FOUND_OR_INACTIVE')
    ) {
      throw new BadRequestException('购物车商品或数量无效');
    }
    throw new ConflictException('库存状态发生变化，请刷新后重试');
  }
}
