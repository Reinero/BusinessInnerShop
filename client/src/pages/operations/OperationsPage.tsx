import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import {
  Boxes,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  Eye,
  ExternalLink,
  FileText,
  FileSpreadsheet,
  ShieldCheck,
  ListChecks,
  UserPlus,
  UserMinus,
  MapPin,
  PackageCheck,
  Phone,
  Power,
  RefreshCw,
  RotateCcw,
  Paperclip,
  Truck,
  Trash2,
  Warehouse,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUserProfile } from '@lark-apaas/client-toolkit/hooks/useCurrentUserProfile';

import {
  ORDER_STATUS_LABELS,
  type BatchConfirmFailure,
  type BatchConfirmOrdersResponse,
  type InventoryBatchOverviewItem,
  type InventoryOverviewResponse,
  type BaseExportView,
  type OperationsAdminView,
  type OperationsOrderExportFormat,
  type PurchaseActivityView,
  type OrderAttachmentView,
  type OrderAction,
  type OrderStatus,
  type OrderView,
} from '@shared/api.interface';
import { purchase } from '@client/src/api';
import { listUsersByIds } from '@client/src/components/business-ui/api/users/service';
import { UserSelect } from '@client/src/components/business-ui/user-select';
import type { User } from '@client/src/components/business-ui/types/user';
import { getI18nText } from '@client/src/components/business-ui/utils/user';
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
import { Checkbox } from '@client/src/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { Switch } from '@client/src/components/ui/switch';
import ProductManagementPanel from './ProductManagementPanel';
import SupplyImportPanel from './SupplyImportPanel';

const money = (cents: number): string => `¥${(cents / 100).toFixed(2)}`;

const fileSizeText = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

type OrderFilter = 'ALL' | 'ACTIVE' | 'UNCONFIRMED' | 'CASHIER_CONFIRMED' | 'CONFIRMED';

const statusText = (status: OrderStatus): string => ORDER_STATUS_LABELS[status];

interface NextAction {
  action: OrderAction;
  label: string;
}

const nextAction = (status: OrderStatus): NextAction | null => {
  if (status === 'SUBMITTED') return { action: 'CONFIRM', label: '确认订单' };
  if (status === 'CASHIER_CONFIRMED') {
    return { action: 'CASHIER_CONFIRM', label: '出纳确认' };
  }
  if (status === 'CONFIRMED') return { action: 'START_FULFILLMENT', label: '开始配货' };
  if (status === 'FULFILLING') return { action: 'COMPLETE', label: '完成履约' };
  return null;
};

const ORDER_STATUS_SEQUENCE: OrderStatus[] = [
  'SUBMITTED',
  'CASHIER_CONFIRMED',
  'CONFIRMED',
  'FULFILLING',
  'COMPLETED',
];

const resolveAdminProfiles = async (
  admins: OperationsAdminView[],
): Promise<OperationsAdminView[]> => {
  const unresolved = admins.filter((admin) => admin.name === '未命名员工');
  if (unresolved.length === 0) return admins;
  try {
    const response = await listUsersByIds(unresolved.map((admin) => admin.userId));
    const userInfoMap = response?.data?.userInfoMap ?? {};
    const resolved = unresolved.flatMap((admin) => {
      const userInfo = userInfoMap[admin.userId];
      const name = getI18nText(userInfo?.name);
      if (!name) return [];
      return [{
        userId: admin.userId,
        name,
        avatar: userInfo.avatar ?? null,
        email: admin.email,
      }];
    });
    if (resolved.length === 0) return admins;
    const synced = await purchase.syncOperationsAdminProfiles({ admins: resolved });
    return synced.admins;
  } catch {
    return admins;
  }
};

