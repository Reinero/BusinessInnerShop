import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { MapPin, PackageOpen, Pencil, Phone, RefreshCw, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import type { OrderStatus, OrderView } from '@shared/api.interface';
import { purchase } from '@client/src/api';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@client/src/components/ui/alert-dialog';
import { Badge } from '@client/src/components/ui/badge';
import { Button } from '@client/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@client/src/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@client/src/components/ui/empty';
import { Skeleton } from '@client/src/components/ui/skeleton';

type BadgeVariant = 'default' | 'destructive' | 'outline' | 'secondary';

const money = (cents: number): string => `¥${(cents / 100).toFixed(2)}`;

const statusText = (status: OrderStatus): string => {
  if (status === 'SUBMITTED') return '已提交';
  if (status === 'CONFIRMED') return '已确认';
  if (status === 'FULFILLING') return '配货中';
  if (status === 'COMPLETED') return '已完成';
  return '已取消';
};

const statusVariant = (status: OrderStatus): BadgeVariant => {
  if (status === 'COMPLETED') return 'default';
  if (status === 'CANCELLED') return 'outline';
  if (status === 'FULFILLING') return 'secondary';
  return 'secondary';
};

const MyOrdersPage = () => {
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [cancellingId, setCancellingId] = useState<string>('');

  const loadOrders = async (): Promise<void> => {
    try {
      setLoading(true);
      const response = await purchase.listMyOrders();
      setOrders(response.orders);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '订单加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const cancelOrder = async (orderId: string): Promise<void> => {
    try {
      setCancellingId(orderId);
      await purchase.cancelMyOrder(orderId, crypto.randomUUID());
      toast.success('订单已取消，预留库存已一次性回补');
      await loadOrders();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '取消失败');
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-[1.75rem] border border-[#08a7b4]/15 bg-gradient-to-r from-[#edf9f7] via-white to-[#f5fafb] p-6 shadow-sm lg:p-8">
        <div>
          <p className="brand-eyebrow text-[11px] font-semibold text-[#0797a3]">MY ORDERS</p>
          <h1 className="brand-display mt-2 text-3xl font-semibold tracking-tight text-primary sm:text-4xl">我的内购订单</h1>
          <p className="mt-2 text-muted-foreground">仅展示当前登录员工提交的订单，个人购买记录彼此隔离。</p>
        </div>
        <Button className="rounded-full bg-white" type="button" variant="outline" onClick={() => void loadOrders()} disabled={loading}>
          <RefreshCw className={loading ? 'animate-spin' : ''} />刷新
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_: unknown, index: number) => (
            <Skeleton key={index} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><PackageOpen /></EmptyMedia>
            <EmptyTitle>还没有订单</EmptyTitle>
            <EmptyDescription>从“选购”页面选择商品并提交后，订单会出现在这里。</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-4" data-ai-section-type="card-list">
          {orders.map((order: OrderView) => {
            const canCancel: boolean = order.status === 'SUBMITTED' || order.status === 'CONFIRMED';
            const canEditShipping: boolean = canCancel;
            return (
              <Card key={order.id} className="brand-page-card overflow-hidden rounded-2xl">
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 space-y-0">
                  <div>
                    <CardTitle className="text-lg">订单 {order.orderNo}</CardTitle>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {dayjs(order.createdAt).format('YYYY-MM-DD HH:mm:ss')} · {order.totalItemQty} 件
                    </p>
                  </div>
                  <Badge variant={statusVariant(order.status)}>{statusText(order.status)}</Badge>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="rounded-xl border border-border/70 bg-gradient-to-br from-muted/45 to-white p-3.5">
                        <p className="line-clamp-2 text-sm font-medium">{item.productName}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{item.specification} · {item.skuCode}</p>
                        <p className="mt-2 text-sm">{money(item.unitPriceCents)} × {item.quantity}</p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-[#08a7b4]/15 bg-[#edf9f7]/70 p-4 text-sm">
                    {order.shippingInfo ? (
                      <div className="space-y-1.5 text-[#35536c]">
                        <p className="font-medium text-primary">收货人：{order.shippingInfo.recipientName}</p>
                        <p className="flex items-center gap-2"><Phone className="size-4 text-[#0797a3]" />{order.shippingInfo.mobile}</p>
                        <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-[#0797a3]" />{order.shippingInfo.province}{order.shippingInfo.city}{order.shippingInfo.district}{order.shippingInfo.addressDetail}</p>
                      </div>
                    ) : (
                      <p className="font-medium text-warning">收货信息待登记，管理员暂不能确认订单。</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
                    <div className="text-sm text-muted-foreground">
                      商品 {money(order.totalAmountCents)} + 邮费 {money(order.shippingFeeCents)}
                      <span className="ml-3 text-base font-semibold text-foreground">合计 {money(order.payableAmountCents)}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                    {canEditShipping && (
                      <Button asChild type="button" variant={order.shippingInfo ? 'outline' : 'default'}>
                        <Link to={`/orders/${order.id}/shipping`}><Pencil />{order.shippingInfo ? '修改收货信息' : '填写收货信息'}</Link>
                      </Button>
                    )}
                    {canCancel && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button type="button" variant="outline" disabled={cancellingId === order.id}>
                            <RotateCcw />{cancellingId === order.id ? '取消中…' : '取消订单'}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>确认取消订单？</AlertDialogTitle>
                            <AlertDialogDescription>
                              取消成功后，本单全部预留库存会一次性回补；已取消订单不可恢复。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>暂不取消</AlertDialogCancel>
                            <AlertDialogAction onClick={() => void cancelOrder(order.id)}>确认取消</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyOrdersPage;
