import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { CanRole, NeedLogin } from '@lark-apaas/fullstack-nestjs-core';
import type { Request } from 'express';

import type {
  CatalogResponse,
  InventoryOverviewResponse,
  OrderActionRequest,
  OrderActionResponse,
  OrderListResponse,
  SubmitOrderRequest,
  SubmitOrderResponse,
} from '@shared/api.interface';
import { PurchaseService } from './purchase.service';

@Controller('api/purchase')
export class PurchaseController {
  constructor(private readonly purchaseService: PurchaseService) {}

  @NeedLogin()
  @Get('catalog')
  async getCatalog(): Promise<CatalogResponse> {
    return this.purchaseService.getCatalog();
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
