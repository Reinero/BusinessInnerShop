import { isAxiosError, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import { logger } from '@lark-apaas/client-toolkit/logger';
import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';

import type {
  ApiErrorPayload,
  AddOperationsAdminRequest,
  AddOrderAttachmentRequest,
  BaseExportListResponse,
  BaseExportView,
  BatchConfirmOrdersRequest,
  BatchConfirmOrdersResponse,
  CatalogResponse,
  CommitSupplyImportRequest,
  InventoryOverviewResponse,
  OperationsAdminListResponse,
  OperationsBaseSyncView,
  OperationsOrderExportFormat,
  PurchaseActivityView,
  PurchaseIdentityListResponse,
  OrderAction,
  OrderActionResponse,
  OrderListResponse,
  OrderView,
  ProductMutationRequest,
  ShippingInfoRequest,
  ShippingAddressListResponse,
  SubmitOrderRequest,
  SubmitOrderResponse,
  SupplyImportCommitResponse,
  SupplyImportPreviewResponse,
  SyncOperationsAdminProfilesRequest,
  UpdatePurchaseActivityRequest,
} from '@shared/api.interface';

class PurchaseApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'PurchaseApiError';
    this.status = status;
  }
}

const request = async <ResponseBody>(
  config: AxiosRequestConfig,
): Promise<ResponseBody> => {
  try {
    const response: AxiosResponse<ResponseBody> = await axiosForBackend<ResponseBody>(config);
    if (response.status === 403) {
      throw new PurchaseApiError('无操作权限，请联系管理员分配角色', 403);
    }
    if (response.status >= 400) {
      throw new PurchaseApiError('请求未成功，请稍后重试', response.status);
    }
    return response.data;
  } catch (error: unknown) {
    if (error instanceof PurchaseApiError) throw error;
    if (isAxiosError<ApiErrorPayload>(error)) {
      const status: number = error.response?.status ?? 0;
      const message: string = error.response?.data?.error?.message
        ?? error.message
        ?? '网络请求失败';
      if (status === 403) {
        throw new PurchaseApiError('无操作权限，请联系管理员分配角色', status);
      }
      throw new PurchaseApiError(message, status);
    }
    logger.error('内购接口请求失败', error);
    throw new PurchaseApiError('网络请求失败，请稍后重试', 0);
  }
};

export const getCatalog = async (): Promise<CatalogResponse> => request<CatalogResponse>({
  url: '/api/purchase/catalog',
  method: 'GET',
});

export const submitOrder = async (
  payload: SubmitOrderRequest,
): Promise<SubmitOrderResponse> => request<SubmitOrderResponse>({
  url: '/api/purchase/orders',
  method: 'POST',
  data: payload,
});

export const listMyOrders = async (): Promise<OrderListResponse> => request<OrderListResponse>({
  url: '/api/purchase/orders/mine',
  method: 'GET',
});

export const getMyOrder = async (orderId: string): Promise<OrderView> => request<OrderView>({
  url: `/api/purchase/orders/${orderId}`,
  method: 'GET',
});

export const updateShippingInfo = async (
  orderId: string,
  payload: ShippingInfoRequest,
): Promise<OrderActionResponse> => request<OrderActionResponse>({
  url: `/api/purchase/orders/${orderId}/shipping`,
  method: 'PUT',
  data: payload,
});

export const cancelMyOrder = async (
  orderId: string,
  idempotencyKey: string,
): Promise<OrderActionResponse> => request<OrderActionResponse>({
  url: `/api/purchase/orders/${orderId}/cancel`,
  method: 'POST',
  data: { action: 'CANCEL', idempotencyKey },
});

export const listOperationsOrders = async (): Promise<OrderListResponse> =>
  request<OrderListResponse>({
    url: '/api/purchase/operations/orders',
    method: 'GET',
  });

export const getInventoryOverview = async (): Promise<InventoryOverviewResponse> =>
  request<InventoryOverviewResponse>({
    url: '/api/purchase/operations/inventory',
    method: 'GET',
  });

