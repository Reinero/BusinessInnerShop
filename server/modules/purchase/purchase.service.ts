import { createHash } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  DRIZZLE_DATABASE,
  type PostgresJsDatabase,
} from '@lark-apaas/fullstack-nestjs-core';
import { and, asc, count, desc, eq, min, sum } from 'drizzle-orm';

import {
  ORDER_ACTIONS,
  ORDER_STATUSES,
  type CartItemInput,
  type CatalogResponse,
  type InventoryOverviewItem,
  type InventoryOverviewResponse,
  type OrderAction,
  type OrderActionResponse,
  type OrderItemView,
  type OrderListResponse,
  type OrderStatus,
  type OrderView,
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
export class PurchaseService {
  private readonly logger: Logger = new Logger(PurchaseService.name);

  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: PostgresJsDatabase,
  ) {}

  async getCatalog(): Promise<CatalogResponse> {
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
    const rows: OrderRow[] = await this.db
      .select()
      .from(orders)
      .where(eq(orders.buyerId, buyerId))
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(50);
    return { orders: await this.buildOrderViews(rows) };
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
