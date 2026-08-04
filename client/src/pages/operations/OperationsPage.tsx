import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import {
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  MapPin,
  PackageCheck,
  Phone,
  RefreshCw,
  RotateCcw,
  Truck,
  Warehouse,
} from 'lucide-react';
import { toast } from 'sonner';

import type {
  InventoryOverviewItem,
  InventoryOverviewResponse,
  OrderAction,
  OrderStatus,
  OrderView,
} from '@shared/api.interface';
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
import { Skeleton } from '@client/src/components/ui/skeleton';

const money = (cents: number): string => `¥${(cents / 100).toFixed(2)}`;

const statusText = (status: OrderStatus): string => {
  if (status === 'SUBMITTED') return '待确认';
  if (status === 'CONFIRMED') return '待配货';
  if (status === 'FULFILLING') return '配货中';
  if (status === 'COMPLETED') return '已完成';
  return '已取消';
};

interface NextAction {
  action: OrderAction;
  label: string;
}

const nextAction = (status: OrderStatus): NextAction | null => {
  if (status === 'SUBMITTED') return { action: 'CONFIRM', label: '确认订单' };
  if (status === 'CONFIRMED') return { action: 'START_FULFILLMENT', label: '开始配货' };
  if (status === 'FULFILLING') return { action: 'COMPLETE', label: '完成履约' };
  return null;
};

