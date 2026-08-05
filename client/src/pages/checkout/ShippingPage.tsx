import { type FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock3, History, MapPin, PackageCheck, Phone, UserRound } from 'lucide-react';
import { useCurrentUserProfile } from '@lark-apaas/client-toolkit/hooks/useCurrentUserProfile';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import type { OrderView, ShippingAddressView, ShippingInfoRequest } from '@shared/api.interface';
import { purchase } from '@client/src/api';
import { Button } from '@client/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@client/src/components/ui/card';
import { Checkbox } from '@client/src/components/ui/checkbox';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Skeleton } from '@client/src/components/ui/skeleton';
import PaymentQrCard from '@client/src/components/PaymentQrCard';

const initialShippingInfo: ShippingInfoRequest = {
  recipientName: '',
  mobile: '',
  province: '广东省',
  city: '',
  district: '',
  addressDetail: '',
};

const ShippingPage = () => {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const userInfo = useCurrentUserProfile();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [form, setForm] = useState<ShippingInfoRequest>(initialShippingInfo);
  const [addresses, setAddresses] = useState<ShippingAddressView[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadOrder = async (): Promise<void> => {
      try {
        setLoading(true);
        const [result, addressResult] = await Promise.all([
          purchase.getMyOrder(id),
          purchase.listMyShippingAddresses(),
        ]);
        setOrder(result);
        setAddresses(addressResult.addresses);
        setForm(result.shippingInfo ?? {
          ...initialShippingInfo,
          recipientName: userInfo?.name || result.buyerName,
        });
      } catch (error: unknown) {
        toast.error(error instanceof Error ? error.message : '订单加载失败');
      } finally {
        setLoading(false);
      }
    };
    if (id) void loadOrder();
  }, [id, userInfo?.name]);

  const updateField = (field: keyof ShippingInfoRequest, value: string): void => {
    setForm((current: ShippingInfoRequest) => ({ ...current, [field]: value }));
  };

  const applySavedAddress = (address: ShippingAddressView): void => {
    setForm({
      recipientName: address.recipientName,
      mobile: address.mobile,
      province: address.province,
      city: address.city,
      district: address.district,
      addressDetail: address.addressDetail,
    });
  };

  const isSelectedAddress = (address: ShippingAddressView): boolean => (
    address.recipientName === form.recipientName
    && address.mobile === form.mobile
    && address.province === form.province
    && address.city === form.city
    && address.district === form.district
    && address.addressDetail === form.addressDetail
  );

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!/^1[3-9]\d{9}$/u.test(form.mobile.trim())) {
      toast.error('请填写有效的中国大陆手机号码');
      return;
    }
    try {
      setSaving(true);
      await purchase.updateShippingInfo(id, form);
      toast.success('收货信息已登记，订单可以进入确认与配货流程');
      navigate('/orders', { replace: true });
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '收货信息保存失败');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Skeleton className="mx-auto h-[620px] max-w-4xl rounded-[1.75rem]" />;
  }

  if (!order) {
    return (
      <Card className="mx-auto max-w-xl rounded-2xl">
        <CardContent className="py-12 text-center">
          <p className="text-lg font-semibold">未找到该订单</p>
          <Button asChild className="mt-5"><Link to="/orders">返回我的订单</Link></Button>
        </CardContent>
      </Card>
    );
  }

  const remainingSeconds: number = Math.max(
    0,
    Math.ceil((new Date(order.shippingInfoExpiresAt).getTime() - now) / 1000),
  );
  const isAwaitingShipping: boolean = order.status === 'SUBMITTED' && !order.shippingInfo;
  const canEdit: boolean = (order.status === 'SUBMITTED' || order.status === 'CONFIRMED')
    && (!isAwaitingShipping || remainingSeconds > 0);
  const countdown: string = `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button asChild type="button" variant="ghost"><Link to="/orders"><ArrowLeft />返回我的订单</Link></Button>
        <span className="text-sm text-muted-foreground">订单 {order.orderNo}</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="brand-page-card overflow-hidden rounded-[1.75rem]">
          <CardHeader className="border-b border-[#08a7b4]/15 bg-gradient-to-r from-[#edf9f7] via-white to-[#f5fafb] p-6 sm:p-8">
            <p className="brand-eyebrow text-[11px] font-semibold text-[#0797a3]">SHIPPING INFORMATION</p>
            <CardTitle className="brand-display mt-2 text-3xl text-primary">登记收货信息</CardTitle>
            <p className="text-sm leading-6 text-muted-foreground">信息仅用于本次员工内购配送，并会记录在订单和供货清单中。</p>
            {isAwaitingShipping && (
              <div className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${remainingSeconds > 0 ? 'bg-[#fff4dd] text-[#9a5b12]' : 'bg-red-50 text-red-700'}`}>
                <Clock3 className="size-4" />
                {remainingSeconds > 0
                  ? <>请在 <span className="font-mono text-base">{countdown}</span> 内完成，超时订单自动取消并恢复库存</>
                  : '填写时间已结束，订单正在自动取消，请返回重新选购'}
              </div>
            )}
          </CardHeader>
          <CardContent className="p-6 sm:p-8">
            {addresses.length > 0 && (
              <div className="mb-6 space-y-3 rounded-2xl border border-[#08a7b4]/20 bg-[#edf9f7]/55 p-4">
                <div>
                  <p className="flex items-center gap-2 font-semibold text-primary"><History className="size-4 text-[#0797a3]" />使用上次收货地址</p>
                  <p className="mt-1 text-xs text-muted-foreground">地址仅属于当前登录员工；相同地址不会重复建档。</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {addresses.map((address) => (
                    <label key={address.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border bg-white p-3 text-sm transition ${isSelectedAddress(address) ? 'border-[#08a7b4] ring-2 ring-[#08a7b4]/15' : 'hover:border-[#08a7b4]/50'}`}>
                      <Checkbox checked={isSelectedAddress(address)} onCheckedChange={(checked) => { if (checked) applySavedAddress(address); }} disabled={!canEdit} />
                      <span className="min-w-0">
                        <span className="block font-medium">{address.recipientName} · {address.mobile}</span>
                        <span className="mt-1 block leading-5 text-muted-foreground">{address.province}{address.city}{address.district}{address.addressDetail}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">已使用 {address.useCount} 次</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <form className="space-y-5" onSubmit={(event) => void submit(event)}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="recipientName"><UserRound className="size-4" />收货人</Label>
                  <Input id="recipientName" value={form.recipientName} maxLength={30} required disabled={!canEdit} onChange={(event) => updateField('recipientName', event.target.value)} placeholder="请输入真实姓名" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mobile"><Phone className="size-4" />手机号码</Label>
                  <Input id="mobile" value={form.mobile} inputMode="tel" maxLength={11} required disabled={!canEdit} onChange={(event) => updateField('mobile', event.target.value)} placeholder="11 位中国大陆手机号" />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="province">省份</Label>
                  <Input id="province" value={form.province} readOnly aria-readonly="true" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">城市</Label>
                  <Input id="city" value={form.city} maxLength={30} required disabled={!canEdit} onChange={(event) => updateField('city', event.target.value)} placeholder="例如：广州市" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="district">区县</Label>
                  <Input id="district" value={form.district} maxLength={30} required disabled={!canEdit} onChange={(event) => updateField('district', event.target.value)} placeholder="例如：天河区" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="addressDetail"><MapPin className="size-4" />详细地址</Label>
                <Input id="addressDetail" value={form.addressDetail} minLength={5} maxLength={200} required disabled={!canEdit} onChange={(event) => updateField('addressDetail', event.target.value)} placeholder="街道、门牌号、楼栋、房号" />
              </div>

              <div className="rounded-xl border border-[#08a7b4]/20 bg-[#edf9f7] p-4 text-sm leading-6 text-[#35536c]">
                <CheckCircle2 className="mr-2 inline size-4 text-[#0797a3]" />
                保存后管理员才能确认订单；开始配货后地址将锁定，如需修改请联系管理员。
              </div>

              {canEdit && (
                <Button className="w-full rounded-full bg-[#08a7b4] text-white hover:bg-[#078e98]" size="lg" type="submit" disabled={saving}>
                  <PackageCheck />{saving ? '正在保存…' : '保存收货信息并完成登记'}
                </Button>
              )}
            </form>
          </CardContent>
        </Card>

        <Card className="brand-page-card h-fit rounded-2xl lg:sticky lg:top-32">
          <CardHeader><CardTitle className="text-lg">订单摘要</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <PaymentQrCard amountCents={order.payableAmountCents} />
            {order.items.map((item) => (
              <div key={item.id} className="border-b pb-3 text-sm last:border-0">
                <p className="line-clamp-2 font-medium">{item.productName}</p>
                <p className="mt-1 text-xs text-muted-foreground">{item.specification} × {item.quantity}</p>
              </div>
            ))}
            <div className="flex justify-between border-t pt-4 font-semibold">
              <span>共 {order.totalItemQty} 件</span>
              <span>¥{(order.payableAmountCents / 100).toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ShippingPage;