export const listOperationsAdmins = async (): Promise<OperationsAdminListResponse> =>
  request<OperationsAdminListResponse>({
    url: '/api/purchase/operations/admins',
    method: 'GET',
  });

export const addOperationsAdmin = async (
  payload: AddOperationsAdminRequest,
): Promise<OperationsAdminListResponse> =>
  request<OperationsAdminListResponse>({
    url: '/api/purchase/operations/admins',
    method: 'POST',
    data: payload,
  });

export const syncOperationsAdminProfiles = async (
  payload: SyncOperationsAdminProfilesRequest,
): Promise<OperationsAdminListResponse> => request<OperationsAdminListResponse>({
  url: '/api/purchase/operations/admins/profiles',
  method: 'POST',
  data: payload,
});

export const getPurchaseActivity = async (): Promise<PurchaseActivityView> =>
  request<PurchaseActivityView>({
    url: '/api/purchase/activity',
    method: 'GET',
  });

export const updatePurchaseActivity = async (
  payload: UpdatePurchaseActivityRequest,
): Promise<PurchaseActivityView> => request<PurchaseActivityView>({
  url: '/api/purchase/operations/activity',
  method: 'PATCH',
  data: payload,
});

export const addOrderAttachment = async (
  orderId: string,
  payload: AddOrderAttachmentRequest,
): Promise<OrderActionResponse> => request<OrderActionResponse>({
  url: `/api/purchase/orders/${orderId}/attachments`,
  method: 'POST',
  data: payload,
});

export const listMyShippingAddresses = async (): Promise<ShippingAddressListResponse> =>
  request<ShippingAddressListResponse>({
    url: '/api/purchase/shipping-addresses/mine',
    method: 'GET',
  });

export const updateMyShippingAddress = async (
  addressId: string,
  payload: ShippingInfoRequest,
): Promise<ShippingAddressListResponse> => request<ShippingAddressListResponse>({
  url: `/api/purchase/shipping-addresses/${encodeURIComponent(addressId)}`,
  method: 'PUT',
  data: payload,
});

export const deleteMyShippingAddress = async (
  addressId: string,
): Promise<ShippingAddressListResponse> => request<ShippingAddressListResponse>({
  url: `/api/purchase/shipping-addresses/${encodeURIComponent(addressId)}`,
  method: 'DELETE',
});

export const removeOrderAttachment = async (
  orderId: string,
  attachmentId: string,
): Promise<OrderActionResponse> => request<OrderActionResponse>({
  url: `/api/purchase/orders/${orderId}/attachments/${attachmentId}`,
  method: 'DELETE',
});

export const removeOperationsAdmin = async (userId: string): Promise<OperationsAdminListResponse> =>
  request<OperationsAdminListResponse>({
    url: `/api/purchase/operations/admins/${encodeURIComponent(userId)}`,
    method: 'DELETE',
  });

export const listPurchaseIdentities = async (): Promise<PurchaseIdentityListResponse> =>
  request<PurchaseIdentityListResponse>({ url: '/api/purchase/operations/identities', method: 'GET' });

export const addPurchaseEmployee = async (userId: string): Promise<PurchaseIdentityListResponse> =>
  request<PurchaseIdentityListResponse>({
    url: '/api/purchase/operations/employees', method: 'POST', data: { userId },
  });

export const removePurchaseEmployee = async (userId: string): Promise<PurchaseIdentityListResponse> =>
  request<PurchaseIdentityListResponse>({
    url: `/api/purchase/operations/employees/${encodeURIComponent(userId)}`, method: 'DELETE',
  });

export const hardenAdminRole = async (): Promise<PurchaseIdentityListResponse> =>
  request<PurchaseIdentityListResponse>({
    url: '/api/purchase/operations/admins/harden', method: 'POST',
  });

export const createProduct = async (
  payload: ProductMutationRequest,
): Promise<InventoryOverviewResponse> => request<InventoryOverviewResponse>({
  url: '/api/purchase/operations/products', method: 'POST', data: payload,
});

