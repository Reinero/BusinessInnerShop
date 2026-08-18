import { createHash, randomUUID } from 'node:crypto';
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
  FileService as MiaodaFileService,
  type PostgresJsDatabase,
  type SearchUserEntity,
  type UserSimpleDTO,
} from '@lark-apaas/fullstack-nestjs-core';
import { and, asc, count, desc, eq, inArray, isNull, lte, max, min, ne, sql, sum } from 'drizzle-orm';

import {
  ORDER_ACTIONS,
  OPERATIONS_ORDER_EXPORT_FORMATS,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  type CartItemInput,
  type CatalogResponse,
  type AddOperationsAdminRequest,
  type AddOrderAttachmentRequest,
  type BaseExportListResponse,
  type BaseExportView,
  type BatchConfirmFailure,
  type BatchConfirmOrdersResponse,
  type CommitSupplyImportRequest,
  type InventoryBatchOverviewItem,
  type InventoryOverviewItem,
  type InventoryOverviewResponse,
  type OperationsAdminListResponse,
  type OperationsAdminView,
  type PurchaseActivityView,
  type PurchaseIdentityListResponse,
  type OrderAction,
  type OrderActionResponse,
  type OrderItemView,
  type OrderListResponse,
  type OrderStatus,
  type OrderView,
  type OperationsBaseSyncView,
  type OperationsOrderExportFormat,
  type ProductMutationRequest,
  type ShippingInfoRequest,
  type ShippingAddressListResponse,
  type SupplyImportAction,
  type SupplyImportCommitResponse,
  type SupplyImportPreviewResponse,
  type SupplyImportResolution,
  type SupplyImportRow,
  type SubmitOrderRequest,
  type SubmitOrderResponse,
  type SyncOperationsAdminProfilesRequest,
} from '@shared/api.interface';
import {
  adminProfiles,
  inventoryAllocations,
  inventoryBatches,
  orderAttachments,
  orderActionCommands,
  orderItems,
  orders,
  orderSubmitCommands,
  products,
  purchaseSettings,
  supplyImportEvents,
  userShippingAddresses,
} from '@server/database/schema';
import { FeishuBaseSyncService } from './feishu-base-sync.service';
import {
  buildOperationsOrdersWorkbook,
  formatBeijingDateTime,
  type PurchaseExportLine,
} from './purchase-export';

type OrderRow = typeof orders.$inferSelect;
type OrderItemRow = typeof orderItems.$inferSelect;
type PurchaseSettingsRow = typeof purchaseSettings.$inferSelect;

interface CatalogAggregateRow {
  id: string;
  skuCode: string;
  barcode: string | null;
  styleCode: string | null;
  name: string;
  specification: string;
  category: string;
  priceCents: number;
  isSample: boolean;
  availableQty: string | null;
  nearestExpiryDate: string | null;
  batchCount: number;
  isActive: boolean;
}

export interface UploadedSpreadsheet {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

interface InventoryAggregateRow extends CatalogAggregateRow {
  initialQty: string | null;
  reservedQty: string | null;
  soldQty: string | null;
}

interface InventoryBatchRow {
  id: string;
  skuCode: string;
  barcode: string | null;
  styleCode: string | null;
  name: string;
  specification: string;
  category: string;
  priceCents: number;
  isSample: boolean;
  productIsActive: boolean;
  batchId: string;
  batchCode: string;
  sourceRow: number;
  productionDate: string | null;
  expiryDate: string | null;
  initialQty: number;
  availableQty: number;
  reservedQty: number;
  soldQty: number;
  batchIsActive: boolean;
  isExpired: boolean;
}

interface OrderExportAllocation {
  batchCode: string;
  productionDate: string | null;
  quantity: number;
}

const SHIPPING_INFO_TIMEOUT_MINUTES = 30;
const OPERATIONS_ORDER_QUERY_LIMIT = 5000;

@Injectable()
export class PurchaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger: Logger = new Logger(PurchaseService.name);
  private expiryTimer: ReturnType<typeof setInterval> | undefined;

  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: PostgresJsDatabase,
    private readonly authorizationSDK: AuthorizationSDK,
    private readonly fileService: MiaodaFileService,
    private readonly baseSyncService: FeishuBaseSyncService,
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
          lte(
            orders.createdAt,
            new Date(Date.now() - SHIPPING_INFO_TIMEOUT_MINUTES * 60 * 1000),
          ),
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
      if (expiredRows.length > 0) await this.syncInventoryToBase();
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
      admins: await this.mapRoleUsers(response.members.userList ?? []),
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
      employees: await this.mapRoleUsers(employeeResponse.members.userList ?? []),
      admins: await this.mapRoleUsers(adminResponse.members.userList ?? []),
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

  private async mapRoleUsers(users: UserSimpleDTO[]): Promise<OperationsAdminView[]> {
    const mapped: OperationsAdminView[] = users.map((user: UserSimpleDTO) => ({
      userId: user.userID ?? user.miaodaUserID ?? '',
      name: this.resolveI18nName(user.name),
      avatar: user.avatar ?? null,
      email: user.email ?? null,
    })).filter((user: OperationsAdminView) => Boolean(user.userId));
    if (mapped.length === 0) return mapped;
    const profiles = await this.db
      .select()
      .from(adminProfiles)
      .where(inArray(adminProfiles.userId, mapped.map((user) => user.userId)));
    const profileMap = new Map(profiles.map((profile) => [profile.userId, profile]));
    return mapped.map((user) => {
      const profile = profileMap.get(user.userId);
      return {
        ...user,
        name: user.name === '未命名员工' ? profile?.name ?? user.name : user.name,
        avatar: user.avatar ?? profile?.avatar ?? null,
        email: user.email ?? profile?.email ?? null,
      };
    });
  }

  async addOperationsAdmin(input: AddOperationsAdminRequest): Promise<OperationsAdminListResponse> {
    const userId = String(input.userId ?? '').trim();
    if (!userId) throw new BadRequestException('请选择要添加的员工');
    await this.authorizationSDK.members.add('purchase_ops_admin', {
      members: { userList: [{ userID: userId }] },
    });
    let name = String(input.name ?? '').trim();
    let avatar = input.avatar ?? null;
    let email = input.email ?? null;
    if (!name) {
      try {
        const search = await this.authorizationSDK.search.search({ query: userId, pageSize: 20 });
        const matched: SearchUserEntity | undefined = search.result.userResult?.items?.find(
          (user: SearchUserEntity) => (user.userID ?? user.miaodaUserID) === userId,
        );
        if (matched) {
          name = this.resolveI18nName(matched.name);
          avatar = matched.avatar ?? avatar;
          email = matched.email ?? email;
        }
      } catch (error: unknown) {
        this.logger.warn(`管理员资料回查失败：${error instanceof Error ? error.message : String(error)}`);
      }
    }
    if (name && name !== '未命名员工') {
      await this.db.insert(adminProfiles).values({
        userId,
        name,
        avatar,
        email,
      }).onConflictDoUpdate({
        target: adminProfiles.userId,
        set: { name, avatar, email, updatedAt: new Date() },
      });
    }
    return this.listOperationsAdmins();
  }

