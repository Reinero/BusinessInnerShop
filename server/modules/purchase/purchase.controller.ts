import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CanRole, NeedLogin } from '@lark-apaas/fullstack-nestjs-core';
import type { Request, Response } from 'express';

import type {
  CatalogResponse,
  InventoryOverviewResponse,
  AddOperationsAdminRequest,
  AddOrderAttachmentRequest,
  CommitSupplyImportRequest,
  CreateBaseExportRequest,
  DeleteBaseExportRequest,
  BaseExportListResponse,
  BaseExportView,
  BatchConfirmOrdersRequest,
  BatchConfirmOrdersResponse,
  OperationsAdminListResponse,
  OperationsBaseSyncView,
  OperationsOrderExportFormat,
  PurchaseActivityView,
  PurchaseIdentityListResponse,
  OrderActionRequest,
  OrderActionResponse,
  OrderListResponse,
  OrderView,
  ProductMutationRequest,
  ShippingInfoRequest,
  ShippingAddressListResponse,
  SupplyImportCommitResponse,
  SupplyImportPreviewResponse,
  SubmitOrderRequest,
  SubmitOrderResponse,
  SyncOperationsAdminProfilesRequest,
  UpdatePurchaseActivityRequest,
} from '@shared/api.interface';
import { PurchaseService, type UploadedSpreadsheet } from './purchase.service';

@Controller('api/purchase')
export class PurchaseController {
  constructor(private readonly purchaseService: PurchaseService) {}

  @NeedLogin()
  @Get('catalog')
  async getCatalog(): Promise<CatalogResponse> {
    return this.purchaseService.getCatalog();
  }

  @NeedLogin()
  @Get('activity')
  async getPurchaseActivity(): Promise<PurchaseActivityView> {
    return this.purchaseService.getPurchaseActivity();
  }

  @NeedLogin()
  @Post('orders')
  async submitOrder(
    @Req() req: Request,
    @Body() body: SubmitOrderRequest,
  ): Promise<SubmitOrderResponse> {
    const buyerId: string = req.userContext.userId;
    const buyerName: string = req.userContext.userName;
    return this.purchaseService.submitOrder(buyerId, buyerName, body);
  }

  @NeedLogin()
  @Get('orders/mine')
  async listMyOrders(@Req() req: Request): Promise<OrderListResponse> {
    return this.purchaseService.listMyOrders(req.userContext.userId);
  }

  @NeedLogin()
  @Get('orders/:id')
  async getMyOrder(
    @Param('id') orderId: string,
    @Req() req: Request,
  ): Promise<OrderView> {
    return this.purchaseService.getMyOrder(orderId, req.userContext.userId);
  }

  @NeedLogin()
  @Put('orders/:id/shipping')
  async updateShippingInfo(
    @Param('id') orderId: string,
    @Req() req: Request,
    @Body() body: ShippingInfoRequest,
  ): Promise<OrderActionResponse> {
    return this.purchaseService.updateShippingInfo(orderId, req.userContext.userId, body);
  }

