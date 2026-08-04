/* eslint-disable */
/** auto generated, do not edit */
import { sql } from 'drizzle-orm';
import { boolean, date, foreignKey, index, integer, jsonb, pgTable, smallint, uniqueIndex, uuid, varchar, customType } from "drizzle-orm/pg-core"

export const customTimestamptz = customType<{
  data: Date;
  driverData: string;
  config: { precision?: number };
}>({
  dataType(config) {
    const precision = typeof config?.precision !== 'undefined'
      ? ` (${config.precision})`
      : '';
    return `timestamptz${precision}`;
  },
  toDriver(value: Date | string | number) {
    if (value == null) return value as any;
    if (typeof value === 'number') return new Date(value).toISOString();
    if (typeof value === 'string') return value;
    if (value instanceof Date) return value.toISOString();
    throw new Error('Invalid timestamp value');
  },
  fromDriver(value: string | Date): Date {
    if (value instanceof Date) return value;
    return new Date(value);
  },
});

export const userProfile = customType<{
  data: string;
  driverData: string;
}>({
  dataType() {
    return 'user_profile';
  },
  toDriver(value: string) {
    return sql`ROW(${value})::user_profile`;
  },
  fromDriver(value: string) {
    const [userId] = value.slice(1, -1).split(',');
    return userId.trim();
  },
});

export type FileAttachment = {
  bucket_id: string;
  file_path: string;
};

export const fileAttachment = customType<{
  data: FileAttachment;
  driverData: string;
}>({
  dataType() {
    return 'file_attachment';
  },
  toDriver(value: FileAttachment) {
    return sql`ROW(${value.bucket_id},${value.file_path})::file_attachment`;
  },
  fromDriver(value: string): FileAttachment {
    const [bucketId, filePath] = value.slice(1, -1).split(',');
    return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
  },
});

export function escapeLiteral(str: string): string {
  return "'" + str.replace(/'/g, "''") + "'";
}

export const userProfileArray = customType<{
  data: string[];
  driverData: string;
}>({
  dataType() {
    return 'user_profile[]';
  },
  toDriver(value: string[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::user_profile[]`;
    }
    const elements = value.map(id => `ROW(${escapeLiteral(id)})::user_profile`).join(',');
    return sql.raw(`ARRAY[${elements}]::user_profile[]`);
  },
  fromDriver(value: string): string[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => m.slice(1, -1).split(',')[0].trim());
  },
});

export const fileAttachmentArray = customType<{
  data: FileAttachment[];
  driverData: string;
}>({
  dataType() {
    return 'file_attachment[]';
  },
  toDriver(value: FileAttachment[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::file_attachment[]`;
    }
    const elements = value.map(f =>
      `ROW(${escapeLiteral(f.bucket_id)},${escapeLiteral(f.file_path)})::file_attachment`
    ).join(',');
    return sql.raw(`ARRAY[${elements}]::file_attachment[]`);
  },
  fromDriver(value: string): FileAttachment[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => {
      const [bucketId, filePath] = m.slice(1, -1).split(',');
      return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
    });
  },
});

export const orderActionCommands = pgTable("order_action_commands", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull(),
  action: varchar("action", { length: 32 }).notNull(),
  actorId: varchar("actor_id", { length: 128 }).notNull(),
  isAdmin: boolean("is_admin").notNull().default(false),
  idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
  resultStatus: varchar("result_status", { length: 32 }),
  createdAt: customTimestamptz("created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("order_action_commands_order_id_action_idempotency_key_key").on(table.orderId, table.action, table.idempotencyKey),
  foreignKey({
    columns: [table.orderId],
    foreignColumns: [orders.id],
    name: "order_action_commands_order_id_fkey",
  }),
]);