export const updateProduct = async (
  productId: string,
  payload: ProductMutationRequest,
): Promise<InventoryOverviewResponse> => request<InventoryOverviewResponse>({
  url: `/api/purchase/operations/products/${productId}`, method: 'PUT', data: payload,
});

export const updateProductBatch = async (
  productId: string,
  batchId: string,
  payload: ProductMutationRequest,
): Promise<InventoryOverviewResponse> => request<InventoryOverviewResponse>({
  url: `/api/purchase/operations/products/${productId}/batches/${batchId}`,
  method: 'PUT',
  data: payload,
});

export const deactivateProductBatch = async (
  productId: string,
  batchId: string,
): Promise<InventoryOverviewResponse> => request<InventoryOverviewResponse>({
  url: `/api/purchase/operations/products/${productId}/batches/${batchId}`,
  method: 'DELETE',
});

export const deactivateProduct = async (
  productId: string,
): Promise<InventoryOverviewResponse> => request<InventoryOverviewResponse>({
  url: `/api/purchase/operations/products/${productId}`, method: 'DELETE',
});

export const previewSupplyImport = async (
  file: File,
): Promise<SupplyImportPreviewResponse> => {
  const data = new FormData();
  data.append('file', file);
  return request<SupplyImportPreviewResponse>({
    url: '/api/purchase/operations/supply-import/preview',
    method: 'POST',
    data,
  });
};

export const commitSupplyImport = async (
  payload: CommitSupplyImportRequest,
): Promise<SupplyImportCommitResponse> => request<SupplyImportCommitResponse>({
  url: '/api/purchase/operations/supply-import/commit', method: 'POST', data: payload,
});

export const getOperationsBaseSync = async (): Promise<OperationsBaseSyncView> =>
  request<OperationsBaseSyncView>({ url: '/api/purchase/operations/base-sync', method: 'GET' });

export const performOperationsAction = async (
  orderId: string,
  action: OrderAction,
  idempotencyKey: string,
): Promise<OrderActionResponse> => request<OrderActionResponse>({
  url: `/api/purchase/operations/orders/${orderId}/actions`,
  method: 'POST',
  data: { action, idempotencyKey },
});

export const batchConfirmOperationsOrders = async (
  payload: BatchConfirmOrdersRequest,
): Promise<BatchConfirmOrdersResponse> => request<BatchConfirmOrdersResponse>({
  url: '/api/purchase/operations/orders/batch-confirm',
  method: 'POST',
  data: payload,
});

export const exportOperationsOrders = async (
  format: OperationsOrderExportFormat,
): Promise<void> => {
  const workbook: Blob = await request<Blob>({
    url: `/api/purchase/operations/orders/export?format=${format}`,
    method: 'GET',
    responseType: 'blob',
  });
  const objectUrl: string = URL.createObjectURL(workbook);
  const anchor: HTMLAnchorElement = document.createElement('a');
  anchor.href = objectUrl;
  const prefix: string = format === 'LOGISTICS' ? '爱碧生供应链物流订单' : '爱碧生供货订单';
  anchor.download = `${prefix}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
};

export const listOperationsBaseExports = async (): Promise<BaseExportListResponse> =>
  request<BaseExportListResponse>({
    url: '/api/purchase/operations/order-exports',
    method: 'GET',
  });

export const createOperationsBaseExport = async (
  format: OperationsOrderExportFormat,
): Promise<BaseExportView> => request<BaseExportView>({
  url: '/api/purchase/operations/order-exports',
  method: 'POST',
  data: { format },
});

export const deleteOperationsBaseExport = async (
  exportNo: string,
): Promise<BaseExportView> => request<BaseExportView>({
  url: `/api/purchase/operations/order-exports/${encodeURIComponent(exportNo)}`,
  method: 'DELETE',
  data: { reason: '管理员在运营台作废导出副本' },
});
