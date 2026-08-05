import { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { FileText, MapPin, PackageOpen, Paperclip, Pencil, Phone, RefreshCw, RotateCcw, Trash2, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';

import type { OrderStatus, OrderView } from '@shared/api.interface';
import { purchase } from '@client/src/api';
import { uploadFile } from '@client/src/components/business-ui/api/files/service';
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
  const [uploadingId, setUploadingId] = useState<string>('');
  const [removingAttachmentId, setRemovingAttachmentId] = useState<string>('');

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

  const addAttachment = async (orderId: string, file: File | undefined): Promise<void> => {
    if (!file) return;
    if (!/^(image\/(png|jpeg|webp)|application\/pdf)$/iu.test(file.type)) {
      toast.error('付款附件仅支持 PNG、JPG、WebP 或 PDF');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('单个付款附件不能超过 10MB');
      return;
    }
    try {
      setUploadingId(orderId);
      const uploaded = await uploadFile(file);
      const response = await purchase.addOrderAttachment(orderId, {
        bucketId: uploaded.bucketId,
        filePath: uploaded.filePath,
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
      });
      setOrders((current) => current.map((order) => order.id === orderId ? response.order : order));
      toast.success('付款附件已上传');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '附件上传失败');
    } finally {
      setUploadingId('');
    }
  };

  const removeAttachment = async (orderId: string, attachmentId: string): Promise<void> => {
    try {
      setRemovingAttachmentId(attachmentId);
      const response = await purchase.removeOrderAttachment(orderId, attachmentId);
      setOrders((current) => current.map((order) => order.id === orderId ? response.order : order));
      toast.success('附件已删除');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '附件删除失败');
    } finally {
      setRemovingAttachmentId('');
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
                  <div className="space-y-3 rounded-xl border p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-2 font-medium"><Paperclip className="size-4 text-[#0797a3]" />付款附件</p>
                        <p className="mt-1 text-xs text-muted-foreground">支持付款截图或 PDF，单个不超过 10MB，最多 5 个；导出供货 Excel 时会附在本订单行。</p>
                      </div>
                      {order.status !== 'CANCELLED' && (
                        <label>
                          <input
                            className="hidden"
                            type="file"
                            accept="image/png,image/jpeg,image/webp,application/pdf"
                            disabled={uploadingId === order.id || order.attachments.length >= 5}
                            onChange={(event) => {
                              void addAttachment(order.id, event.target.files?.[0]);
                              event.target.value = '';
                            }}
                          />
                          <Button asChild type="button" size="sm" variant="outline" disabled={uploadingId === order.id || order.attachments.length >= 5}>
                            <span><Upload />{uploadingId === order.id ? '上传中…' : '上传付款凭证'}</span>
                          </Button>
                        </label>
                      )}
                    </div>
                    {order.attachments.length > 0 ? (
                      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                        {order.attachments.map((attachment) => (
                          <div key={attachment.id} className="flex min-w-0 items-center gap-3 rounded-lg bg-muted/40 p-2.5">
                            {attachment.mimeType.startsWith('image/') ? (
                              <img className="size-11 shrink-0 rounded-md object-cover" src={attachment.url} alt={attachment.fileName} />
                            ) : (
                              <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-white"><FileText className="size-5 text-[#0797a3]" /></span>
                            )}
                            <a className="min-w-0 flex-1 truncate text-sm font-medium hover:underline" href={attachment.url} target="_blank" rel="noreferrer">{attachment.fileName}</a>
                            <Button type="button" size="icon" variant="ghost" aria-label={`删除附件${attachment.fileName}`} disabled={removingAttachmentId === attachment.id} onClick={() => void removeAttachment(order.id, attachment.id)}><Trash2 className="size-4" /></Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">尚未上传付款附件。</p>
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