export const orderSubmitCommands = pgTable("order_submit_commands", {
  id: uuid("id").primaryKey().defaultRandom(),
  buyerId: varchar("buyer_id", { length: 128 }).notNull(),
  buyerName: varchar("buyer_name", { length: 255 }).notNull(),
  idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
  requestHash: varchar("request_hash", { length: 128 }).notNull(),
  cart: jsonb("cart").notNull(),
  resultOrderId: uuid("result_order_id"),
  resultOrderNo: varchar("result_order_no", { length: 40 }),
  resultStatus: varchar("result_status", { length: 32 }),
  createdAt: customTimestamptz("created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("order_submit_commands_buyer_id_idempotency_key_key").on(table.buyerId, table.idempotencyKey),
]);

export const inventoryLedger = pgTable("inventory_ledger", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").notNull(),
  orderId: uuid("order_id").notNull(),
  orderItemId: uuid("order_item_id").notNull(),
  action: varchar("action", { length: 16 }).notNull(),
  quantity: integer("quantity").notNull(),
  deltaAvailable: integer("delta_available").notNull(),
  deltaReserved: integer("delta_reserved").notNull(),
  deltaSold: integer("delta_sold").notNull(),
  actorId: varchar("actor_id", { length: 128 }).notNull(),
  idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
  createdAt: customTimestamptz("created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("inventory_ledger_batch_id_action_idempotency_key_key").on(table.batchId, table.action, table.idempotencyKey),
  index("inventory_ledger_order_idx").on(table.orderId, table.createdAt, table.id),
  foreignKey({
    columns: [table.batchId],
    foreignColumns: [inventoryBatches.id],
    name: "inventory_ledger_batch_id_fkey",
  }),
  foreignKey({
    columns: [table.orderId],
    foreignColumns: [orders.id],
    name: "inventory_ledger_order_id_fkey",
  }),
  foreignKey({
    columns: [table.orderItemId],
    foreignColumns: [orderItems.id],
    name: "inventory_ledger_order_item_id_fkey",
  }),
]);

export const inventoryAllocations = pgTable("inventory_allocations", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull(),
  orderItemId: uuid("order_item_id").notNull(),
  batchId: uuid("batch_id").notNull(),
  quantity: integer("quantity").notNull(),
  status: varchar("status", { length: 16 }).notNull().default('ACTIVE'),
  createdAt: customTimestamptz("created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: customTimestamptz("updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("inventory_allocations_order_item_id_batch_id_key").on(table.orderItemId, table.batchId),
  index("inventory_allocations_order_idx").on(table.orderId, table.status),
  foreignKey({
    columns: [table.orderId],
    foreignColumns: [orders.id],
    name: "inventory_allocations_order_id_fkey",
  }),
  foreignKey({
    columns: [table.orderItemId],
    foreignColumns: [orderItems.id],
    name: "inventory_allocations_order_item_id_fkey",
  }),
  foreignKey({
    columns: [table.batchId],
    foreignColumns: [inventoryBatches.id],
    name: "inventory_allocations_batch_id_fkey",
  }),
]);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull(),
  productId: uuid("product_id").notNull(),
  skuCode: varchar("sku_code", { length: 64 }).notNull(),
  productName: varchar("product_name", { length: 255 }).notNull(),
  specification: varchar("specification", { length: 255 }).notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
  quantity: integer("quantity").notNull(),
  subtotalCents: integer("subtotal_cents").notNull(),
  createdAt: customTimestamptz("created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("order_items_order_id_product_id_key").on(table.orderId, table.productId),
  index("order_items_order_idx").on(table.orderId),
  foreignKey({
    columns: [table.orderId],
    foreignColumns: [orders.id],
    name: "order_items_order_id_fkey",
  }),
  foreignKey({
    columns: [table.productId],
    foreignColumns: [products.id],
    name: "order_items_product_id_fkey",
  }),
]);

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderNo: varchar("order_no", { length: 40 }).notNull().unique(),
  buyerId: varchar("buyer_id", { length: 128 }).notNull(),
  buyerName: varchar("buyer_name", { length: 255 }).notNull(),
  idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
  requestHash: varchar("request_hash", { length: 128 }).notNull(),
  status: varchar("status", { length: 32 }).notNull(),
  totalItemQty: integer("total_item_qty").notNull(),
  totalAmountCents: integer("total_amount_cents").notNull(),
  shippingFeeCents: integer("shipping_fee_cents").notNull(),
  payableAmountCents: integer("payable_amount_cents").notNull(),
  createdAt: customTimestamptz("created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: customTimestamptz("updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  cancelledAt: customTimestamptz("cancelled_at", { precision: 6 }),
  completedAt: customTimestamptz("completed_at", { precision: 6 }),
  recipientName: varchar("recipient_name", { length: 64 }),
  mobile: varchar("mobile", { length: 32 }),
  province: varchar("province", { length: 64 }),
  city: varchar("city", { length: 64 }),
  district: varchar("district", { length: 64 }),
  addressDetail: varchar("address_detail", { length: 255 }),
  shippingInfoCompletedAt: customTimestamptz("shipping_info_completed_at", { precision: 6 }),
}, (table) => [
  uniqueIndex("orders_order_no_key").on(table.orderNo),
  uniqueIndex("orders_buyer_id_idempotency_key_key").on(table.buyerId, table.idempotencyKey),
  index("orders_buyer_created_idx").on(table.buyerId, table.createdAt, table.id),
  index("orders_status_created_idx").on(table.status, table.createdAt, table.id),
]);

