export const ORDER_STATUSES = [
  'SUBMITTED',
  'CASHIER_CONFIRMED',
  'CONFIRMED',
  'FULFILLING',
  'COMPLETED',
  'CANCELLED',
] as const;

export const ORDER_ACTIONS = [
  'CONFIRM',
  'CASHIER_CONFIRM',
  'START_FULFILLMENT',
  'COMPLETE',
  'CANCEL',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type OrderAction = (typeof ORDER_ACTIONS)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  SUBMITTED: '待确认',
  CASHIER_CONFIRMED: '出纳确认',
  CONFIRMED: '待配货',
  FULFILLING: '配货中',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
};

export const OPERATIONS_ORDER_EXPORT_FORMATS = ['STANDARD', 'LOGISTICS'] as const;
export type OperationsOrderExportFormat = (typeof OPERATIONS_ORDER_EXPORT_FORMATS)[number];

export const OPERATIONS_ORDER_EXPORT_DESTINATIONS = ['LOCAL', 'FEISHU_BASE'] as const;
export type OperationsOrderExportDestination =
  (typeof OPERATIONS_ORDER_EXPORT_DESTINATIONS)[number];

export type BaseExportStatus = 'CREATING' | 'COMPLETED' | 'FAILED' | 'DELETED';

export interface CreateBaseExportRequest {
  format: OperationsOrderExportFormat;
}

export interface BaseExportView {
  exportNo: string;
  format: OperationsOrderExportFormat;
  status: BaseExportStatus;
  actorName: string;
  createdAt: string;
  completedAt: string | null;
  deletedAt: string | null;
  detailCount: number;
  attachmentCount: number;
  baseUrl: string;
  message: string;
}

export interface BaseExportListResponse {
  exports: BaseExportView[];
}

export interface DeleteBaseExportRequest {
  reason?: string;
}

export interface PurchaseSettingsView {
  minimumRegularQty: number;
  baseShippingFeeCents: number;
  extraRegularFeeCents: number;
  sampleFeeCents: number;
  maximumQtyPerSku: number;
  shippingRegion: string;
}

export interface PurchaseActivityView {
  enabled: boolean;
  updatedAt: string;
}

export interface UpdatePurchaseActivityRequest {
  enabled: boolean;
}

export interface ProductSummary {
  id: string;
  skuCode: string;
  barcode: string | null;
  styleCode: string | null;
  name: string;
  specification: string;
  category: string;
  priceCents: number;
  isSample: boolean;
  availableQty: number;
  nearestExpiryDate: string | null;
  batchCount: number;
  isActive: boolean;
}

export interface CatalogResponse {
  products: ProductSummary[];
  settings: PurchaseSettingsView;
}

export interface CartItemInput {
  productId: string;
  quantity: number;
}

export interface SubmitOrderRequest {
  idempotencyKey: string;
  items: CartItemInput[];
}

export interface ShippingInfoRequest {
  recipientName: string;
  mobile: string;
  province: string;
  city: string;
  district: string;
  addressDetail: string;
}

export interface ShippingInfoView extends ShippingInfoRequest {
  completedAt: string;
}

export interface ShippingAddressView extends ShippingInfoRequest {
  id: string;
  useCount: number;
  lastUsedAt: string;
}

export interface ShippingAddressListResponse {
  addresses: ShippingAddressView[];
}

export interface OrderItemView {
  id: string;
  productId: string;
  skuCode: string;
  productName: string;
  specification: string;
  category: string;
  unitPriceCents: number;
  quantity: number;
  subtotalCents: number;
}

export interface OrderView {
  id: string;
  orderNo: string;
  buyerName: string;
  status: OrderStatus;
  totalItemQty: number;
  totalAmountCents: number;
  shippingFeeCents: number;
  payableAmountCents: number;
  createdAt: string;
  updatedAt: string;
  shippingInfoExpiresAt: string;
  shippingInfo: ShippingInfoView | null;
  attachments: OrderAttachmentView[];
  items: OrderItemView[];
}

