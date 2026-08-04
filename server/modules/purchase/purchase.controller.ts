import { Body, Controller, Delete, Get, Param, Post, Put, Req, Res } from '@nestjs/common';
import { CanRole, NeedLogin } from '@lark-apaas/fullstack-nestjs-core';
import type { Request, Response } from 'express';

import type {
  CatalogResponse,
  InventoryOverviewResponse,
  AddOperationsAdminRequest,
  OperationsAdminListResponse,
  PurchaseIdentityListResponse,
  OrderActionRequest,
  OrderActionResponse,
  OrderListResponse,
  OrderView,
  ShippingInfoRequest,
  SubmitOrderRequest,
  SubmitOrderResponse,
} from '@shared/api.interface';
import { PurchaseService } from './purchase.service';

@Controller('api/purchase')
export class PurchaseController {
  constructor(private readonly purchaseService: PurchaseService) {}

  @NeedLogin()
  @CanRole(['purchase_employee', 'purchase_ops_admin'])
  @Get('catalog')
  async getCatalog(): Promise<CatalogResponse> {
    return this.purchaseService.getCatalog();
  }

  @NeedLogin()
  @CanRole(['purchase_employee', 'purchase_ops_admin'])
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
  @CanRole(['purchase_employee', 'purchase_ops_admin'])
  @Get('orders/mine')
  async listMyOrders(@Req() req: Request): Promise<OrderListResponse> {
    return this.purchaseService.listMyOrders(req.userContext.userId);
  }

  @NeedLogin()
  @CanRole(['purchase_employee', 'purchase_ops_admin'])
  @Get('orders/:id')
  async getMyOrder(
    @Param('id') orderId: string,
    @Req() req: Request,
  ): Promise<OrderView> {
    return this.purchaseService.getMyOrder(orderId, req.userContext.userId);
  }

  @NeedLogin()
  @CanRole(['purchase_employee', 'purchase_ops_admin'])
  @Put('orders/:id/shipping')
  async updateShippingInfo(
    @Param('id') orderId: string,
    @Req() req: Request,
    @Body() body: ShippingInfoRequest,
  ): Promise<OrderActionResponse> {
    return this.purchaseService.updateShippingInfo(orderId, req.userContext.userId, body);
  }

  @NeedLogin()
  @CanRole(['purchase_employee', 'purchase_ops_admin'])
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
  @CanRole(['purchase_ops_admin'])
  @Post('operations/admins')
  async addOperationsAdmin(
    @Body() body: AddOperationsAdminRequest,
  ): Promise<OperationsAdminListResponse> {
    return this.purchaseService.addOperationsAdmin(body.userId);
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
  @Get('operations/inventory')
  async getInventoryOverview(): Promise<InventoryOverviewResponse> {
    return this.purchaseService.getInventoryOverview();
  }

  @NeedLogin()
  @CanRole(['purchase_ops_admin'])
  @Get('operations/orders/export')
  async exportOperationsOrders(@Res() response: Response): Promise<void> {
    const workbook: Buffer = await this.purchaseService.exportOperationsOrders();
    const filename = `employee-orders-${new Date().toISOString().slice(0, 10)}.xlsx`;
    response.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    response.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    response.send(workbook);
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
      body.action,
      body.idempotencyKey,
    );
  }
}