export const purchaseSettings = pgTable("purchase_settings", {
  id: smallint("id").primaryKey().default(1),
  minimumRegularQty: integer("minimum_regular_qty").notNull().default(2),
  baseShippingFeeCents: integer("base_shipping_fee_cents").notNull().default(500),
  extraRegularFeeCents: integer("extra_regular_fee_cents").notNull().default(150),
  sampleFeeCents: integer("sample_fee_cents").notNull().default(50),
  maximumQtyPerSku: integer("maximum_qty_per_sku").notNull().default(99),
  shippingRegion: varchar("shipping_region", { length: 128 }).notNull().default('广东省内'),
  updatedAt: customTimestamptz("updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const inventoryBatches = pgTable("inventory_batches", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull(),
  batchCode: varchar("batch_code", { length: 64 }).notNull().unique(),
  sourceRow: integer("source_row").notNull().unique(),
  productionDate: date("production_date"),
  expiryDate: date("expiry_date"),
  initialQty: integer("initial_qty").notNull(),
  availableQty: integer("available_qty").notNull(),
  reservedQty: integer("reserved_qty").notNull().default(0),
  soldQty: integer("sold_qty").notNull().default(0),
  version: integer("version").notNull().default(0),
  createdAt: customTimestamptz("created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: customTimestamptz("updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("inventory_batches_batch_code_key").on(table.batchCode),
  uniqueIndex("inventory_batches_source_row_key").on(table.sourceRow),
  index("inventory_batches_product_fefo_idx").on(table.productId, table.expiryDate, table.productionDate, table.id),
  foreignKey({
    columns: [table.productId],
    foreignColumns: [products.id],
    name: "inventory_batches_product_id_fkey",
  }),
]);

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  skuCode: varchar("sku_code", { length: 64 }).notNull().unique(),
  barcode: varchar("barcode", { length: 64 }),
  styleCode: varchar("style_code", { length: 64 }),
  name: varchar("name", { length: 255 }).notNull(),
  specification: varchar("specification", { length: 255 }).notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  priceCents: integer("price_cents").notNull(),
  isSample: boolean("is_sample").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: customTimestamptz("created_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: customTimestamptz("updated_at", { precision: 6 }).notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("products_sku_code_key").on(table.skuCode),
]);

// table aliases
export const inventoryAllocationsTable = inventoryAllocations;
export const inventoryBatchesTable = inventoryBatches;
export const inventoryLedgerTable = inventoryLedger;
export const orderActionCommandsTable = orderActionCommands;
export const orderItemsTable = orderItems;
export const orderSubmitCommandsTable = orderSubmitCommands;
export const ordersTable = orders;
export const productsTable = products;
export const purchaseSettingsTable = purchaseSettings;