const OperationsPage = () => {
  const currentUser = useCurrentUserProfile();
  const [orders, setOrders] = useState<OrderView[]>([]);
  const [inventory, setInventory] = useState<InventoryOverviewResponse | null>(null);
  const [activity, setActivity] = useState<PurchaseActivityView | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [updatingActivity, setUpdatingActivity] = useState<boolean>(false);
  const [processingOrderId, setProcessingOrderId] = useState<string>('');
  const [exporting, setExporting] = useState<boolean>(false);
  const [exportDialogOpen, setExportDialogOpen] = useState<boolean>(false);
  const [selectedExportFormat, setSelectedExportFormat] =
    useState<OperationsOrderExportFormat | null>(null);
  const [baseExports, setBaseExports] = useState<BaseExportView[]>([]);
  const [baseExportsExpanded, setBaseExportsExpanded] = useState<boolean>(false);
  const [deletingExportNo, setDeletingExportNo] = useState<string>('');
  const [admins, setAdmins] = useState<OperationsAdminView[]>([]);
  const [adminBroadScope, setAdminBroadScope] = useState<boolean>(false);
  const [selectedAdmin, setSelectedAdmin] = useState<User | null>(null);
  const [updatingAdminId, setUpdatingAdminId] = useState<string>('');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('ACTIVE');
  const [batchConfirmMode, setBatchConfirmMode] = useState<boolean>(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [adminExpanded, setAdminExpanded] = useState<boolean>(false);
  const [ordersExpanded, setOrdersExpanded] = useState<boolean>(true);
  const [lowStockExpanded, setLowStockExpanded] = useState<boolean>(false);
  const [previewAttachment, setPreviewAttachment] = useState<OrderAttachmentView | null>(null);

  const loadData = async (): Promise<void> => {
    try {
      setLoading(true);
      const [ordersResponse, inventoryResponse, identitiesResponse, activityResponse] =
        await Promise.all([
        purchase.listOperationsOrders(),
        purchase.getInventoryOverview(),
        purchase.listPurchaseIdentities(),
        purchase.getPurchaseActivity(),
      ]);
      setOrders(ordersResponse.orders);
      setInventory(inventoryResponse);
      setActivity(activityResponse);
      setAdmins(await resolveAdminProfiles(identitiesResponse.admins));
      setAdminBroadScope(identitiesResponse.adminBroadScope);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '运营数据加载失败');
    } finally {
      setLoading(false);
    }
  };

  const loadBaseExports = async (): Promise<void> => {
    try {
      const response = await purchase.listOperationsBaseExports();
      setBaseExports(response.exports);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '多维表格导出记录加载失败');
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
      const selectedName = getI18nText(selectedAdmin.name);
      const response = await purchase.addOperationsAdmin({
        userId,
        name: selectedName,
        avatar: selectedAdmin.avatar ?? null,
        email: selectedAdmin.email ?? null,
      });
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
    void loadBaseExports();
  }, []);

  const lowStockItems: InventoryBatchOverviewItem[] = useMemo(() => (
    inventory?.batches
      .filter((item: InventoryBatchOverviewItem) => item.isSellable && item.availableQty <= 10)
      .sort((left: InventoryBatchOverviewItem, right: InventoryBatchOverviewItem) =>
        left.availableQty - right.availableQty)
      .slice(0, 12) ?? []
  ), [inventory]);

  const filteredOrders = useMemo(() => orders.filter((order: OrderView) => {
    if (orderFilter === 'ACTIVE') return order.status !== 'CANCELLED';
    if (orderFilter === 'UNCONFIRMED') return order.status === 'SUBMITTED';
    if (orderFilter === 'CASHIER_CONFIRMED') return order.status === 'CASHIER_CONFIRMED';
    if (orderFilter === 'CONFIRMED') {
      return ['CONFIRMED', 'FULFILLING', 'COMPLETED'].includes(order.status);
    }
    return true;
  }), [orderFilter, orders]);

  const orderFilterOptions: Array<{ label: string; value: OrderFilter; count: number }> = [
    { label: '全部', value: 'ALL', count: orders.length },
    { label: '只看未取消', value: 'ACTIVE', count: orders.filter((order) => order.status !== 'CANCELLED').length },
    { label: '未确认', value: 'UNCONFIRMED', count: orders.filter((order) => order.status === 'SUBMITTED').length },
    { label: '出纳确认', value: 'CASHIER_CONFIRMED', count: orders.filter((order) => order.status === 'CASHIER_CONFIRMED').length },
    { label: '已确认', value: 'CONFIRMED', count: orders.filter((order) => ['CONFIRMED', 'FULFILLING', 'COMPLETED'].includes(order.status)).length },
  ];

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

  const exportOrders = async (format: OperationsOrderExportFormat): Promise<void> => {
    try {
      setExporting(true);
      await purchase.exportOperationsOrders(format);
      setExportDialogOpen(false);
      setSelectedExportFormat(null);
      toast.success('供货订单 Excel 已导出');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '导出失败');
    } finally {
      setExporting(false);
    }
  };

  const toggleBatchConfirmMode = (): void => {
    setBatchConfirmMode((current: boolean) => !current);
    setSelectedOrderIds(new Set());
  };

  const toggleOrderSelection = (orderId: string, selected: boolean): void => {
    if (selected && selectedOrderIds.size >= 100) {
      toast.error('每次最多批量确认 100 笔订单');
      return;
    }
    setSelectedOrderIds((current: Set<string>) => {
      const next: Set<string> = new Set(current);
      if (selected) next.add(orderId);
      else next.delete(orderId);
      return next;
    });
  };

  const confirmSelectedOrders = async (): Promise<void> => {
    const selectedOrders: OrderView[] = orders.filter((order: OrderView) => (
      selectedOrderIds.has(order.id)
      && order.status === 'SUBMITTED'
      && Boolean(order.shippingInfo)
    ));
    if (selectedOrders.length === 0) {
      toast.error('请先勾选至少一笔已登记收货信息的待确认订单');
      return;
    }

    try {
      setProcessingOrderId('batch-confirm');
      const result: BatchConfirmOrdersResponse = await purchase.batchConfirmOperationsOrders({
        orderIds: selectedOrders.map((order: OrderView) => order.id),
        idempotencyKey: crypto.randomUUID(),
      });
      if (result.confirmedOrderIds.length > 0) {
        toast.success(`已批量确认 ${result.confirmedOrderIds.length} 笔订单`);
      }
      if (result.failures.length > 0) {
        const orderNoById: Map<string, string> = new Map(
          selectedOrders.map((order: OrderView): [string, string] => (
            [order.id, order.orderNo]
          )),
        );
        const failedOrderNos: string[] = result.failures.map((failure: BatchConfirmFailure) => (
          orderNoById.get(failure.orderId) ?? failure.orderId
        ));
        toast.error(`以下订单确认失败：${failedOrderNos.join('、')}`);
      }
      setSelectedOrderIds((current: Set<string>) => new Set(
        [...current].filter((orderId: string) => !result.confirmedOrderIds.includes(orderId)),
      ));
      await loadData();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '批量确认失败');
    } finally {
      setProcessingOrderId('');
    }
  };

  const changeOrderStatus = async (
    order: OrderView,
    targetStatus: OrderStatus,
  ): Promise<void> => {
    const currentIndex: number = ORDER_STATUS_SEQUENCE.indexOf(order.status);
    const targetIndex: number = ORDER_STATUS_SEQUENCE.indexOf(targetStatus);
    if (currentIndex < 0 || targetIndex <= currentIndex) return;

    try {
      setProcessingOrderId(order.id);
      for (let index: number = currentIndex; index < targetIndex; index += 1) {
        const action: NextAction | null = nextAction(ORDER_STATUS_SEQUENCE[index]);
        if (!action) throw new Error('目标状态无法通过安全状态流到达');
        await purchase.performOperationsAction(
          order.id,
          action.action,
          crypto.randomUUID(),
        );
      }
      toast.success(`订单已更新为“${statusText(targetStatus)}”`);
      await loadData();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '订单状态更新失败');
    } finally {
      setProcessingOrderId('');
    }
  };

  const exportOrdersToBase = async (format: OperationsOrderExportFormat): Promise<void> => {
    try {
      setExporting(true);
      const result: BaseExportView = await purchase.createOperationsBaseExport(format);
      setBaseExports((current: BaseExportView[]) => [
        result,
        ...current.filter((item: BaseExportView) => item.exportNo !== result.exportNo),
      ]);
      setBaseExportsExpanded(true);
      setExportDialogOpen(false);
      setSelectedExportFormat(null);
      toast.success(`已生成多维表格导出：${result.exportNo}`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '生成多维表格失败');
    } finally {
      setExporting(false);
    }
  };

  const deleteBaseExport = async (exportNo: string): Promise<void> => {
    try {
      setDeletingExportNo(exportNo);
      const deleted: BaseExportView = await purchase.deleteOperationsBaseExport(exportNo);
      setBaseExports((current: BaseExportView[]) => current.map((item: BaseExportView) => (
        item.exportNo === exportNo ? deleted : item
      )));
      toast.success('多维表格导出副本已作废，原订单与库存未受影响');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '作废导出失败');
    } finally {
      setDeletingExportNo('');
    }
  };

  const copyBaseUrl = async (url: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('多维表格链接已复制');
    } catch {
      toast.error('复制失败，请直接打开后复制地址');
    }
  };

  const toggleActivity = async (enabled: boolean): Promise<void> => {
    try {
      setUpdatingActivity(true);
      const response: PurchaseActivityView = await purchase.updatePurchaseActivity({ enabled });
      setActivity(response);
      toast.success(enabled ? '内购活动已开启，员工可以正常访问' : '内购活动已关闭，员工入口已停用');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '活动状态更新失败');
    } finally {
      setUpdatingActivity(false);
    }
  };

  if (loading || !inventory || !activity) {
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
    { label: '可售库存', value: inventory.totalAvailableQty, icon: Boxes },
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
          <div className={`flex items-center gap-3 rounded-full border px-4 py-2 shadow-sm ${
            activity.enabled
              ? 'border-[#08a7b4]/25 bg-white text-[#075b67]'
              : 'border-destructive/20 bg-destructive/5 text-destructive'
          }`}>
            <Power className="size-4" />
            <div className="leading-tight">
              <p className="text-xs font-medium">内购活动</p>
              <p className="text-[11px] opacity-75">{activity.enabled ? '员工入口开放中' : '仅管理员可访问'}</p>
            </div>
            <span className="min-w-7 text-xs font-bold">{activity.enabled ? 'ON' : 'OFF'}</span>
            <Switch
              checked={activity.enabled}
              disabled={updatingActivity}
              aria-label="切换内购活动状态"
              onCheckedChange={(checked: boolean) => void toggleActivity(checked)}
              className="data-[state=checked]:bg-[#08a7b4]"
            />
          </div>
          <Button className="rounded-full bg-[#08a7b4] text-white hover:bg-[#078e98]" type="button" onClick={() => setExportDialogOpen(true)} disabled={exporting}>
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

      <SupplyImportPanel onChanged={loadData} />

      <ProductManagementPanel items={inventory.batches} onChanged={loadData} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="brand-display flex items-center gap-2 text-2xl font-semibold text-primary">
              <ShieldCheck className="size-6 text-[#0797a3]" />管理员管理
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{admins.length} 名管理员 · 可处理订单、恢复库存并导出供货 Excel。</p>
          </div>
          <Button type="button" variant="outline" aria-expanded={adminExpanded} onClick={() => setAdminExpanded((value) => !value)}>
            {adminExpanded ? '收起' : '展开'}<ChevronDown className={`transition-transform ${adminExpanded ? 'rotate-180' : ''}`} />
          </Button>
        </div>
        {adminExpanded && <Card className="brand-page-card rounded-2xl">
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
                    <p className="truncate text-xs text-muted-foreground">{admin.userId === currentUser.user_id ? '当前管理员' : admin.email ?? '管理员账号'}</p>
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
        </Card>}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="brand-display flex items-center gap-2 text-2xl font-semibold text-primary">
              <Database className="size-6 text-[#0797a3]" />多维表格导出记录
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              每次生成都会保留独立批次；作废只删除导出副本，不影响订单、库存和原付款附件。
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            aria-expanded={baseExportsExpanded}
            onClick={() => setBaseExportsExpanded((value: boolean) => !value)}
          >
            {baseExportsExpanded ? '收起' : '展开'}
            <ChevronDown className={`transition-transform ${baseExportsExpanded ? 'rotate-180' : ''}`} />
          </Button>
        </div>
        {baseExportsExpanded && <div className="space-y-3" data-ai-section-type="card-list">
          {baseExports.map((item: BaseExportView) => (
            <Card key={item.exportNo} className="brand-page-card rounded-2xl">
              <CardContent className="flex flex-col gap-4 pt-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-primary">{item.exportNo}</p>
                    <Badge variant={item.status === 'COMPLETED' ? 'default' : 'secondary'}>
                      {item.status === 'COMPLETED' && '已完成'}
                      {item.status === 'CREATING' && '生成中'}
                      {item.status === 'FAILED' && '失败'}
                      {item.status === 'DELETED' && '已作废'}
                    </Badge>
                    <Badge variant="outline">
                      {item.format === 'LOGISTICS' ? '供应链物流格式' : '标准供货订单'}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {item.actorName || '妙搭管理员'} · {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                    {' · '}{item.detailCount} 条明细 · {item.attachmentCount} 个付款附件
                  </p>
                  {item.message && <p className="mt-1 break-words text-xs text-muted-foreground">{item.message}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => void copyBaseUrl(item.baseUrl)}>
                    <Copy />复制链接
                  </Button>
                  <Button type="button" variant="outline" asChild>
                    <a href={item.baseUrl} target="_blank" rel="noreferrer">
                      <ExternalLink />打开 Base
                    </a>
                  </Button>
                  {item.status !== 'DELETED' && <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button type="button" variant="destructive" disabled={deletingExportNo === item.exportNo}>
                        <Trash2 />{deletingExportNo === item.exportNo ? '作废中…' : '作废副本'}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>确认作废这个多维表格导出？</AlertDialogTitle>
                        <AlertDialogDescription>
                          将删除该批次在标准/物流明细和付款凭证表中的副本，并保留批次审计记录。
                          原订单、库存及对象存储中的付款附件不会被删除。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>返回</AlertDialogCancel>
                        <AlertDialogAction onClick={() => void deleteBaseExport(item.exportNo)}>
                          确认作废
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>}
                </div>
              </CardContent>
            </Card>
          ))}
          {baseExports.length === 0 && (
            <Card className="brand-page-card rounded-2xl">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                暂无多维表格导出记录。点击右上角“导出供货 Excel”即可创建第一批快照。
              </CardContent>
            </Card>
          )}
        </div>}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="brand-display text-2xl font-semibold text-primary">订单履约</h2>
            <p className="mt-1 text-sm text-muted-foreground">当前显示 {filteredOrders.length} / {orders.length} 笔 · 订单确认 → 出纳确认 → 配货 → 完成。</p>
          </div>
          <Button type="button" variant="outline" aria-expanded={ordersExpanded} onClick={() => setOrdersExpanded((value) => !value)}>
            {ordersExpanded ? '收起' : '展开'}<ChevronDown className={`transition-transform ${ordersExpanded ? 'rotate-180' : ''}`} />
          </Button>
        </div>
        {ordersExpanded && <>
        <div className="sticky top-[104px] z-20 flex flex-wrap gap-2 rounded-2xl border border-[#08a7b4]/15 bg-white/95 p-3 shadow-sm backdrop-blur-xl">
          {orderFilterOptions.map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={orderFilter === option.value ? 'default' : 'outline'}
              aria-pressed={orderFilter === option.value}
              onClick={() => setOrderFilter(option.value)}
            >
              {option.label}<Badge variant="secondary" className="ml-1">{option.count}</Badge>
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant={batchConfirmMode ? 'default' : 'outline'}
            aria-pressed={batchConfirmMode}
            onClick={toggleBatchConfirmMode}
          >
            <ListChecks />{batchConfirmMode ? '退出批量确认' : '批量确认'}
          </Button>
          {batchConfirmMode && (
            <Badge variant="secondary" className="self-center">
              已选择 {selectedOrderIds.size} 笔
            </Badge>
          )}
        </div>
        <div className="space-y-4" data-ai-section-type="card-list">
          {filteredOrders.map((order: OrderView) => {
            const primaryAction: NextAction | null = nextAction(order.status);
            const canCancel: boolean = order.status !== 'CANCELLED';
            const isSelected: boolean = selectedOrderIds.has(order.id);
            const canBatchConfirm: boolean = order.status === 'SUBMITTED'
              && Boolean(order.shippingInfo);
            const currentStatusIndex: number = ORDER_STATUS_SEQUENCE.indexOf(order.status);
            const selectableStatuses: OrderStatus[] = currentStatusIndex >= 0
              ? ORDER_STATUS_SEQUENCE.slice(currentStatusIndex)
              : [];
            return (
              <Card
                key={order.id}
                className={`brand-page-card rounded-2xl transition-colors ${
                  isSelected ? 'border-[#078d99] bg-[#e0f4f2] shadow-md' : ''
                }`}
              >
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-4 space-y-0">
                  <div>
                    <CardTitle className="text-lg">{order.orderNo}</CardTitle>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {order.buyerName} · {dayjs(order.createdAt).format('MM-DD HH:mm')} · {order.totalItemQty} 件
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {batchConfirmMode && order.status === 'SUBMITTED' && (
                      <Checkbox
                        checked={isSelected}
                        disabled={!canBatchConfirm || processingOrderId === 'batch-confirm'}
                        aria-label={`选择订单 ${order.orderNo}`}
                        onCheckedChange={(checked: boolean | 'indeterminate') => (
                          toggleOrderSelection(order.id, checked === true)
                        )}
                      />
                    )}
                    <Badge variant={order.status === 'CANCELLED' ? 'outline' : 'secondary'}>{statusText(order.status)}</Badge>
                  </div>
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
                  <div className="space-y-2 rounded-xl border bg-muted/20 p-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-primary">
                      <Paperclip className="size-4 text-[#0797a3]" />付款附件（{order.attachments.length}）
                    </p>
                    {order.attachments.length > 0 ? (
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {order.attachments.map((attachment) => {
                          const isImage = attachment.mimeType.startsWith('image/');
                          return (
                            <div key={attachment.id} className="overflow-hidden rounded-xl border bg-white">
                              {isImage ? (
                                <button type="button" className="block w-full bg-[#edf9f7]" onClick={() => setPreviewAttachment(attachment)}>
                                  <img src={attachment.url} alt={attachment.fileName} loading="lazy" className="h-36 w-full object-contain" />
                                </button>
                              ) : (
                                <div className="flex h-24 items-center justify-center bg-[#edf9f7] text-[#0797a3]"><FileText className="size-9" /></div>
                              )}
                              <div className="flex items-center gap-2 p-2.5">
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-medium" title={attachment.fileName}>{attachment.fileName}</p>
                                  <p className="text-xs text-muted-foreground">{fileSizeText(attachment.fileSize)}</p>
                                </div>
                                {isImage ? (
                                  <Button type="button" size="icon" variant="ghost" aria-label={`预览附件 ${attachment.fileName}`} onClick={() => setPreviewAttachment(attachment)}><Eye /></Button>
                                ) : (
                                  <Button asChild size="icon" variant="ghost"><a href={attachment.url} target="_blank" rel="noreferrer" aria-label={`打开附件 ${attachment.fileName}`}><Eye /></a></Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : <p className="text-sm text-muted-foreground">该用户尚未上传附件。</p>}
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Select
                      value={order.status}
                      disabled={batchConfirmMode
                        || processingOrderId !== ''
                        || selectableStatuses.length <= 1
                        || (order.status === 'SUBMITTED' && !order.shippingInfo)}
                      onValueChange={(value: string) => {
                        const targetStatus: OrderStatus | undefined = selectableStatuses.find(
                          (status: OrderStatus) => status === value,
                        );
                        if (targetStatus) void changeOrderStatus(order, targetStatus);
                      }}
                    >
                      <SelectTrigger aria-label={`调整订单 ${order.orderNo} 的状态`}>
                        <SelectValue placeholder="订单状态" />
                      </SelectTrigger>
                      <SelectContent align="end">
                        {selectableStatuses.map((status: OrderStatus, index: number) => (
                          <SelectItem key={status} value={status} disabled={index === 0}>
                            {statusText(status)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {canCancel && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={batchConfirmMode || processingOrderId !== ''}
                          >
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
                        disabled={processingOrderId !== ''
                          || (primaryAction.action === 'CONFIRM' && !order.shippingInfo)
                          || (batchConfirmMode
                            && primaryAction.action === 'CONFIRM'
                            && selectedOrderIds.size === 0)}
                        onClick={() => {
                          if (batchConfirmMode && primaryAction.action === 'CONFIRM') {
                            void confirmSelectedOrders();
                            return;
                          }
                          void performAction(order.id, primaryAction.action);
                        }}
                      >
                        {primaryAction.action === 'COMPLETE' ? <PackageCheck /> : <Truck />}
                        {processingOrderId === order.id || processingOrderId === 'batch-confirm'
                          ? '处理中…'
                          : batchConfirmMode && primaryAction.action === 'CONFIRM'
                            ? `确认选中 ${selectedOrderIds.size} 单`
                            : primaryAction.label}
                      </Button>
                    )}
                  </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {filteredOrders.length === 0 && (
            <Card className="brand-page-card rounded-2xl"><CardContent className="py-10 text-center text-sm text-muted-foreground">当前筛选条件下没有订单。</CardContent></Card>
          )}
        </div>
        </>}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="brand-display text-2xl font-semibold text-primary">低库存提醒</h2>
            <p className="mt-1 text-sm text-muted-foreground">{lowStockItems.length} 个批次可用库存不高于 10 件。</p>
          </div>
          <Button type="button" variant="outline" aria-expanded={lowStockExpanded} onClick={() => setLowStockExpanded((value) => !value)}>
            {lowStockExpanded ? '收起' : '展开'}<ChevronDown className={`transition-transform ${lowStockExpanded ? 'rotate-180' : ''}`} />
          </Button>
        </div>
        {lowStockExpanded && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-ai-section-type="card-list">
          {lowStockItems.map((item: InventoryBatchOverviewItem) => (
            <Card key={item.batchId} className="brand-page-card rounded-2xl">
              <CardContent className="flex items-start justify-between gap-4 pt-6">
                <div className="min-w-0">
                  <p className="line-clamp-2 font-medium">{item.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{item.skuCode} · 有效期至 {item.expiryDate ?? '未设置'}</p>
                </div>
                <Badge variant={item.availableQty === 0 ? 'destructive' : 'secondary'}>{item.availableQty} 件</Badge>
              </CardContent>
            </Card>
          ))}
        </div>}
      </section>

      <Dialog
        open={exportDialogOpen}
        onOpenChange={(open: boolean) => {
          setExportDialogOpen(open);
          if (!open) setSelectedExportFormat(null);
        }}
      >
        <DialogContent className="max-w-xl rounded-3xl border-[#08a7b4]/20 p-6">
          <DialogHeader>
            <DialogTitle className="brand-display text-2xl text-primary">
              {selectedExportFormat ? '选择导出位置' : '选择供货数据样式'}
            </DialogTitle>
            <DialogDescription>
              {selectedExportFormat
                ? '本地下载保持原有 Excel；多维表格会生成可追溯快照并展示付款图片。'
                : '两种样式使用同一批订单与库存批次数据，仅列结构和供应链用途不同。'}
            </DialogDescription>
          </DialogHeader>
          {!selectedExportFormat && <div className="grid gap-3 sm:grid-cols-2">
            <button
              className="rounded-2xl border border-[#08a7b4]/20 bg-[#f4fbfa] p-5 text-left transition hover:border-[#08a7b4] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              disabled={exporting}
              onClick={() => setSelectedExportFormat('STANDARD')}
            >
              <FileSpreadsheet className="mb-4 size-7 text-[#08a7b4]" />
              <span className="block font-semibold text-primary">标准供货订单</span>
              <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                用于内部供货核对，包含付款附件、订单金额、生产批次与生产日期。
              </span>
            </button>
            <button
              className="rounded-2xl border border-[#08a7b4]/20 bg-white p-5 text-left transition hover:border-[#08a7b4] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
              disabled={exporting}
              onClick={() => setSelectedExportFormat('LOGISTICS')}
            >
              <Truck className="mb-4 size-7 text-[#08a7b4]" />
              <span className="block font-semibold text-primary">供应链物流格式</span>
              <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                用于物流直接导入的 Excel 表格（仅导出已登记收货信息的订单）。
              </span>
            </button>
          </div>}
          {selectedExportFormat && <div className="space-y-4">
            <div className="rounded-2xl bg-[#edf9f7] px-4 py-3 text-sm text-[#075b67]">
              当前样式：{selectedExportFormat === 'LOGISTICS' ? '供应链物流格式' : '标准供货订单'}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                className="rounded-2xl border border-[#08a7b4]/20 bg-white p-5 text-left transition hover:border-[#08a7b4] hover:shadow-sm disabled:opacity-60"
                type="button"
                disabled={exporting}
                onClick={() => void exportOrders(selectedExportFormat)}
              >
                <Download className="mb-4 size-7 text-[#08a7b4]" />
                <span className="block font-semibold text-primary">下载到本地</span>
                <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                  按原有逻辑下载 Excel 文件，不改变现有格式。
                </span>
              </button>
              <button
                className="rounded-2xl border border-[#08a7b4]/20 bg-[#f4fbfa] p-5 text-left transition hover:border-[#08a7b4] hover:shadow-sm disabled:opacity-60"
                type="button"
                disabled={exporting}
                onClick={() => void exportOrdersToBase(selectedExportFormat)}
              >
                <Database className="mb-4 size-7 text-[#08a7b4]" />
                <span className="block font-semibold text-primary">生成飞书多维表格</span>
                <span className="mt-2 block text-sm leading-6 text-muted-foreground">
                  写入固定数据表，并将付款截图作为可预览附件保存。
                </span>
              </button>
            </div>
            <Button
              type="button"
              variant="ghost"
              disabled={exporting}
              onClick={() => setSelectedExportFormat(null)}
            >
              返回选择样式
            </Button>
          </div>}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(previewAttachment)} onOpenChange={(open) => { if (!open) setPreviewAttachment(null); }}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-auto">
          <DialogHeader>
            <DialogTitle>{previewAttachment?.fileName ?? '附件预览'}</DialogTitle>
            <DialogDescription>{previewAttachment ? `${previewAttachment.mimeType} · ${fileSizeText(previewAttachment.fileSize)}` : ''}</DialogDescription>
          </DialogHeader>
          {previewAttachment?.mimeType.startsWith('image/') && (
            <img src={previewAttachment.url} alt={previewAttachment.fileName} className="max-h-[72vh] w-full rounded-xl bg-muted/30 object-contain" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default OperationsPage;