  @NeedLogin()
  @Post('orders/:id/cancel')
  async cancelMyOrder(
    @Param('id') orderId: string,
    @Req() req: Request,
    @Body() body: OrderActionRequest,
  ): Promise<OrderActionResponse> {
    return this.purchaseService.cancelMyOrder(
      orderId,
      req.userContext.userId,
      body.idempotencyKey,
    );
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Get('operations/admins')
  async listOperationsAdmins(): Promise<OperationsAdminListResponse> {
    return this.purchaseService.listOperationsAdmins();
  }

  @NeedLogin()
  @Get('shipping-addresses/mine')
  async listMyShippingAddresses(@Req() req: Request): Promise<ShippingAddressListResponse> {
    return this.purchaseService.listMyShippingAddresses(req.userContext.userId);
  }

  @NeedLogin()
  @Put('shipping-addresses/:addressId')
  async updateMyShippingAddress(
    @Param('addressId') addressId: string,
    @Req() req: Request,
    @Body() body: ShippingInfoRequest,
  ): Promise<ShippingAddressListResponse> {
    return this.purchaseService.updateMyShippingAddress(
      req.userContext.userId,
      addressId,
      body,
    );
  }

  @NeedLogin()
  @Delete('shipping-addresses/:addressId')
  async deleteMyShippingAddress(
    @Param('addressId') addressId: string,
    @Req() req: Request,
  ): Promise<ShippingAddressListResponse> {
    return this.purchaseService.deleteMyShippingAddress(
      req.userContext.userId,
      addressId,
    );
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/admins')
  async addOperationsAdmin(
    @Body() body: AddOperationsAdminRequest,
  ): Promise<OperationsAdminListResponse> {
    return this.purchaseService.addOperationsAdmin(body);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/admins/profiles')
  async syncOperationsAdminProfiles(
    @Body() body: SyncOperationsAdminProfilesRequest,
  ): Promise<OperationsAdminListResponse> {
    return this.purchaseService.syncOperationsAdminProfiles(body);
  }

  @NeedLogin()
  @Post('orders/:id/attachments')
  async addOrderAttachment(
    @Param('id') orderId: string,
    @Req() req: Request,
    @Body() body: AddOrderAttachmentRequest,
  ): Promise<OrderActionResponse> {
    return this.purchaseService.addOrderAttachment(orderId, req.userContext.userId, body);
  }

  @NeedLogin()
  @Delete('orders/:id/attachments/:attachmentId')
  async removeOrderAttachment(
    @Param('id') orderId: string,
    @Param('attachmentId') attachmentId: string,
    @Req() req: Request,
  ): Promise<OrderActionResponse> {
    return this.purchaseService.removeOrderAttachment(
      orderId,
      attachmentId,
      req.userContext.userId,
    );
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Delete('operations/admins/:userId')
  async removeOperationsAdmin(
    @Param('userId') userId: string,
    @Req() req: Request,
  ): Promise<OperationsAdminListResponse> {
    return this.purchaseService.removeOperationsAdmin(req.userContext.userId, userId);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Get('operations/identities')
  async listPurchaseIdentities(): Promise<PurchaseIdentityListResponse> {
    return this.purchaseService.listPurchaseIdentities();
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/employees')
  async addPurchaseEmployee(
    @Body() body: AddOperationsAdminRequest,
  ): Promise<PurchaseIdentityListResponse> {
    await this.purchaseService.addRoleMember('purchase_employee', body.userId);
    return this.purchaseService.listPurchaseIdentities();
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Delete('operations/employees/:userId')
  async removePurchaseEmployee(
    @Param('userId') userId: string,
  ): Promise<PurchaseIdentityListResponse> {
    await this.purchaseService.removeRoleMember('purchase_employee', userId);
    return this.purchaseService.listPurchaseIdentities();
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/admins/harden')
  async hardenAdminRole(@Req() req: Request): Promise<PurchaseIdentityListResponse> {
    await this.purchaseService.hardenAdminRole(req.userContext.userId);
    return this.purchaseService.listPurchaseIdentities();
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Get('operations/orders')
  async listOperationsOrders(): Promise<OrderListResponse> {
    return this.purchaseService.listOperationsOrders();
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Patch('operations/activity')
  async updatePurchaseActivity(
    @Body() body: UpdatePurchaseActivityRequest,
  ): Promise<PurchaseActivityView> {
    return this.purchaseService.updatePurchaseActivity(body.enabled);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Get('operations/inventory')
  async getInventoryOverview(): Promise<InventoryOverviewResponse> {
    return this.purchaseService.getInventoryOverview();
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/products')
  async createProduct(
    @Body() body: ProductMutationRequest,
  ): Promise<InventoryOverviewResponse> {
    return this.purchaseService.createProduct(body);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Put('operations/products/:id')
  async updateProduct(
    @Param('id') productId: string,
    @Body() body: ProductMutationRequest,
  ): Promise<InventoryOverviewResponse> {
    return this.purchaseService.updateProduct(productId, body);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Put('operations/products/:id/batches/:batchId')
  async updateProductBatch(
    @Param('id') productId: string,
    @Param('batchId') batchId: string,
    @Body() body: ProductMutationRequest,
  ): Promise<InventoryOverviewResponse> {
    return this.purchaseService.updateProductBatch(productId, batchId, body);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Delete('operations/products/:id/batches/:batchId')
  async deactivateProductBatch(
    @Param('id') productId: string,
    @Param('batchId') batchId: string,
  ): Promise<InventoryOverviewResponse> {
    return this.purchaseService.deactivateProductBatch(productId, batchId);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Delete('operations/products/:id')
  async deactivateProduct(
    @Param('id') productId: string,
  ): Promise<InventoryOverviewResponse> {
    return this.purchaseService.deactivateProduct(productId);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/supply-import/preview')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  async previewSupplyImport(
    @UploadedFile() file: UploadedSpreadsheet | undefined,
  ): Promise<SupplyImportPreviewResponse> {
    if (!file) {
      throw new BadRequestException('请选择需要导入的 Excel 文件');
    }
    return this.purchaseService.previewSupplyImport(file);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/supply-import/commit')
  async commitSupplyImport(
    @Req() req: Request,
    @Body() body: CommitSupplyImportRequest,
  ): Promise<SupplyImportCommitResponse> {
    return this.purchaseService.commitSupplyImport(
      req.userContext.userId,
      req.userContext.userName,
      body,
    );
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Get('operations/base-sync')
  getOperationsBaseSync(): OperationsBaseSyncView {
    return this.purchaseService.getOperationsBaseSync();
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Get('operations/orders/export')
  async exportOperationsOrders(
    @Query('format') format: OperationsOrderExportFormat = 'STANDARD',
    @Res() response: Response,
  ): Promise<void> {
    const workbook: Buffer = await this.purchaseService.exportOperationsOrders(format);
    const prefix: string = format === 'LOGISTICS'
      ? 'aibisheng-logistics-orders'
      : 'employee-orders';
    const filename = `${prefix}-${new Date().toISOString().slice(0, 10)}.xlsx`;
    response.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    response.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    response.send(workbook);
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Get('operations/order-exports')
  async listOperationsBaseExports(): Promise<BaseExportListResponse> {
    return this.purchaseService.listOperationsBaseExports();
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/order-exports')
  async createOperationsBaseExport(
    @Req() req: Request,
    @Body() body: CreateBaseExportRequest,
  ): Promise<BaseExportView> {
    return this.purchaseService.createOperationsBaseExport(
      body.format,
      req.userContext.userName,
    );
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Delete('operations/order-exports/:exportNo')
  async deleteOperationsBaseExport(
    @Param('exportNo') exportNo: string,
    @Req() req: Request,
    @Body() body: DeleteBaseExportRequest,
  ): Promise<BaseExportView> {
    return this.purchaseService.deleteOperationsBaseExport(
      exportNo,
      req.userContext.userName,
      body.reason ?? '',
    );
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/orders/batch-confirm')
  async batchConfirmOperationsOrders(
    @Req() req: Request,
    @Body() body: BatchConfirmOrdersRequest,
  ): Promise<BatchConfirmOrdersResponse> {
    return this.purchaseService.batchConfirmOperationsOrders(
      body.orderIds,
      req.userContext.userId,
      req.userContext.userName,
      body.idempotencyKey,
    );
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Post('operations/orders/:id/actions')
  async performOperationsAction(
    @Param('id') orderId: string,
    @Req() req: Request,
    @Body() body: OrderActionRequest,
  ): Promise<OrderActionResponse> {
    return this.purchaseService.performOperationsAction(
      orderId,
      req.userContext.userId,
      req.userContext.userName,
      body.action,
      body.idempotencyKey,
    );
  }
}