const OperationsPage = () => {
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [inventory, setInventory] = useState<InventoryOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [processingOrderId, setProcessingOrderId] = useState<string>('');
  const [exporting, setExporting] = useState<boolean>(false);

  const loadData = async (): Promise<void> => {
    try {
      setLoading(true);
      const [ordersResponse, inventoryResponse] = await Promise.all([
        purchase.listOperationsOrders(),
        purchase.getInventoryOverview(),
      ]);
      setOrders(ordersResponse.orders);
      setInventory(inventoryResponse);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '运营数据加载失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const lowStockItems: InventoryOverviewItem[] = useMemo(() => (
    inventory?.items
      .filter((item: InventoryOverviewItem) => item.availableQty <= 10)
      .sort((left: InventoryOverviewItem, right: InventoryOverviewItem) =>
        left.availableQty - right.availableQty)
      .slice(0, 12) ?? []
  ), [inventory]);

  const performAction = async (orderId: string, action: OrderAction): Promise<void> => {
    try {
      setProcessingOrderId(orderId);
      await purchase.performOperationsAction(orderId, action, crypto.randomUUID());
      toast.success('订单状态与库存流水已同步更新');
      await loadData();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '操作失败');
    } finally {
      setProcessingOrderId('');
    }
  };

  const exportOrders = async (): Promise<void> => {
    try {
      setExporting(true);
      await purchase.exportOperationsOrders();
      toast.success('供货订单 Excel 已导出');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '导出失败');
    } finally {
      setExporting(false);
    }
  };

  if (loading || !inventory) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_: unknown, index: number) => (
            <Skeleton key={index} className="h-32 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const activeOrders: number = orders.filter((order: OrderView) => (
    order.status !== 'COMPLETED' && order.status !== 'CANCELLED'
  )).length;

  const stats = [
    { label: '初始库存', value: inventory.totalInitialQty, icon: Warehouse },
    { label: '可用库存', value: inventory.totalAvailableQty, icon: Boxes },
    { label: '订单预留', value: inventory.totalReservedQty, icon: ClipboardCheck },
    { label: '已售数量', value: inventory.totalSoldQty, icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-[1.75rem] border border-[#08a7b4]/15 bg-gradient-to-r from-[#edf9f7] via-white to-[#f5fafb] p-6 shadow-sm lg:p-8">
        <div>
          <p className="brand-eyebrow text-[11px] font-semibold text-[#0797a3]">INVENTORY & FULFILLMENT</p>
          <h1 className="brand-display mt-2 text-3xl font-semibold tracking-tight text-primary sm:text-4xl">爱碧生内购运营台</h1>
          <p className="mt-2 text-muted-foreground">{activeOrders} 笔处理中订单 · 所有库存变化均记录不可变流水</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button className="rounded-full bg-[#08a7b4] text-white hover:bg-[#078e98]" type="button" onClick={() => void exportOrders()} disabled={exporting}>
            <FileSpreadsheet />{exporting ? '正在导出…' : '导出供货 Excel'}
          </Button>
          <Button className="rounded-full bg-white" type="button" variant="outline" onClick={() => void loadData()}>
            <RefreshCw />刷新数据
          </Button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-ai-section-type="card-stat">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="brand-stat-card rounded-2xl">
              <CardContent className="flex items-center justify-between gap-4 pt-6">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="mt-2 text-3xl font-semibold">{stat.value.toLocaleString()}</p>
                </div>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-[#0797a3] shadow-sm"><Icon /></span>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="brand-display text-2xl font-semibold text-primary">订单履约</h2>
          <p className="mt-1 text-sm text-muted-foreground">确认 → 配货 → 完成；完成时预留库存转为已售。</p>
        </div>
        <div className="space-y-4" data-ai-section-type="card-list">
          {orders.map((order: OrderView) => {
            const primaryAction: NextAction | null = nextAction(order.status);
            const canCancel: boolean = order.status !== 'CANCELLED';
            return (
              <Card key={order.id} className="brand-page-card rounded-2xl">
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 space-y-0">
                  <div>
                    <CardTitle className="text-lg">{order.orderNo}</CardTitle>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {order.buyerName} · {dayjs(order.createdAt).format('MM-DD HH:mm')} · {order.totalItemQty} 件
                    </p>
                  </div>
                  <Badge variant={order.status === 'CANCELLED' ? 'outline' : 'secondary'}>{statusText(order.status)}</Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-sm text-muted-foreground">
                    {order.items.map((item) => `${item.productName} × ${item.quantity}`).join('；')}
                    <span className="ml-3 font-semibold text-foreground">{money(order.payableAmountCents)}</span>
                  </div>
                  {order.shippingInfo ? (
                    <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-xl bg-[#edf9f7] p-3 text-sm text-[#35536c]">
                      <span className="font-medium text-primary">{order.shippingInfo.recipientName}</span>
                      <span className="inline-flex items-center gap-1.5"><Phone className="size-4 text-[#0797a3]" />{order.shippingInfo.mobile}</span>
                      <span className="inline-flex items-start gap-1.5"><MapPin className="mt-0.5 size-4 shrink-0 text-[#0797a3]" />{order.shippingInfo.province}{order.shippingInfo.city}{order.shippingInfo.district}{order.shippingInfo.addressDetail}</span>
                    </div>
                  ) : (
                    <p className="rounded-xl bg-warning/10 p-3 text-sm font-medium text-warning">待员工登记收货信息，暂不能确认。</p>
                  )}
                  <div className="flex flex-wrap justify-end gap-2">
                  <div className="flex flex-wrap gap-2">
                    {canCancel && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button type="button" variant="outline" disabled={processingOrderId === order.id}>
                            <RotateCcw />取消并恢复库存
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>确认由管理员取消该订单？</AlertDialogTitle>
                            <AlertDialogDescription>
                              {order.status === 'COMPLETED'
                                ? '该订单已经完成。取消后已售库存会恢复为可用库存，并记录 RESTORE 审计流水。'
                                : '取消后本单全部预留库存会恢复为可用库存，并记录 RELEASE 审计流水。'}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>暂不取消</AlertDialogCancel>
                            <AlertDialogAction onClick={() => void performAction(order.id, 'CANCEL')}>确认取消并恢复</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                    {primaryAction && (
                      <Button
                        type="button"
                        disabled={processingOrderId === order.id
                          || (primaryAction.action === 'CONFIRM' && !order.shippingInfo)}
                        onClick={() => void performAction(order.id, primaryAction.action)}
                      >
                        {primaryAction.action === 'COMPLETE' ? <PackageCheck /> : <Truck />}
                        {processingOrderId === order.id ? '处理中…' : primaryAction.label}
                      </Button>
                    )}
                  </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="brand-display text-2xl font-semibold text-primary">低库存提醒</h2>
          <p className="mt-1 text-sm text-muted-foreground">可用库存不高于 10 件的商品，按库存从低到高排列。</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-ai-section-type="card-list">
          {lowStockItems.map((item: InventoryOverviewItem) => (
            <Card key={item.id} className="brand-page-card rounded-2xl">
              <CardContent className="flex items-start justify-between gap-4 pt-6">
                <div className="min-w-0">
                  <p className="line-clamp-2 font-medium">{item.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{item.skuCode} · {item.batchCount} 个批次</p>
                </div>
                <Badge variant={item.availableQty === 0 ? 'destructive' : 'secondary'}>{item.availableQty} 件</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};

export default OperationsPage;
