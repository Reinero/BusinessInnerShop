export const ORDER_STATUSES = [
  'SUBMITTED',
  'CONFIRMED',
  'FULFILLING',
  'COMPLETED',
  'CANCELLED',
] as const;

export const ORDER_ACTIONS = [
  'CONFIRM',
  'START_FULFILLMENT',
  'COMPLETE',
  'CANCEL',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type OrderAction = (typeof ORDER_ACTIONS)[number];

export interface PurchaseSettingsView {
  minimumRegularQty: number;
  baseShippingFeeCents: number;
  extraRegularFeeCents: number;
  sampleFeeCents: number;
  maximumQtyPerSku: number;
  shippingRegion: string;
}

export interface ProductSummary {
  id: string;
  skuCode: string;
  name: string;
  specification: string;
  category: string;
  priceCents: number;
  isSample: boolean;
  availableQty: number;
  nearestExpiryDate: string | null;
  batchCount: number;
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
  items: OrderItemView[];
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

export interface InventoryOverviewItem extends ProductSummary {
  initialQty: number;
  reservedQty: number;
  soldQty: number;
}

export interface InventoryOverviewResponse {
  items: InventoryOverviewItem[];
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
}

export interface PurchaseIdentityListResponse {
  employees: OperationsAdminView[];
  admins: OperationsAdminView[];
  adminBroadScope: boolean;
}

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: string;
  };
}
