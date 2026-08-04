import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import {
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  ShieldCheck,
  UserPlus,
  UserMinus,
  MapPin,
  PackageCheck,
  Phone,
  RefreshCw,
  RotateCcw,
  Truck,
  Warehouse,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUserProfile } from '@lark-apaas/client-toolkit/hooks/useCurrentUserProfile';

import type {
  InventoryOverviewItem,
  InventoryOverviewResponse,
  OperationsAdminView,
  OrderAction,
  OrderStatus,
  OrderView,
} from '@shared/api.interface';
import { purchase } from '@client/src/api';
import { UserSelect } from '@client/src/components/business-ui/user-select';
import type { User } from '@client/src/components/business-ui/types/user';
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
import { Avatar, AvatarFallback, AvatarImage } from '@client/src/components/ui/avatar';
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
  const currentUser = useCurrentUserProfile();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [inventory, setInventory] = useState<InventoryOverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [processingOrderId, setProcessingOrderId] = useState<string>('');
  const [exporting, setExporting] = useState<boolean>(false);
  const [admins, setAdmins] = useState<OperationsAdminView[]>([]);
  const [employees, setEmployees] = useState<OperationsAdminView[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<User | null>(null);
  const [adminBroadScope, setAdminBroadScope] = useState<boolean>(false);
  const [selectedAdmin, setSelectedAdmin] = useState<User | null>(null);
  const [updatingAdminId, setUpdatingAdminId] = useState<string>('');

  const loadData = async (): Promise<void> => {
    try {
      setLoading(true);
      const [ordersResponse, inventoryResponse, identitiesResponse] = await Promise.all([
        purchase.listOperationsOrders(),
        purchase.getInventoryOverview(),
        purchase.listPurchaseIdentities(),
      ]);
      setOrders(ordersResponse.orders);
      setInventory(inventoryResponse);
      setAdmins(identitiesResponse.admins);
      setEmployees(identitiesResponse.employees);
      setAdminBroadScope(identitiesResponse.adminBroadScope);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '运营数据加载失败');
    } finally {
      setLoading(false);
    }
  };

  const addEmployee = async (): Promise<void> => {
    const userId = selectedEmployee?.user_id;
    if (!userId) return;
    try {
      setUpdatingAdminId(userId);
      const response = await purchase.addPurchaseEmployee(userId);
      setEmployees(response.employees);
      setSelectedEmployee(null);
      toast.success('已分配内购员工身份');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '添加内购员工失败');
    } finally {
      setUpdatingAdminId('');
    }
  };

  const removeEmployee = async (userId: string): Promise<void> => {
    try {
      setUpdatingAdminId(userId);
      const response = await purchase.removePurchaseEmployee(userId);
      setEmployees(response.employees);
      toast.success('内购员工身份已移除');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '移除内购员工失败');
    } finally {
      setUpdatingAdminId('');
    }
  };

  const hardenAdminScope = async (): Promise<void> => {
    try {
      setUpdatingAdminId('harden');
      const response = await purchase.hardenAdminRole();
      setAdmins(response.admins);
      setAdminBroadScope(response.adminBroadScope);
      toast.success('管理员范围已收紧为指定人员');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '收紧管理员范围失败');
    } finally {
      setUpdatingAdminId('');
    }
  };

  const addAdmin = async (): Promise<void> => {
    const userId = selectedAdmin?.user_id;
    if (!userId) {
      toast.error('请先选择一名员工');
      return;
    }
    try {
      setUpdatingAdminId(userId);
      const response = await purchase.addOperationsAdmin(userId);
      setAdmins(response.admins);
      setSelectedAdmin(null);
      toast.success('管理员已添加，权限将在其下次进入应用时生效');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '添加管理员失败');
    } finally {
      setUpdatingAdminId('');
    }
  };

  const removeAdmin = async (userId: string): Promise<void> => {
    try {
      setUpdatingAdminId(userId);
      const response = await purchase.removeOperationsAdmin(userId);
      setAdmins(response.admins);
      toast.success('管理员权限已移除');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '移除管理员失败');
    } finally {
      setUpdatingAdminId('');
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
          <h2 className="brand-display flex items-center gap-2 text-2xl font-semibold text-primary">
            <ShieldCheck className="size-6 text-[#0797a3]" />管理员管理
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">管理员可进入运营台、处理与取消订单、恢复库存并导出供货 Excel。</p>
        </div>
        <Card className="brand-page-card rounded-2xl">
          <CardContent className="space-y-5 pt-6">
            <div className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${adminBroadScope ? 'border-destructive/30 bg-destructive/5' : 'bg-muted/30'}`}>
              <p className={`text-sm font-medium ${adminBroadScope ? 'text-destructive' : 'text-muted-foreground'}`}>
                {adminBroadScope
                  ? '检测到管理员角色包含宽泛成员范围，分享链接可能让其他人获得管理员权限。'
                  : '管理员应仅保留明确指定的个人账号；可随时重新收紧并清除隐式成员范围。'}
              </p>
              <Button type="button" variant={adminBroadScope ? 'destructive' : 'outline'} disabled={Boolean(updatingAdminId)} onClick={() => void hardenAdminScope()}>
                {adminBroadScope ? '立即收紧权限' : '重置为指定管理员'}
              </Button>
            </div>
            <div className="rounded-2xl border p-4">
              <h3 className="font-semibold">内购员工</h3>
              <p className="mt-1 text-sm text-muted-foreground">只有被添加到此名单的员工才能进入商城、下单和查看本人订单。</p>
              <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-end">
                <div className="min-w-0 flex-1">
                  <UserSelect value={selectedEmployee} valueType="object" multiple={false} accountType="apaas" placeholder="搜索并添加内购员工" onChange={(value) => setSelectedEmployee(value as User | null)} />
                </div>
                <Button type="button" disabled={!selectedEmployee?.user_id || Boolean(updatingAdminId)} onClick={() => void addEmployee()}><UserPlus />添加内购员工</Button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {employees.map((employee) => (
                  <Badge key={employee.userId} variant="secondary" className="gap-2 px-3 py-2">
                    {employee.name}
                    <button type="button" aria-label={`移除内购员工 ${employee.name}`} onClick={() => void removeEmployee(employee.userId)}><UserMinus className="size-3.5" /></button>
                  </Badge>
                ))}
                {employees.length === 0 && <p className="text-sm text-muted-foreground">尚未添加内购员工。</p>}
              </div>
            </div>
            <div className="flex flex-col gap-3 md:flex-row md:items-end">
              <div className="min-w-0 flex-1">
                <p className="mb-2 text-sm font-medium">选择员工</p>
                <UserSelect
                  value={selectedAdmin}
                  valueType="object"
                  multiple={false}
                  accountType="apaas"
                  placeholder="搜索姓名并选择员工"
                  onChange={(value) => setSelectedAdmin(value as User | null)}
                />
              </div>
              <Button type="button" className="md:min-w-36" disabled={!selectedAdmin?.user_id || Boolean(updatingAdminId)} onClick={() => void addAdmin()}>
                <UserPlus />添加管理员
              </Button>
            </div>
            <p className="rounded-xl bg-[#edf9f7] px-4 py-3 text-sm text-[#35536c]">
              权限直接写入妙搭角色，由平台统一鉴权。为防止误锁定，管理员不能移除自己的权限。
            </p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {admins.map((admin) => (
                <div key={admin.userId} className="flex items-center gap-3 rounded-xl border bg-white p-3">
                  <Avatar className="size-10">
                    <AvatarImage src={(admin.userId === currentUser.user_id ? currentUser.avatar : admin.avatar) ?? undefined} alt={admin.userId === currentUser.user_id ? currentUser.name ?? admin.name : admin.name} />
                    <AvatarFallback>{(admin.userId === currentUser.user_id ? currentUser.name ?? admin.name : admin.name).slice(0, 1)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{admin.userId === currentUser.user_id ? currentUser.name ?? admin.name : admin.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{admin.userId === currentUser.user_id ? '当前管理员' : admin.email ?? '妙搭员工账号'}</p>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button type="button" size="icon" variant="ghost" aria-label={`移除管理员 ${admin.name}`} disabled={Boolean(updatingAdminId) || admin.userId === currentUser.user_id}>
                        <UserMinus className="size-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>移除 {admin.name} 的管理员权限？</AlertDialogTitle>
                        <AlertDialogDescription>移除后该员工将不能再进入运营台，已产生的订单和库存流水不受影响。</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>取消</AlertDialogCancel>
                        <AlertDialogAction onClick={() => void removeAdmin(admin.userId)}>确认移除</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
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