export interface OrderAttachmentView {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  url: string;
  createdAt: string;
}

export interface AddOrderAttachmentRequest {
  bucketId: string;
  filePath: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

export interface SubmitOrderResponse {
  order: OrderView;
  replayed: boolean;
}

export interface OrderListResponse {
  orders: OrderView[];
}

export interface OrderActionRequest {
  action: OrderAction;
  idempotencyKey: string;
}

export interface OrderActionResponse {
  order: OrderView;
}

export interface BatchConfirmOrdersRequest {
  orderIds: string[];
  idempotencyKey: string;
}

export interface BatchConfirmFailure {
  orderId: string;
  message: string;
}

export interface BatchConfirmOrdersResponse {
  confirmedOrderIds: string[];
  failures: BatchConfirmFailure[];
}

export interface InventoryOverviewItem extends ProductSummary {
  initialQty: number;
  reservedQty: number;
  soldQty: number;
}

export interface InventoryBatchOverviewItem extends ProductSummary {
  batchId: string;
  batchCode: string;
  sourceRow: number;
  productionDate: string | null;
  expiryDate: string | null;
  initialQty: number;
  reservedQty: number;
  soldQty: number;
  productIsActive: boolean;
  batchIsActive: boolean;
  isExpired: boolean;
  isSellable: boolean;
}

export interface InventoryOverviewResponse {
  items: InventoryOverviewItem[];
  batches: InventoryBatchOverviewItem[];
  totalInitialQty: number;
  totalAvailableQty: number;
  totalReservedQty: number;
  totalSoldQty: number;
}

export interface OperationsAdminView {
  userId: string;
  name: string;
  avatar: string | null;
  email: string | null;
}

export interface OperationsAdminListResponse {
  admins: OperationsAdminView[];
  total: number;
}

export interface AddOperationsAdminRequest {
  userId: string;
  name?: string;
  avatar?: string | null;
  email?: string | null;
}

export interface SyncOperationsAdminProfilesRequest {
  admins: AddOperationsAdminRequest[];
}

export interface PurchaseIdentityListResponse {
  employees: OperationsAdminView[];
  admins: OperationsAdminView[];
  adminBroadScope: boolean;
}

export interface ProductMutationRequest {
  skuCode: string;
  barcode?: string | null;
  styleCode?: string | null;
  name: string;
  specification: string;
  category: string;
  priceCents: number;
  isSample: boolean;
  isActive?: boolean;
  initialQuantity?: number;
  productionDate?: string | null;
  expiryDate?: string | null;
  batchIsActive?: boolean;
}

export type SupplyImportAction = 'CREATE' | 'APPEND' | 'OVERWRITE';

export interface SupplyImportRow {
  importKey: string;
  rowNumber: number;
  skuCode: string;
  barcode: string;
  styleCode: string;
  name: string;
  specification: string;
  quantity: number;
  productionDate: string | null;
  expiryDate: string | null;
  category: string;
  priceCents: number;
  duplicate: boolean;
  existingProductId: string | null;
  existingProductName: string | null;
  matchingBatchId: string | null;
}

export interface SupplyImportPreviewResponse {
  fileName: string;
  rows: SupplyImportRow[];
  duplicateCount: number;
  newCount: number;
}

export interface SupplyImportResolution {
  importKey: string;
  action: SupplyImportAction;
}

export interface CommitSupplyImportRequest {
  fileName: string;
  rows: SupplyImportRow[];
  resolutions: SupplyImportResolution[];
}

export interface SupplyImportCommitResponse {
  createdProducts: number;
  appendedBatches: number;
  overwrittenBatches: number;
  importedQuantity: number;
}

export interface OperationsBaseSyncView {
  baseUrl: string;
  baseToken: string;
  supplyTableId: string;
  inventoryTableId: string;
  syncMode: 'INITIALIZED' | 'CREDENTIAL_REQUIRED';
  message: string;
}

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: string;
  };
}