  async syncOperationsAdminProfiles(
    input: SyncOperationsAdminProfilesRequest,
  ): Promise<OperationsAdminListResponse> {
    const requestedProfiles = Array.isArray(input?.admins) ? input.admins.slice(0, 200) : [];
    if (requestedProfiles.length === 0) return this.listOperationsAdmins();
    const roleMembers = await this.authorizationSDK.members.list('purchase_ops_admin', {
      type: 'User',
      page: 1,
      pageSize: 200,
    });
    const roleUserIds = new Set(
      (roleMembers.members.userList ?? [])
        .map((user: UserSimpleDTO) => user.userID ?? user.miaodaUserID ?? '')
        .filter(Boolean),
    );
    const validProfiles = requestedProfiles.map((profile) => ({
      userId: String(profile.userId ?? '').trim(),
      name: String(profile.name ?? '').trim(),
      avatar: profile.avatar ?? null,
      email: profile.email ?? null,
    })).filter((profile) => (
      roleUserIds.has(profile.userId)
      && Boolean(profile.name)
      && profile.name !== '未命名员工'
    ));
    await Promise.all(validProfiles.map((profile) => this.db.insert(adminProfiles).values({
      userId: profile.userId,
      name: profile.name,
      avatar: profile.avatar,
      email: profile.email,
    }).onConflictDoUpdate({
      target: adminProfiles.userId,
      set: {
        name: profile.name,
        avatar: profile.avatar,
        email: profile.email,
        updatedAt: new Date(),
      },
    })));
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

  async getPurchaseActivity(): Promise<PurchaseActivityView> {
    const settingsRows: Pick<PurchaseSettingsRow, 'activityEnabled' | 'updatedAt'>[] =
      await this.db
        .select({
          activityEnabled: purchaseSettings.activityEnabled,
          updatedAt: purchaseSettings.updatedAt,
        })
        .from(purchaseSettings)
        .where(eq(purchaseSettings.id, 1))
        .limit(1);
    const settings = settingsRows[0];
    if (!settings) throw new NotFoundException('内购规则尚未配置');
    return {
      enabled: settings.activityEnabled,
      updatedAt: settings.updatedAt.toISOString(),
    };
  }

  async updatePurchaseActivity(enabled: boolean): Promise<PurchaseActivityView> {
    if (typeof enabled !== 'boolean') {
      throw new BadRequestException('活动状态必须是布尔值');
    }
    const updatedRows: Pick<PurchaseSettingsRow, 'activityEnabled' | 'updatedAt'>[] =
      await this.db
        .update(purchaseSettings)
        .set({ activityEnabled: enabled, updatedAt: new Date() })
        .where(eq(purchaseSettings.id, 1))
        .returning({
          activityEnabled: purchaseSettings.activityEnabled,
          updatedAt: purchaseSettings.updatedAt,
        });
    const settings = updatedRows[0];
    if (!settings) throw new NotFoundException('内购规则尚未配置');
    return {
      enabled: settings.activityEnabled,
      updatedAt: settings.updatedAt.toISOString(),
    };
  }

  async getCatalog(): Promise<CatalogResponse> {
    await this.expireUnfinishedOrders();
    const rows: CatalogAggregateRow[] = await this.db
      .select({
        id: products.id,
        skuCode: products.skuCode,
        barcode: products.barcode,
        styleCode: products.styleCode,
        name: products.name,
        specification: products.specification,
        category: products.category,
        priceCents: products.priceCents,
        isSample: products.isSample,
        availableQty: sum(inventoryBatches.availableQty),
        nearestExpiryDate: min(inventoryBatches.expiryDate),
        batchCount: count(inventoryBatches.id),
        isActive: products.isActive,
      })
      .from(products)
      .innerJoin(inventoryBatches, and(
        eq(inventoryBatches.productId, products.id),
        eq(inventoryBatches.isActive, true),
        sql`(${inventoryBatches.expiryDate} IS NULL OR ${inventoryBatches.expiryDate} >= CURRENT_DATE)`,
      ))
      .where(eq(products.isActive, true))
      .groupBy(
        products.id,
        products.skuCode,
        products.barcode,
        products.styleCode,
        products.name,
        products.specification,
        products.category,
        products.priceCents,
        products.isSample,
        products.isActive,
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
        barcode: row.barcode,
        styleCode: row.styleCode,
        name: row.name,
        specification: row.specification,
        category: row.category,
        priceCents: row.priceCents,
        isSample: row.isSample,
        availableQty: Number(row.availableQty ?? 0),
        nearestExpiryDate: row.nearestExpiryDate,
        batchCount: Number(row.batchCount),
        isActive: row.isActive,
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
      .update(JSON.stringify({ items }))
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
    const existing: OrderRow | undefined = existingRows[0];
    if (existing) {
      if (existing.requestHash !== requestHash) {
        throw new ConflictException('同一幂等键不能提交不同的购物车');
      }
      return {
        order: await this.buildOrderView(existing),
        replayed: true,
      };
    }

    let created: OrderRow | undefined;
    try {
      created = await this.db.transaction(async (tx) => {
        const activityRows: Pick<PurchaseSettingsRow, 'activityEnabled'>[] = await tx
          .select({ activityEnabled: purchaseSettings.activityEnabled })
          .from(purchaseSettings)
          .where(eq(purchaseSettings.id, 1))
          .limit(1)
          .for('share');
        if (!activityRows[0]?.activityEnabled) {
          throw new ConflictException('本期员工内购活动已结束，暂时无法提交新订单');
        }
        await tx.insert(orderSubmitCommands).values({
          buyerId,
          buyerName: buyerName || '飞书员工',
          idempotencyKey,
          requestHash,
          cart: items,
        }).onConflictDoNothing();
        const createdRows: OrderRow[] = await tx.select().from(orders).where(and(
          eq(orders.buyerId, buyerId),
          eq(orders.idempotencyKey, idempotencyKey),
        )).limit(1);
        const order = createdRows[0];
        if (!order) throw new ConflictException('订单提交结果尚未生成，请稍后重试');
        if (order.requestHash !== requestHash) {
          throw new ConflictException('同一幂等键不能提交不同的购物车');
        }
        return order;
      });
    } catch (error: unknown) {
      if (error instanceof BadRequestException || error instanceof ConflictException) throw error;
      this.translateDatabaseError(error);
    }
    if (!created) throw new ConflictException('订单提交结果尚未生成，请稍后重试');

    await this.syncInventoryToBase();

    return {
      order: await this.buildOrderView(created),
      replayed: false,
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
        inArray(orders.status, ['SUBMITTED', 'CASHIER_CONFIRMED', 'CONFIRMED']),
        sql`EXISTS (SELECT 1 FROM ${orderAttachments} WHERE ${orderAttachments.orderId} = ${orders.id})`,
        sql`(${orders.shippingInfoCompletedAt} IS NOT NULL OR ${orders.createdAt} + (${SHIPPING_INFO_TIMEOUT_MINUTES} * INTERVAL '1 minute') > CURRENT_TIMESTAMP)`,
      ))
      .returning();
    if (!updatedRows[0]) {
      const ownedRows: OrderRow[] = await this.db
        .select()
        .from(orders)
        .where(and(eq(orders.id, orderId), eq(orders.buyerId, buyerId)))
        .limit(1);
      if (!ownedRows[0]) throw new NotFoundException('订单不存在');
      const attachmentCount = await this.db.select({ value: count(orderAttachments.id) })
        .from(orderAttachments)
        .where(eq(orderAttachments.orderId, orderId));
      if (Number(attachmentCount[0]?.value ?? 0) === 0) {
        throw new BadRequestException('请先上传付款截图，再完成收货信息登记');
      }
      if (ownedRows[0].status === 'CANCELLED' && !ownedRows[0].shippingInfoCompletedAt) {
        throw new ConflictException(
          `已超过 ${SHIPPING_INFO_TIMEOUT_MINUTES} 分钟填写时限，订单已自动取消并恢复库存`,
        );
      }
      throw new ConflictException('订单已进入配货阶段，收货信息不能再修改');
    }
    const addressHash = this.shippingAddressHash(shippingInfo);
    await this.db.insert(userShippingAddresses).values({
      userId: buyerId,
      addressHash,
      recipientName: shippingInfo.recipientName,
      mobile: shippingInfo.mobile,
      province: shippingInfo.province,
      city: shippingInfo.city,
      district: shippingInfo.district,
      addressDetail: shippingInfo.addressDetail,
    }).onConflictDoUpdate({
      target: [userShippingAddresses.userId, userShippingAddresses.addressHash],
      set: {
        useCount: sql`${userShippingAddresses.useCount} + 1`,
        lastUsedAt: new Date(),
      },
    });
    return { order: await this.buildOrderView(updatedRows[0]) };
  }

  async listMyShippingAddresses(buyerId: string): Promise<ShippingAddressListResponse> {
    return this.getShippingAddressList(buyerId);
  }

  async updateMyShippingAddress(
    buyerId: string,
    addressId: string,
    input: ShippingInfoRequest,
  ): Promise<ShippingAddressListResponse> {
    const shippingInfo = this.normalizeShippingInfo(input);
    const addressHash = this.shippingAddressHash(shippingInfo);
    await this.db.transaction(async (tx) => {
      const ownedRows = await tx.select().from(userShippingAddresses).where(and(
        eq(userShippingAddresses.id, addressId),
        eq(userShippingAddresses.userId, buyerId),
      )).limit(1);
      const owned = ownedRows[0];
      if (!owned) throw new NotFoundException('收货地址不存在');

      const duplicateRows = await tx.select().from(userShippingAddresses).where(and(
        eq(userShippingAddresses.userId, buyerId),
        eq(userShippingAddresses.addressHash, addressHash),
        ne(userShippingAddresses.id, addressId),
      )).limit(1);
      const duplicate = duplicateRows[0];
      if (duplicate) {
        await tx.update(userShippingAddresses).set({
          useCount: sql`${userShippingAddresses.useCount} + ${owned.useCount}`,
          lastUsedAt: new Date(),
        }).where(eq(userShippingAddresses.id, duplicate.id));
        await tx.delete(userShippingAddresses).where(eq(userShippingAddresses.id, owned.id));
        return;
      }

      await tx.update(userShippingAddresses).set({
        addressHash,
        recipientName: shippingInfo.recipientName,
        mobile: shippingInfo.mobile,
        province: shippingInfo.province,
        city: shippingInfo.city,
        district: shippingInfo.district,
        addressDetail: shippingInfo.addressDetail,
        lastUsedAt: new Date(),
      }).where(and(
        eq(userShippingAddresses.id, addressId),
        eq(userShippingAddresses.userId, buyerId),
      ));
    });
    return this.getShippingAddressList(buyerId);
  }

  async deleteMyShippingAddress(
    buyerId: string,
    addressId: string,
  ): Promise<ShippingAddressListResponse> {
    const removed = await this.db.delete(userShippingAddresses).where(and(
      eq(userShippingAddresses.id, addressId),
      eq(userShippingAddresses.userId, buyerId),
    )).returning({ id: userShippingAddresses.id });
    if (!removed[0]) throw new NotFoundException('收货地址不存在');
    return this.getShippingAddressList(buyerId);
  }

  private async getShippingAddressList(buyerId: string): Promise<ShippingAddressListResponse> {
    const rows = await this.db.select().from(userShippingAddresses)
      .where(eq(userShippingAddresses.userId, buyerId))
      .orderBy(desc(userShippingAddresses.lastUsedAt), desc(userShippingAddresses.id))
      .limit(100);
    const uniqueRows = new Map<string, (typeof rows)[number]>();
    for (const row of rows) {
      const identity = this.shippingAddressIdentity(row);
      const existing = uniqueRows.get(identity);
      if (existing) {
        uniqueRows.set(identity, {
          ...existing,
          useCount: existing.useCount + row.useCount,
        });
        continue;
      }
      uniqueRows.set(identity, row);
    }
    return {
      addresses: [...uniqueRows.values()].slice(0, 20).map((row) => ({
        id: row.id,
        recipientName: row.recipientName,
        mobile: row.mobile,
        province: row.province,
        city: row.city,
        district: row.district,
        addressDetail: row.addressDetail,
        useCount: row.useCount,
        lastUsedAt: row.lastUsedAt.toISOString(),
      })),
    };
  }

  async addOrderAttachment(
    orderId: string,
    buyerId: string,
    input: AddOrderAttachmentRequest,
  ): Promise<OrderActionResponse> {
    const owned = await this.db.select().from(orders).where(and(
      eq(orders.id, orderId),
      eq(orders.buyerId, buyerId),
    )).limit(1);
    if (!owned[0]) throw new NotFoundException('订单不存在');
    if (owned[0].status === 'CANCELLED') throw new ConflictException('已取消订单不能上传付款附件');
    const countRows = await this.db.select({ value: count(orderAttachments.id) })
      .from(orderAttachments).where(eq(orderAttachments.orderId, orderId));
    if (Number(countRows[0]?.value ?? 0) >= 5) throw new BadRequestException('每个订单最多上传 5 个附件');
    const attachment = await this.validateOrderAttachmentInput(input);
    await this.db.insert(orderAttachments).values({
      orderId,
      uploaderId: buyerId,
      ...attachment,
    }).onConflictDoNothing();
    return { order: await this.getOrderView(orderId, buyerId) };
  }

  async removeOrderAttachment(
    orderId: string,
    attachmentId: string,
    buyerId: string,
  ): Promise<OrderActionResponse> {
    const removed = await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT ${orders.id} FROM ${orders} WHERE ${orders.id} = ${orderId} FOR UPDATE`);
      const owned = await tx.select().from(orders).where(and(
        eq(orders.id, orderId),
        eq(orders.buyerId, buyerId),
      )).limit(1);
      if (!owned[0]) throw new NotFoundException('订单不存在');
      if (owned[0].shippingInfoCompletedAt) {
        const attachmentCount = await tx.select({ value: count(orderAttachments.id) })
          .from(orderAttachments)
          .where(eq(orderAttachments.orderId, orderId));
        if (Number(attachmentCount[0]?.value ?? 0) <= 1) {
          throw new ConflictException('已完成登记的订单必须保留至少一个付款凭证');
        }
      }
      return tx.delete(orderAttachments).where(and(
        eq(orderAttachments.id, attachmentId),
        eq(orderAttachments.orderId, orderId),
        eq(orderAttachments.uploaderId, buyerId),
      )).returning();
    });
    if (!removed[0]) throw new NotFoundException('附件不存在');
    try {
      await this.fileService.from(removed[0].bucketId).remove([removed[0].filePath]);
    } catch (error: unknown) {
      this.logger.warn(`附件存储清理失败：${error instanceof Error ? error.message : String(error)}`);
    }
    return { order: await this.getOrderView(orderId, buyerId) };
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
    await this.syncInventoryToBase();
    return { order: await this.getOrderView(orderId, buyerId) };
  }

  async listOperationsOrders(): Promise<OrderListResponse> {
    await this.expireUnfinishedOrders();
    const rows: OrderRow[] = await this.db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(OPERATIONS_ORDER_QUERY_LIMIT);
    return { orders: await this.buildOrderViews(rows) };
  }

  async performOperationsAction(
    orderId: string,
    actorId: string,
    actorName: string,
    actionInput: string,
    idempotencyKeyInput: string,
  ): Promise<OrderActionResponse> {
    const action: OrderAction = this.toOrderAction(actionInput);
    const idempotencyKey: string = this.validateIdempotencyKey(idempotencyKeyInput);
    if (action === 'CONFIRM') {
      await this.persistAdminProfile(actorId, actorName);
    }
    await this.insertActionCommand(orderId, action, actorId, true, idempotencyKey);
    if (action === 'COMPLETE' || action === 'CANCEL') {
      await this.syncInventoryToBase();
    }
    return { order: await this.getOrderView(orderId) };
  }

  async batchConfirmOperationsOrders(
    orderIdsInput: string[],
    actorId: string,
    actorName: string,
    idempotencyKeyInput: string,
  ): Promise<BatchConfirmOrdersResponse> {
    const rawOrderIds: string[] = Array.isArray(orderIdsInput) ? orderIdsInput : [];
    const orderIds: string[] = [...new Set(
      rawOrderIds.map((orderId: string) => String(orderId).trim()).filter(Boolean),
    )];
    if (orderIds.length === 0 || orderIds.length > 100) {
      throw new BadRequestException('每次批量确认需选择 1 至 100 笔订单');
    }
    const idempotencyKey: string = this.validateIdempotencyKey(idempotencyKeyInput);
    await this.persistAdminProfile(actorId, actorName);

    const confirmedOrderIds: string[] = [];
    const failures: BatchConfirmFailure[] = [];
    for (const orderId of orderIds) {
      const orderKey: string = createHash('sha256')
        .update(`${idempotencyKey}:${orderId}`)
        .digest('hex');
      try {
        await this.insertActionCommand(orderId, 'CONFIRM', actorId, true, orderKey);
        confirmedOrderIds.push(orderId);
      } catch (error: unknown) {
        failures.push({
          orderId,
          message: error instanceof Error ? error.message : '订单确认失败',
        });
      }
    }
    return { confirmedOrderIds, failures };
  }

  async getInventoryOverview(): Promise<InventoryOverviewResponse> {
    const [rows, batchRows]: [InventoryAggregateRow[], InventoryBatchRow[]] = await Promise.all([
      this.db
      .select({
        id: products.id,
        skuCode: products.skuCode,
        barcode: products.barcode,
        styleCode: products.styleCode,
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
        isActive: products.isActive,
      })
      .from(products)
      .leftJoin(inventoryBatches, eq(inventoryBatches.productId, products.id))
      .groupBy(
        products.id,
        products.skuCode,
        products.barcode,
        products.styleCode,
        products.name,
        products.specification,
        products.category,
        products.priceCents,
        products.isSample,
        products.isActive,
      )
      .orderBy(asc(products.category), asc(products.name)),
      this.db.select({
        id: products.id,
        skuCode: products.skuCode,
        barcode: products.barcode,
        styleCode: products.styleCode,
        name: products.name,
        specification: products.specification,
        category: products.category,
        priceCents: products.priceCents,
        isSample: products.isSample,
        productIsActive: products.isActive,
        batchId: inventoryBatches.id,
        batchCode: inventoryBatches.batchCode,
        sourceRow: inventoryBatches.sourceRow,
        productionDate: inventoryBatches.productionDate,
        expiryDate: inventoryBatches.expiryDate,
        initialQty: inventoryBatches.initialQty,
        availableQty: inventoryBatches.availableQty,
        reservedQty: inventoryBatches.reservedQty,
        soldQty: inventoryBatches.soldQty,
        batchIsActive: inventoryBatches.isActive,
        isExpired: sql<boolean>`${inventoryBatches.expiryDate} IS NOT NULL AND ${inventoryBatches.expiryDate} < CURRENT_DATE`,
      }).from(inventoryBatches)
        .innerJoin(products, eq(products.id, inventoryBatches.productId))
        .orderBy(asc(products.category), asc(products.name), asc(inventoryBatches.expiryDate), asc(inventoryBatches.id)),
    ]);

    const items: InventoryOverviewItem[] = rows.map((row: InventoryAggregateRow) => ({
      id: row.id,
      skuCode: row.skuCode,
      barcode: row.barcode,
      styleCode: row.styleCode,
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
      isActive: row.isActive,
    }));
    const batches: InventoryBatchOverviewItem[] = batchRows.map((row: InventoryBatchRow) => {
      const isSellable = row.productIsActive && row.batchIsActive && !row.isExpired;
      return {
        id: row.id,
        skuCode: row.skuCode,
        barcode: row.barcode,
        styleCode: row.styleCode,
        name: row.name,
        specification: row.specification,
        category: row.category,
        priceCents: row.priceCents,
        isSample: row.isSample,
        availableQty: row.availableQty,
        nearestExpiryDate: row.expiryDate,
        batchCount: 1,
        isActive: isSellable,
        batchId: row.batchId,
        batchCode: row.batchCode,
        sourceRow: row.sourceRow,
        productionDate: row.productionDate,
        expiryDate: row.expiryDate,
        initialQty: row.initialQty,
        reservedQty: row.reservedQty,
        soldQty: row.soldQty,
        productIsActive: row.productIsActive,
        batchIsActive: row.batchIsActive,
        isExpired: row.isExpired,
        isSellable,
      };
    });

    return {
      items,
      batches,
      totalInitialQty: items.reduce(
        (total: number, item: InventoryOverviewItem) => total + item.initialQty,
        0,
      ),
      totalAvailableQty: batches.reduce(
        (total: number, item: InventoryBatchOverviewItem) => (
          total + (item.isSellable ? item.availableQty : 0)
        ),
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

  async createProduct(input: ProductMutationRequest): Promise<InventoryOverviewResponse> {
    const product = this.normalizeProductMutation(input, true);
    if (!product.expiryDate) throw new BadRequestException('新增商品批次必须填写有效期至');
    try {
      await this.db.transaction(async (tx) => {
        await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('employee-purchase-inventory-import'))`);
        const existingRows = await tx.select().from(products)
          .where(eq(products.skuCode, product.skuCode)).limit(1);
        let targetProduct = existingRows[0];
        if (!targetProduct) {
          const createdRows = await tx.insert(products).values({
            skuCode: product.skuCode,
            barcode: product.barcode,
            styleCode: product.styleCode,
            name: product.name,
            specification: product.specification,
            category: product.category,
            priceCents: product.priceCents,
            isSample: product.isSample,
            isActive: true,
          }).returning();
          targetProduct = createdRows[0];
          if (!targetProduct) throw new ConflictException('商品创建失败');
        } else {
          const duplicate = await tx.select({ id: inventoryBatches.id }).from(inventoryBatches)
            .where(and(
              eq(inventoryBatches.productId, targetProduct.id),
              sql`${inventoryBatches.productionDate} IS NOT DISTINCT FROM ${product.productionDate}`,
              sql`${inventoryBatches.expiryDate} IS NOT DISTINCT FROM ${product.expiryDate}`,
            )).limit(1);
          if (duplicate[0]) {
            throw new ConflictException('相同商品编码、生产日期和有效期的批次已存在，请编辑原批次');
          }
        }
        const sourceRow = await this.nextInventorySourceRow(tx);
        await tx.insert(inventoryBatches).values({
          productId: targetProduct.id,
          batchCode: this.buildBatchCode('MANUAL'),
          sourceRow,
          productionDate: product.productionDate,
          expiryDate: product.expiryDate,
          isActive: product.batchIsActive !== false,
          initialQty: product.initialQuantity ?? 0,
          availableQty: product.initialQuantity ?? 0,
        });
      });
    } catch (error: unknown) {
      if (error instanceof BadRequestException || error instanceof ConflictException) throw error;
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('products_sku_code')) throw new ConflictException('商品编码已存在');
      throw error;
    }
    await this.syncInventoryToBase();
    return this.getInventoryOverview();
  }

  async updateProduct(
    productId: string,
    input: ProductMutationRequest,
  ): Promise<InventoryOverviewResponse> {
    const product = this.normalizeProductMutation(input, false);
    const updated = await this.db.update(products).set({
      skuCode: product.skuCode,
      barcode: product.barcode,
      styleCode: product.styleCode,
      name: product.name,
      specification: product.specification,
      category: product.category,
      priceCents: product.priceCents,
      isSample: product.isSample,
      isActive: product.isActive,
      updatedAt: new Date(),
    }).where(eq(products.id, productId)).returning();
    if (!updated[0]) throw new NotFoundException('商品不存在');
    await this.syncInventoryToBase();
    return this.getInventoryOverview();
  }

  async updateProductBatch(
    productId: string,
    batchId: string,
    input: ProductMutationRequest,
  ): Promise<InventoryOverviewResponse> {
    const product = this.normalizeProductMutation(input, false);
    if (!product.expiryDate) throw new BadRequestException('商品批次必须填写有效期至');
    await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('employee-purchase-inventory-import'))`);
      const batchRows = await tx.select().from(inventoryBatches).where(and(
        eq(inventoryBatches.id, batchId),
        eq(inventoryBatches.productId, productId),
      )).limit(1);
      if (!batchRows[0]) throw new NotFoundException('商品批次不存在');
      const duplicate = await tx.select({ id: inventoryBatches.id }).from(inventoryBatches)
        .where(and(
          eq(inventoryBatches.productId, productId),
          ne(inventoryBatches.id, batchId),
          sql`${inventoryBatches.productionDate} IS NOT DISTINCT FROM ${product.productionDate}`,
          sql`${inventoryBatches.expiryDate} IS NOT DISTINCT FROM ${product.expiryDate}`,
        )).limit(1);
      if (duplicate[0]) {
        throw new ConflictException('修改后的生产日期和有效期与已有批次重复');
      }
      const updatedProducts = await tx.update(products).set({
        skuCode: product.skuCode,
        barcode: product.barcode,
        styleCode: product.styleCode,
        name: product.name,
        specification: product.specification,
        category: product.category,
        priceCents: product.priceCents,
        isSample: product.isSample,
        isActive: true,
        updatedAt: new Date(),
      }).where(eq(products.id, productId)).returning({ id: products.id });
      if (!updatedProducts[0]) throw new NotFoundException('商品不存在');
      await tx.update(inventoryBatches).set({
        productionDate: product.productionDate,
        expiryDate: product.expiryDate,
        isActive: product.batchIsActive !== false,
        version: batchRows[0].version + 1,
        updatedAt: new Date(),
      }).where(eq(inventoryBatches.id, batchId));
    });
    await this.syncInventoryToBase();
    return this.getInventoryOverview();
  }

  async deactivateProductBatch(
    productId: string,
    batchId: string,
  ): Promise<InventoryOverviewResponse> {
    const batchRows = await this.db.select().from(inventoryBatches).where(and(
      eq(inventoryBatches.id, batchId),
      eq(inventoryBatches.productId, productId),
    )).limit(1);
    const batch = batchRows[0];
    if (!batch) throw new NotFoundException('商品批次不存在');
    if (batch.reservedQty > 0) throw new ConflictException('该批次存在订单预留，须先处理相关订单');
    await this.db.update(inventoryBatches).set({
      isActive: false,
      version: batch.version + 1,
      updatedAt: new Date(),
    }).where(eq(inventoryBatches.id, batchId));
    await this.syncInventoryToBase();
    return this.getInventoryOverview();
  }

  async deactivateProduct(productId: string): Promise<InventoryOverviewResponse> {
    const activeReservations = await this.db
      .select({ quantity: sum(inventoryBatches.reservedQty) })
      .from(inventoryBatches)
      .where(eq(inventoryBatches.productId, productId));
    if (Number(activeReservations[0]?.quantity ?? 0) > 0) {
      throw new ConflictException('商品存在订单预留，须先处理相关订单后再删除');
    }
    const updated = await this.db.update(products).set({
      isActive: false,
      updatedAt: new Date(),
    }).where(eq(products.id, productId)).returning();
    if (!updated[0]) throw new NotFoundException('商品不存在');
    await this.syncInventoryToBase();
    return this.getInventoryOverview();
  }

  async previewSupplyImport(file: UploadedSpreadsheet): Promise<SupplyImportPreviewResponse> {
    if (!file?.buffer || file.size <= 0) throw new BadRequestException('请选择供货 Excel 文件');
    if (file.size > 10 * 1024 * 1024) throw new BadRequestException('Excel 文件不能超过 10MB');
    if (!/\.(xlsx|xls)$/iu.test(file.originalname)) {
      throw new BadRequestException('仅支持 .xlsx 或 .xls 文件');
    }
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(file.buffer, { type: 'buffer', cellDates: true });
    } catch {
      throw new BadRequestException('Excel 文件无法解析或已损坏');
    }
    const worksheet = workbook.Sheets['低价内购明细表'] ?? workbook.Sheets[workbook.SheetNames[0]];
    if (!worksheet) throw new BadRequestException('Excel 中没有可读取的工作表');
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: null,
      raw: true,
    });
    const headerIndex = rawRows.findIndex((row: unknown[]) =>
      String(row?.[0] ?? '').trim() === '商品编码' && String(row?.[3] ?? '').trim() === '名称');
    if (headerIndex < 0) throw new BadRequestException('未找到“商品编码/名称”表头，请使用供货模板');

    const existingProducts = await this.db.select().from(products);
    const productBySku = new Map(existingProducts.map((product) => [product.skuCode, product]));
    const batches = await this.db.select().from(inventoryBatches);
    const batchByKey = new Map(batches.map((batch) => [
      this.batchMatchKey(batch.productId, batch.productionDate, batch.expiryDate),
      batch,
    ]));
    const seenBatchKeys = new Set<string>();
    const rows: SupplyImportRow[] = [];
    for (let index = headerIndex + 1; index < rawRows.length; index += 1) {
      const raw = rawRows[index] ?? [];
      const skuCode = String(raw[0] ?? '').trim();
      if (!skuCode) continue;
      const name = String(raw[3] ?? '').trim();
      const quantity = Number(raw[5]);
      const category = String(raw[8] ?? '').trim();
      const price = Number(raw[9]);
      if (!name || !Number.isInteger(quantity) || quantity < 0 || !category
        || !Number.isFinite(price) || price < 0) {
        throw new BadRequestException(`Excel 第 ${index + 1} 行的商品、数量、类别或定价无效`);
      }
      const productionDate = this.normalizeExcelDate(raw[6], index + 1);
      const expiryDate = this.normalizeExcelDate(raw[7], index + 1);
      if (!expiryDate) throw new BadRequestException(`Excel 第 ${index + 1} 行缺少“有效期至”`);
      const existing = productBySku.get(skuCode);
      const matchingBatch = existing
        ? batchByKey.get(this.batchMatchKey(existing.id, productionDate, expiryDate))
        : undefined;
      const importBatchKey = `${skuCode}|${productionDate ?? ''}|${expiryDate}`;
      const duplicate = Boolean(matchingBatch) || seenBatchKeys.has(importBatchKey);
      const digest = createHash('sha256')
        .update(JSON.stringify([index + 1, skuCode, productionDate, expiryDate, quantity]))
        .digest('hex')
        .slice(0, 16);
      rows.push({
        importKey: `${index + 1}-${digest}`,
        rowNumber: index + 1,
        skuCode,
        barcode: String(raw[1] ?? '').trim(),
        styleCode: String(raw[2] ?? '').trim(),
        name,
        specification: String(raw[4] ?? '').trim(),
        quantity,
        productionDate,
        expiryDate,
        category,
        priceCents: Math.round(price * 100),
        duplicate,
        existingProductId: existing?.id ?? null,
        existingProductName: existing?.name ?? null,
        matchingBatchId: matchingBatch?.id ?? null,
      });
      seenBatchKeys.add(importBatchKey);
    }
    if (rows.length === 0) throw new BadRequestException('Excel 中没有商品数据');
    if (rows.length > 1000) throw new BadRequestException('单次最多导入 1000 行');
    return {
      fileName: file.originalname.slice(0, 255),
      rows,
      duplicateCount: rows.filter((row) => row.duplicate).length,
      newCount: rows.filter((row) => !row.duplicate).length,
    };
  }

  async commitSupplyImport(
    actorId: string,
    actorName: string,
    request: CommitSupplyImportRequest,
  ): Promise<SupplyImportCommitResponse> {
    if (!Array.isArray(request.rows) || request.rows.length === 0 || request.rows.length > 1000) {
      throw new BadRequestException('导入数据需包含 1 至 1000 行');
    }
    const resolutionMap = new Map<string, SupplyImportAction>(
      (request.resolutions ?? []).map((item: SupplyImportResolution) => [item.importKey, item.action]),
    );
    const result: SupplyImportCommitResponse = {
      createdProducts: 0,
      appendedBatches: 0,
      overwrittenBatches: 0,
      importedQuantity: 0,
    };
    await this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('employee-purchase-inventory-import'))`);
      let nextSourceRow = await this.nextInventorySourceRow(tx);
      const productCache = new Map<string, typeof products.$inferSelect>();
      for (const input of request.rows) {
        const row = this.validateSupplyImportRow(input);
        let product = productCache.get(row.skuCode);
        if (!product) {
          const found = await tx.select().from(products).where(eq(products.skuCode, row.skuCode)).limit(1);
          product = found[0];
        }
        let action: SupplyImportAction = product
          ? resolutionMap.get(row.importKey) ?? 'APPEND'
          : 'CREATE';
        if (!['CREATE', 'APPEND', 'OVERWRITE'].includes(action)) {
          throw new BadRequestException(`Excel 第 ${row.rowNumber} 行的冲突处理方式无效`);
        }
        if (!product) {
          const created = await tx.insert(products).values({
            skuCode: row.skuCode,
            barcode: row.barcode || null,
            styleCode: row.styleCode || null,
            name: row.name,
            specification: row.specification,
            category: row.category,
            priceCents: row.priceCents,
            isSample: row.category === '小样',
            isActive: true,
          }).returning();
          product = created[0];
          if (!product) throw new ConflictException(`商品 ${row.skuCode} 创建失败`);
          productCache.set(row.skuCode, product);
          result.createdProducts += 1;
          action = 'CREATE';
        } else if (action === 'OVERWRITE') {
          const updated = await tx.update(products).set({
            barcode: row.barcode || null,
            styleCode: row.styleCode || null,
            name: row.name,
            specification: row.specification,
            category: row.category,
            priceCents: row.priceCents,
            isSample: row.category === '小样',
            isActive: true,
            updatedAt: new Date(),
          }).where(eq(products.id, product.id)).returning();
          product = updated[0] ?? product;
          productCache.set(row.skuCode, product);
        }

        const matching = await tx.select().from(inventoryBatches).where(and(
          eq(inventoryBatches.productId, product.id),
          sql`${inventoryBatches.productionDate} IS NOT DISTINCT FROM ${row.productionDate}`,
          sql`${inventoryBatches.expiryDate} IS NOT DISTINCT FROM ${row.expiryDate}`,
        )).orderBy(asc(inventoryBatches.createdAt)).limit(1);
        let batch = matching[0];
        if (action === 'OVERWRITE' && batch) {
          const updated = await tx.update(inventoryBatches).set({
            initialQty: row.quantity + batch.reservedQty + batch.soldQty,
            availableQty: row.quantity,
            isActive: true,
            version: batch.version + 1,
            updatedAt: new Date(),
          }).where(eq(inventoryBatches.id, batch.id)).returning();
          batch = updated[0];
          result.overwrittenBatches += 1;
        } else {
          const created = await tx.insert(inventoryBatches).values({
            productId: product.id,
            batchCode: this.buildBatchCode(action === 'CREATE' ? 'NEW' : 'ADD'),
            sourceRow: nextSourceRow,
            productionDate: row.productionDate,
            expiryDate: row.expiryDate,
            isActive: true,
            initialQty: row.quantity,
            availableQty: row.quantity,
          }).returning();
          nextSourceRow += 1;
          batch = created[0];
          result.appendedBatches += 1;
        }
        if (!batch) throw new ConflictException(`商品 ${row.skuCode} 的库存批次写入失败`);
        await tx.insert(supplyImportEvents).values({
          productId: product.id,
          batchId: batch.id,
          skuCode: row.skuCode,
          batchCode: batch.batchCode,
          action,
          quantity: row.quantity,
          sourceFile: String(request.fileName ?? '供货导入.xlsx').slice(0, 255),
          sourceRow: row.rowNumber,
          actorId,
          actorName: actorName || '妙搭管理员',
        });
        result.importedQuantity += row.quantity;
      }
    });
    await Promise.all([
      this.syncInventoryToBase(),
      this.baseSyncService.safelyAppendSupplyImports(
        String(request.fileName ?? '供货导入.xlsx').slice(0, 255),
        request.rows,
        resolutionMap,
        actorName,
      ),
    ]);
    return result;
  }

  getOperationsBaseSync(): OperationsBaseSyncView {
    return {
      baseUrl: this.baseSyncService.getBaseUrl(),
      baseToken: this.baseSyncService.getBaseToken(),
      supplyTableId: 'tblqNw7OPd0AjP4U',
      inventoryTableId: 'tblZ40WkwC2P2nRq',
      syncMode: this.baseSyncService.isConfigured() ? 'INITIALIZED' : 'CREDENTIAL_REQUIRED',
      message: this.baseSyncService.isConfigured()
        ? '商品库存会在下单、取消、履约和供货导入完成后实时同步，供货导入记录同步追加。'
        : '多维表格已创建并完成初始数据结构；持续实时写入需配置具备 Base 写权限的飞书应用凭证。',
    };
  }

  async exportOperationsOrders(formatInput: string): Promise<Buffer> {
    const format: OperationsOrderExportFormat = this.normalizeExportFormat(formatInput);
    const exportLines: PurchaseExportLine[] = await this.buildOperationsExportLines();
    return buildOperationsOrdersWorkbook(format, exportLines);
  }

  async createOperationsBaseExport(
    formatInput: string,
    actorName: string,
  ): Promise<BaseExportView> {
    const format: OperationsOrderExportFormat = this.normalizeExportFormat(formatInput);
    const exportLines: PurchaseExportLine[] = await this.buildOperationsExportLines();
    return this.baseSyncService.createOrderExport(format, exportLines, actorName);
  }

  async listOperationsBaseExports(): Promise<BaseExportListResponse> {
    return this.baseSyncService.listOrderExports();
  }

  async deleteOperationsBaseExport(
    exportNo: string,
    actorName: string,
    reason: string,
  ): Promise<BaseExportView> {
    const normalizedExportNo: string = String(exportNo ?? '').trim();
    if (!normalizedExportNo) throw new BadRequestException('导出编号不能为空');
    return this.baseSyncService.deleteOrderExport(
      normalizedExportNo,
      actorName,
      String(reason ?? '').trim(),
    );
  }

  private normalizeExportFormat(formatInput: string): OperationsOrderExportFormat {
    if (!OPERATIONS_ORDER_EXPORT_FORMATS.includes(formatInput as OperationsOrderExportFormat)) {
      throw new BadRequestException('不支持的供货订单导出格式');
    }
    return formatInput as OperationsOrderExportFormat;
  }

  private async buildOperationsExportLines(): Promise<PurchaseExportLine[]> {
    const rows: OrderRow[] = await this.db
      .select()
      .from(orders)
      .where(ne(orders.status, 'CANCELLED'))
      .orderBy(asc(orders.createdAt), asc(orders.id))
      .limit(OPERATIONS_ORDER_QUERY_LIMIT);
    const orderViews: OrderView[] = await this.buildOrderViews(rows);
    const orderIds: string[] = rows.map((row: OrderRow) => row.id);
    const [allocationRows, confirmationRows] = orderIds.length > 0
      ? await Promise.all([
        this.db.select({
          orderItemId: inventoryAllocations.orderItemId,
          batchCode: inventoryBatches.batchCode,
          productionDate: inventoryBatches.productionDate,
          quantity: inventoryAllocations.quantity,
        }).from(inventoryAllocations)
          .innerJoin(inventoryBatches, eq(inventoryBatches.id, inventoryAllocations.batchId))
          .where(and(
            sql`${inventoryAllocations.orderId} = ANY(ARRAY[${sql.join(
              orderIds.map((orderId: string) => sql`${orderId}::uuid`),
              sql`, `,
            )}])`,
            inArray(inventoryAllocations.status, ['ACTIVE', 'CONSUMED']),
          ))
          .orderBy(
            asc(inventoryAllocations.orderItemId),
            asc(inventoryBatches.productionDate),
            asc(inventoryBatches.batchCode),
          ),
        this.db.select({
          orderId: orderActionCommands.orderId,
          adminName: adminProfiles.name,
        }).from(orderActionCommands)
          .leftJoin(adminProfiles, eq(adminProfiles.userId, orderActionCommands.actorId))
          .where(and(
            sql`${orderActionCommands.orderId} = ANY(ARRAY[${sql.join(
              orderIds.map((orderId: string) => sql`${orderId}::uuid`),
              sql`, `,
            )}])`,
            eq(orderActionCommands.action, 'CONFIRM'),
            eq(orderActionCommands.resultStatus, 'CONFIRMED'),
          ))
          .orderBy(asc(orderActionCommands.createdAt), asc(orderActionCommands.id)),
      ])
      : [[], []];
    const allocationsByItemId = new Map<string, OrderExportAllocation[]>();
    allocationRows.forEach((allocation) => {
      const allocations: OrderExportAllocation[] = allocationsByItemId
        .get(allocation.orderItemId) ?? [];
      allocations.push({
        batchCode: allocation.batchCode,
        productionDate: allocation.productionDate,
        quantity: allocation.quantity,
      });
      allocationsByItemId.set(allocation.orderItemId, allocations);
    });
    const confirmerByOrderId = new Map<string, string>();
    confirmationRows.forEach((confirmation) => {
      const adminName: string = String(confirmation.adminName ?? '').trim();
      if (adminName && !confirmerByOrderId.has(confirmation.orderId)) {
        confirmerByOrderId.set(confirmation.orderId, adminName);
      }
    });
    const exportLines: PurchaseExportLine[] = orderViews.flatMap((order: OrderView) => (
      order.items.flatMap((item: OrderItemView) => {
        const allocations: OrderExportAllocation[] = allocationsByItemId.get(item.id) ?? [{
          batchCode: '',
          productionDate: null,
          quantity: item.quantity,
        }];
        return allocations.map((allocation: OrderExportAllocation) => ({
          orderNo: order.orderNo,
          statusLabel: this.orderStatusLabel(order.status),
          createdAt: formatBeijingDateTime(order.createdAt),
          buyerName: order.buyerName,
          recipientName: order.shippingInfo?.recipientName ?? '',
          mobile: order.shippingInfo?.mobile ?? '',
          province: order.shippingInfo?.province ?? '',
          city: order.shippingInfo?.city ?? '',
          district: order.shippingInfo?.district ?? '',
          addressDetail: order.shippingInfo?.addressDetail ?? '',
          shippingInfoCompleted: order.shippingInfo !== null,
          paymentTime: order.attachments[0]
            ? formatBeijingDateTime(order.attachments[0].createdAt)
            : '',
          attachmentText: order.attachments.length > 0
            ? order.attachments.map((attachment) => (
              `${attachment.fileName}: ${attachment.url}`
            )).join('\n')
            : '',
          attachmentUrl: order.attachments[0]?.url ?? '',
          skuCode: item.skuCode,
          batchCode: allocation.batchCode,
          productionDate: allocation.productionDate ?? '',
          productName: item.productName,
          specification: item.specification,
          category: item.category,
          quantity: allocation.quantity,
          unitPrice: item.unitPriceCents / 100,
          subtotal: allocation.quantity * item.unitPriceCents / 100,
          shippingFee: order.shippingFeeCents / 100,
          payableAmount: order.payableAmountCents / 100,
          confirmerName: confirmerByOrderId.get(order.id) ?? '',
          attachments: order.attachments.map((attachment) => ({
            id: attachment.id,
            fileName: attachment.fileName,
            mimeType: attachment.mimeType,
            fileSize: attachment.fileSize,
            url: attachment.url,
            createdAt: attachment.createdAt,
          })),
        }));
      })
    ));
    return exportLines;
  }

  private normalizeProductMutation(
    input: ProductMutationRequest,
    includeInitialQuantity: boolean,
  ): ProductMutationRequest {
    const product: ProductMutationRequest = {
      skuCode: String(input?.skuCode ?? '').trim(),
      barcode: String(input?.barcode ?? '').trim() || null,
      styleCode: String(input?.styleCode ?? '').trim() || null,
      name: String(input?.name ?? '').trim(),
      specification: String(input?.specification ?? '').trim(),
      category: String(input?.category ?? '').trim(),
      priceCents: Number(input?.priceCents),
      isSample: Boolean(input?.isSample),
      isActive: input?.isActive !== false,
      initialQuantity: includeInitialQuantity ? Number(input?.initialQuantity ?? 0) : undefined,
      productionDate: this.normalizeOptionalDate(input?.productionDate),
      expiryDate: this.normalizeOptionalDate(input?.expiryDate),
      batchIsActive: input?.batchIsActive !== false,
    };
    if (!/^[A-Za-z0-9_-]{1,64}$/u.test(product.skuCode)) {
      throw new BadRequestException('商品编码仅支持字母、数字、下划线和短横线，最长 64 位');
    }
    if (!product.name || product.name.length > 255) throw new BadRequestException('请填写商品名称');
    if (product.specification.length > 255) throw new BadRequestException('商品规格不能超过 255 字');
    if (!product.category || product.category.length > 64) throw new BadRequestException('请填写商品类别');
    if (!Number.isInteger(product.priceCents) || product.priceCents < 0) {
      throw new BadRequestException('商品价格无效');
    }
    if (includeInitialQuantity && (!Number.isInteger(product.initialQuantity)
      || Number(product.initialQuantity) < 0)) {
      throw new BadRequestException('初始库存必须是非负整数');
    }
    return product;
  }

  private normalizeOptionalDate(value: unknown): string | null {
    const text = String(value ?? '').trim();
    if (!text) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/u.test(text) || Number.isNaN(Date.parse(`${text}T00:00:00Z`))) {
      throw new BadRequestException(`日期格式无效：${text}`);
    }
    return text;
  }

  private normalizeExcelDate(value: unknown, rowNumber: number): string | null {
    if (value === null || value === undefined || value === '') return null;
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    if (typeof value === 'number') {
      const parsed = XLSX.SSF.parse_date_code(value);
      if (!parsed) throw new BadRequestException(`Excel 第 ${rowNumber} 行日期无效`);
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
    const text = String(value).trim();
    const match = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/u);
    if (!match) throw new BadRequestException(`Excel 第 ${rowNumber} 行日期无效：${text}`);
    return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
  }

  private validateSupplyImportRow(input: SupplyImportRow): SupplyImportRow {
    const row: SupplyImportRow = {
      ...input,
      importKey: String(input?.importKey ?? '').trim(),
      rowNumber: Number(input?.rowNumber),
      skuCode: String(input?.skuCode ?? '').trim(),
      barcode: String(input?.barcode ?? '').trim(),
      styleCode: String(input?.styleCode ?? '').trim(),
      name: String(input?.name ?? '').trim(),
      specification: String(input?.specification ?? '').trim(),
      quantity: Number(input?.quantity),
      productionDate: this.normalizeOptionalDate(input?.productionDate),
      expiryDate: this.normalizeOptionalDate(input?.expiryDate),
      category: String(input?.category ?? '').trim(),
      priceCents: Number(input?.priceCents),
      duplicate: Boolean(input?.duplicate),
      existingProductId: input?.existingProductId ?? null,
      existingProductName: input?.existingProductName ?? null,
      matchingBatchId: input?.matchingBatchId ?? null,
    };
    if (!row.importKey || !Number.isInteger(row.rowNumber) || row.rowNumber < 1
      || !/^[A-Za-z0-9_-]{1,64}$/u.test(row.skuCode) || !row.name
      || !Number.isInteger(row.quantity) || row.quantity < 0
      || !Number.isInteger(row.priceCents) || row.priceCents < 0 || !row.category
      || !row.expiryDate) {
      throw new BadRequestException(`Excel 第 ${row.rowNumber || '?'} 行数据无效`);
    }
    return row;
  }

  private batchMatchKey(
    productId: string,
    productionDate: string | null,
    expiryDate: string | null,
  ): string {
    return `${productId}|${productionDate ?? ''}|${expiryDate ?? ''}`;
  }

  private buildBatchCode(prefix: string): string {
    return `${prefix}-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`.toUpperCase();
  }

  private async nextInventorySourceRow(database: PostgresJsDatabase): Promise<number> {
    const rows = await database.select({ value: max(inventoryBatches.sourceRow) })
      .from(inventoryBatches);
    return Number(rows[0]?.value ?? 0) + 1;
  }

  private async syncInventoryToBase(): Promise<void> {
    if (!this.baseSyncService.isConfigured()) return;
    const overview = await this.getInventoryOverview();
    await this.baseSyncService.safelySyncInventory(overview.items);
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

  private shippingAddressHash(input: ShippingInfoRequest): string {
    return createHash('sha256').update(this.shippingAddressIdentity(input)).digest('hex');
  }

  private shippingAddressIdentity(input: ShippingInfoRequest): string {
    const normalizePart = (value: string): string => String(value ?? '')
      .normalize('NFKC')
      .replace(/\s+/gu, '')
      .toLocaleLowerCase('zh-CN');
    return [
      input.recipientName,
      input.mobile,
      input.province,
      input.city,
      input.district,
      input.addressDetail,
    ].map(normalizePart).join('\u001f');
  }

  private async validateOrderAttachmentInput(
    input: AddOrderAttachmentRequest,
  ): Promise<AddOrderAttachmentRequest> {
    if (!input) throw new BadRequestException('付款截图为必填项');
    const bucketId = String(input.bucketId ?? '').trim();
    const filePath = String(input.filePath ?? '').trim();
    const defaultBucket = await this.fileService.getDefaultBucket();
    if (!bucketId || bucketId !== defaultBucket || !filePath) {
      throw new BadRequestException('付款附件存储位置无效');
    }
    const metadata = await this.fileService.from(bucketId).getFileMetadata(filePath);
    if (!metadata) throw new BadRequestException('付款附件不存在或上传未完成');
    const mimeType = metadata.metadata.mimeType || String(input.mimeType ?? '');
    const fileSize = Number(metadata.metadata.contentLength || input.fileSize);
    if (!/^(image\/(png|jpeg|webp)|application\/pdf)$/iu.test(mimeType)) {
      throw new BadRequestException('付款附件仅支持 PNG、JPG、WebP 或 PDF');
    }
    if (!Number.isInteger(fileSize) || fileSize <= 0 || fileSize > 10 * 1024 * 1024) {
      throw new BadRequestException('单个付款附件不能超过 10MB');
    }
    return {
      bucketId,
      filePath,
      fileName: String(input.fileName || metadata.name || '付款附件').slice(0, 255),
      mimeType,
      fileSize,
    };
  }

  private orderStatusLabel(status: OrderStatus): string {
    return ORDER_STATUS_LABELS[status];
  }

  private async persistAdminProfile(actorId: string, actorName: string): Promise<void> {
    const normalizedActorName: string = String(actorName ?? '').trim();
    if (!normalizedActorName) return;
    await this.db.insert(adminProfiles).values({
      userId: actorId,
      name: normalizedActorName,
    }).onConflictDoUpdate({
      target: adminProfiles.userId,
      set: {
        name: normalizedActorName,
        updatedAt: new Date(),
      },
    });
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
    if (value === ORDER_ACTIONS[4]) return ORDER_ACTIONS[4];
    throw new BadRequestException('不支持的订单操作');
  }

  private toOrderStatus(value: string): OrderStatus {
    if (value === ORDER_STATUSES[0]) return ORDER_STATUSES[0];
    if (value === ORDER_STATUSES[1]) return ORDER_STATUSES[1];
    if (value === ORDER_STATUSES[2]) return ORDER_STATUSES[2];
    if (value === ORDER_STATUSES[3]) return ORDER_STATUSES[3];
    if (value === ORDER_STATUSES[4]) return ORDER_STATUSES[4];
    if (value === ORDER_STATUSES[5]) return ORDER_STATUSES[5];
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
    const [itemRows, attachmentRows] = await Promise.all([
      this.db.select().from(orderItems).where(eq(orderItems.orderId, row.id))
        .orderBy(asc(orderItems.createdAt), asc(orderItems.id)),
      this.db.select().from(orderAttachments).where(eq(orderAttachments.orderId, row.id))
        .orderBy(asc(orderAttachments.createdAt), asc(orderAttachments.id)),
    ]);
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
    const attachments = await Promise.all(attachmentRows.map(async (attachment) => ({
      id: attachment.id,
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      fileSize: attachment.fileSize,
      url: await this.fileService.from(attachment.bucketId)
        .createSignedUrl(attachment.filePath, 7 * 24 * 60 * 60),
      createdAt: attachment.createdAt.toISOString(),
    })));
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
      shippingInfoExpiresAt: new Date(
        row.createdAt.getTime() + SHIPPING_INFO_TIMEOUT_MINUTES * 60 * 1000,
      ).toISOString(),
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
      attachments,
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
