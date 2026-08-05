import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  FlaskConical,
  Leaf,
  LockKeyhole,
  Minus,
  Package,
  PackageCheck,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import type {
  CatalogResponse,
  AddOrderAttachmentRequest,
  ProductSummary,
  PurchaseSettingsView,
  SubmitOrderRequest,
} from '@shared/api.interface';
import { purchase } from '@client/src/api';
import { uploadFile } from '@client/src/components/business-ui/api/files/service';
import heroImage from '@client/src/assets/brand/hero-botanical-science.webp';
import { Alert, AlertDescription, AlertTitle } from '@client/src/components/ui/alert';
import { Badge } from '@client/src/components/ui/badge';
import { Button } from '@client/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@client/src/components/ui/card';
import { Checkbox } from '@client/src/components/ui/checkbox';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@client/src/components/ui/empty';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';
import { Image } from '@client/src/components/ui/image';
import PaymentQrCard from '@client/src/components/PaymentQrCard';

const money = (cents: number): string => `¥${(cents / 100).toFixed(2)}`;

const StorefrontPage = () => {
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [keyword, setKeyword] = useState<string>('');
  const [category, setCategory] = useState<string>('全部');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [paymentFile, setPaymentFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [cartExpanded, setCartExpanded] = useState<boolean>(true);
  const submitKeyRef = useRef<string | null>(null);
  const uploadedPaymentRef = useRef<AddOrderAttachmentRequest | null>(null);

  useEffect(() => {
    const loadCatalog = async (): Promise<void> => {
      try {
        setLoading(true);
        setError('');
        const response: CatalogResponse = await purchase.getCatalog();
        setCatalog(response);
      } catch (loadError: unknown) {
        setError(loadError instanceof Error ? loadError.message : '商品加载失败');
      } finally {
        setLoading(false);
      }
    };
    void loadCatalog();
  }, []);

  const categories: string[] = ['全部', '小样', '正装'];

  const visibleProducts: ProductSummary[] = useMemo(() => {
    const normalizedKeyword: string = keyword.trim().toLowerCase();
    return (catalog?.products ?? []).filter((product: ProductSummary) => {
      const matchesCategory: boolean = category === '全部' || product.category === category;
      const text: string = [product.name, product.skuCode, product.specification]
        .join(' ')
        .toLowerCase();
      const matchesAvailability = !onlyAvailable || product.availableQty > 0;
      return matchesCategory && matchesAvailability && (!normalizedKeyword || text.includes(normalizedKeyword));
    });
  }, [catalog, category, keyword, onlyAvailable]);

  const cartProducts: ProductSummary[] = useMemo(() => (catalog?.products ?? []).filter(
    (product: ProductSummary) => (cart[product.id] ?? 0) > 0,
  ), [catalog, cart]);

  const settings: PurchaseSettingsView | null = catalog?.settings ?? null;
  const regularQty: number = cartProducts.reduce(
    (total: number, product: ProductSummary) => total + (product.isSample ? 0 : cart[product.id] ?? 0),
    0,
  );
  const sampleQty: number = cartProducts.reduce(
    (total: number, product: ProductSummary) => total + (product.isSample ? cart[product.id] ?? 0 : 0),
    0,
  );
  const goodsAmount: number = cartProducts.reduce(
    (total: number, product: ProductSummary) => total + product.priceCents * (cart[product.id] ?? 0),
    0,
  );
  const shippingFee: number = settings && regularQty >= settings.minimumRegularQty
    ? settings.baseShippingFeeCents
      + Math.max(regularQty - settings.minimumRegularQty, 0) * settings.extraRegularFeeCents
      + sampleQty * settings.sampleFeeCents
    : 0;
  const meetsMinimum: boolean = Boolean(settings && regularQty >= settings.minimumRegularQty);

  const updateQuantity = (product: ProductSummary, delta: number): void => {
    setCart((current: Record<string, number>) => {
      const nextQuantity: number = Math.max(
        0,
        Math.min(product.availableQty, (current[product.id] ?? 0) + delta),
      );
      const next: Record<string, number> = { ...current };
      if (nextQuantity === 0) delete next[product.id];
      else next[product.id] = nextQuantity;
      return next;
    });
    submitKeyRef.current = null;
  };

  const handleSubmit = async (): Promise<void> => {
    if (!meetsMinimum || submitting) return;
    if (!paymentFile) {
      toast.error('请先上传付款截图，付款附件为必填项');
      return;
    }
    const idempotencyKey: string = submitKeyRef.current ?? crypto.randomUUID();
    submitKeyRef.current = idempotencyKey;
    try {
      setSubmitting(true);
      if (!uploadedPaymentRef.current) {
        const uploaded = await uploadFile(paymentFile);
        uploadedPaymentRef.current = {
          bucketId: uploaded.bucketId,
          filePath: uploaded.filePath,
          fileName: paymentFile.name,
          mimeType: paymentFile.type,
          fileSize: paymentFile.size,
        };
      }
      const request: SubmitOrderRequest = {
        idempotencyKey,
        items: cartProducts.map((product: ProductSummary) => ({
          productId: product.id,
          quantity: cart[product.id] ?? 0,
        })),
        paymentAttachment: uploadedPaymentRef.current,
      };
      const result = await purchase.submitOrder(request);
      toast.success(`订单 ${result.order.orderNo} 已提交，库存已锁定`);
      setCart({});
      setPaymentFile(null);
      uploadedPaymentRef.current = null;
      submitKeyRef.current = null;
      navigate(`/orders/${result.order.id}/shipping`);
    } catch (submitError: unknown) {
      toast.error(submitError instanceof Error ? submitError.message : '提交失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_: unknown, index: number) => (
            <Skeleton key={index} className="h-64 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !catalog || !settings) {
    return (
      <Alert variant="destructive">
        <AlertTitle>商品加载失败</AlertTitle>
        <AlertDescription>{error || '未读取到内购配置'}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-7 lg:space-y-9">
      <section className="brand-hero p-6 sm:p-8 lg:p-12">
        <Image className="brand-hero-media" src={heroImage} alt="" aria-hidden="true" />
        <div className="brand-hero-overlay" aria-hidden="true" />
        <div className="relative z-10 flex min-h-[274px] max-w-[650px] flex-col justify-center">
          <div className="brand-eyebrow mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#08a7b4]/20 bg-white/80 px-4 py-2 text-[11px] font-semibold text-[#087f8b] shadow-sm backdrop-blur">
            <Sparkles className="size-3.5" /> EMPLOYEE PRIVATE SALE
          </div>
          <p className="mb-2 text-sm font-medium tracking-[0.18em] text-[#078c96]">科学护肤 · 天然植萃 · 员工臻享</p>
          <h1 className="brand-display text-4xl font-semibold leading-tight tracking-tight text-primary sm:text-5xl lg:text-[3.7rem]">
            爱碧生员工臻选
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-[#35536c] sm:text-lg">
            把专业院线护理带回日常。登录身份自动识别，挑选心仪好物，系统在提交瞬间完成整单验库与库存锁定。
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <UniversalLink to="#brand-products" className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-white shadow-lg shadow-[#103f70]/15 transition hover:-translate-y-0.5 hover:bg-[#092f57]">
              开始选购
            </UniversalLink>
            <span className="inline-flex h-11 items-center gap-2 rounded-full border border-white/70 bg-white/72 px-5 text-sm font-medium text-primary shadow-sm backdrop-blur">
              <LockKeyhole className="size-4 text-[#08a7b4]" />员工身份专享
            </span>
          </div>
        </div>
        <div className="relative z-10 mt-7 grid gap-3 sm:grid-cols-3 lg:max-w-[780px]">
          <div className="brand-promise flex items-center gap-3 rounded-2xl p-3.5 text-sm text-primary">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e1f6f3] text-[#0797a3]"><ShieldCheck className="size-5" /></span>
            <span><strong className="block font-semibold">整单原子验库</strong><span className="text-xs text-muted-foreground">并发下单不超卖</span></span>
          </div>
          <div className="brand-promise flex items-center gap-3 rounded-2xl p-3.5 text-sm text-primary">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e1f6f3] text-[#0797a3]"><PackageCheck className="size-5" /></span>
            <span><strong className="block font-semibold">FEFO 批次优先</strong><span className="text-xs text-muted-foreground">临近效期先出库</span></span>
          </div>
          <div className="brand-promise flex items-center gap-3 rounded-2xl p-3.5 text-sm text-primary">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e1f6f3] text-[#0797a3]"><Truck className="size-5" /></span>
            <span><strong className="block font-semibold">省内安心配送</strong><span className="text-xs text-muted-foreground">配送范围：{settings.shippingRegion}</span></span>
          </div>
        </div>
      </section>

      <Alert className="brand-rule-strip rounded-2xl px-5 py-4">
        <Truck className="size-4 text-[#0797a3]" />
        <AlertTitle className="text-primary">员工内购配送规则</AlertTitle>
        <AlertDescription>
          每单至少 {settings.minimumRegularQty} 件正装；基础邮费 {money(settings.baseShippingFeeCents)}，
          超出部分每件正装邮费 {money(settings.extraRegularFeeCents)}，小样每件邮费 {money(settings.sampleFeeCents)}。
        </AlertDescription>
      </Alert>

      <div id="brand-products" className="flex flex-wrap items-end justify-between gap-4 scroll-mt-32">
        <div className="brand-section-title">
          <p className="brand-eyebrow text-[11px] font-semibold text-[#0797a3]">INNER BEAUTY PICKS</p>
          <h2 className="brand-display mt-1 text-3xl font-semibold text-primary sm:text-4xl">员工内购精选</h2>
          <p className="mt-2 text-sm text-muted-foreground">共 {catalog.products.length} 款商品，库存与批次信息实时更新</p>
        </div>
        <div className="hidden items-center gap-5 text-xs text-muted-foreground md:flex">
          <span className="inline-flex items-center gap-1.5"><Leaf className="size-4 text-[#08a7b4]" />天然护理理念</span>
          <span className="inline-flex items-center gap-1.5"><FlaskConical className="size-4 text-[#08a7b4]" />科学配方精神</span>
        </div>
      </div>

      <div className={cartExpanded
        ? 'grid gap-7 lg:grid-cols-[minmax(0,1fr)_360px]'
        : 'grid gap-7 lg:grid-cols-[minmax(0,1fr)_88px]'}>
        <section className="space-y-5">
          <div className="sticky top-[104px] z-30 flex flex-wrap items-center gap-3 rounded-2xl border border-[#08a7b4]/20 bg-white/95 p-3 shadow-md shadow-primary/5 backdrop-blur-xl">
            <div className="relative min-w-64 flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="搜索商品名称、编码或规格"
                className="h-11 rounded-xl border-0 bg-muted/55 pl-9 shadow-none focus-visible:ring-[#08a7b4]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((item: string) => (
                <Button
                  key={item}
                  type="button"
                  size="sm"
                  className="rounded-full px-4"
                  variant={category === item ? 'default' : 'outline'}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </Button>
              ))}
              <span className="mx-1 hidden h-8 w-px bg-border sm:block" aria-hidden="true" />
              <label className="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium text-primary">
                <Checkbox checked={onlyAvailable} onCheckedChange={(checked) => setOnlyAvailable(checked === true)} />
                仅看可售库存
              </label>
            </div>
          </div>

          {visibleProducts.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon"><Search /></EmptyMedia>
                <EmptyTitle>没有找到商品</EmptyTitle>
                <EmptyDescription>试试其他关键词或分类。</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3" data-ai-section-type="card-list">
              {visibleProducts.map((product: ProductSummary) => {
                const quantity: number = cart[product.id] ?? 0;
                const soldOut: boolean = product.availableQty <= 0;
                return (
                  <Card key={product.id} className="brand-product-card flex min-h-[360px] flex-col overflow-hidden rounded-2xl">
                    <div className="brand-product-visual flex items-start justify-between gap-3 p-5">
                      <div className="relative z-10">
                        <span className="brand-eyebrow text-[10px] font-semibold text-[#078c96]">
                          {product.isSample ? 'DISCOVERY SIZE' : 'FULL SIZE'}
                        </span>
                        <span className="mt-3 flex size-12 items-center justify-center rounded-2xl border border-white/80 bg-white/72 text-primary shadow-sm backdrop-blur">
                          <Package className="size-5" />
                        </span>
                      </div>
                      <Badge className="relative z-10 border-white/70 bg-white/78 text-primary shadow-sm" variant="outline">{product.category}</Badge>
                    </div>
                    <CardHeader className="gap-2.5 pb-3">
                      <CardTitle className="line-clamp-2 min-h-12 text-[15px] leading-6 text-primary">{product.name}</CardTitle>
                      <p className="text-xs tracking-wide text-muted-foreground">{product.skuCode} · {product.specification || '规格详见包装'}</p>
                    </CardHeader>
                    <CardContent className="mt-auto space-y-4">
                      <div className="flex items-end justify-between gap-3">
                        <span className="brand-display text-3xl font-semibold text-primary">{money(product.priceCents)}</span>
                        <span className={soldOut ? 'text-xs font-medium text-destructive' : 'rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-[#087f8b]'}>
                          {soldOut ? '已售罄' : `可购 ${product.availableQty}`}
                        </span>
                      </div>
                      {product.nearestExpiryDate && (
                        <p className="flex items-center gap-1.5 rounded-lg bg-muted/55 px-2.5 py-2 text-xs text-muted-foreground">
                          <CalendarClock className="size-3.5" />最近效期 {product.nearestExpiryDate}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-4">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          className="rounded-full"
                          disabled={quantity === 0}
                          onClick={() => updateQuantity(product, -1)}
                          aria-label={`减少 ${product.name}`}
                        >
                          <Minus />
                        </Button>
                        <span className="min-w-10 text-center text-lg font-semibold text-primary">{quantity}</span>
                        <Button
                          type="button"
                          size="icon"
                          className="rounded-full bg-[#08a7b4] text-white hover:bg-[#078e98]"
                          disabled={soldOut || quantity >= product.availableQty}
                          onClick={() => updateQuantity(product, 1)}
                          aria-label={`增加 ${product.name}`}
                        >
                          <Plus />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <aside className="lg:sticky lg:top-[104px] lg:h-[calc(100vh-120px)] lg:self-start">
          {cartExpanded ? (
            <Card className="brand-cart-card flex max-h-[calc(100vh-120px)] flex-col overflow-hidden rounded-2xl">
              <CardHeader className="shrink-0 bg-primary text-primary-foreground">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="brand-eyebrow text-[10px] text-white/60">YOUR SELECTION</p>
                    <CardTitle className="mt-1.5 flex items-center gap-2 text-xl"><ShoppingCart className="text-[#5ee3df]" />内购清单</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className="border-white/15 bg-white/10 text-white" variant="outline">{regularQty + sampleQty} 件</Badge>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="rounded-full text-white hover:bg-white/15 hover:text-white"
                      onClick={() => setCartExpanded(false)}
                      aria-label="收起内购清单"
                      aria-expanded="true"
                    >
                      <PanelRightClose />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex min-h-0 flex-1 flex-col p-0">
                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                  {cartProducts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#08a7b4]/30 bg-secondary/45 p-6 text-center">
                      <ShoppingCart className="mx-auto size-7 text-[#08a7b4]" />
                      <p className="mt-3 text-sm font-medium text-primary">内购清单还是空的</p>
                      <p className="mt-1 text-xs text-muted-foreground">选择商品与数量后，在这里提交订单</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {cartProducts.map((product: ProductSummary) => (
                        <div key={product.id} className="flex items-start justify-between gap-3 border-b border-border/70 pb-3 text-sm">
                          <div className="min-w-0">
                            <p className="line-clamp-2 font-medium">{product.name}</p>
                            <p className="text-xs text-muted-foreground">{product.specification} × {cart[product.id]}</p>
                          </div>
                          <span className="shrink-0 font-medium">{money(product.priceCents * (cart[product.id] ?? 0))}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="shrink-0 space-y-4 border-t border-border/70 bg-white/95 p-5 shadow-[0_-12px_30px_rgba(10_55_87_0.06)] backdrop-blur">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between gap-3"><span className="text-muted-foreground">商品金额</span><span>{money(goodsAmount)}</span></div>
                    <div className="flex justify-between gap-3"><span className="text-muted-foreground">预估邮费</span><span>{money(shippingFee)}</span></div>
                    <div className="flex items-end justify-between gap-3 pt-1 text-base font-semibold"><span>应付合计</span><span className="brand-display text-2xl text-primary">{money(goodsAmount + shippingFee)}</span></div>
                  </div>

                  {!meetsMinimum && cartProducts.length > 0 && (
                    <p className="text-sm text-warning">还需 {Math.max(settings.minimumRegularQty - regularQty, 0)} 件正装才可提交</p>
                  )}

                  <div className="rounded-xl border border-[#08a7b4]/20 bg-[#edf9f7]/60 p-3">
                    <PaymentQrCard amountCents={goodsAmount + shippingFee} compact />
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-primary"><span className="text-destructive">*</span> 付款截图</p>
                      {paymentFile && <Button type="button" size="icon" variant="ghost" className="size-7" aria-label="移除付款截图" onClick={() => { setPaymentFile(null); uploadedPaymentRef.current = null; submitKeyRef.current = null; }}><X className="size-4" /></Button>}
                    </div>
                    {paymentFile ? (
                      <p className="mt-1 truncate text-xs text-muted-foreground">{paymentFile.name} · {(paymentFile.size / 1024 / 1024).toFixed(2)}MB</p>
                    ) : (
                      <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#08a7b4]/40 bg-white px-3 py-3 text-sm text-[#087f8b] hover:bg-[#f7fffe]">
                        <Upload className="size-4" />上传付款截图（必填）
                        <input className="hidden" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = '';
                          if (!file) return;
                          if (!/^(image\/(png|jpeg|webp)|application\/pdf)$/iu.test(file.type)) { toast.error('仅支持 PNG、JPG、WebP 或 PDF'); return; }
                          if (file.size > 10 * 1024 * 1024) { toast.error('付款附件不能超过 10MB'); return; }
                          setPaymentFile(file);
                          uploadedPaymentRef.current = null;
                          submitKeyRef.current = null;
                        }} />
                      </label>
                    )}
                  </div>

                  <Button
                    type="button"
                    size="lg"
                    className="w-full rounded-full bg-[#08a7b4] text-white shadow-lg shadow-[#08a7b4]/20 hover:bg-[#078e98]"
                    disabled={!meetsMinimum || !paymentFile || submitting}
                    onClick={() => void handleSubmit()}
                    data-ai-section-type="button"
                  >
                    {submitting ? '正在上传凭证并原子验库…' : <><Check />提交订单并填写收货信息</>}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="brand-cart-card flex items-center rounded-2xl px-2 py-4 lg:h-full lg:flex-col">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="rounded-full text-primary"
                onClick={() => setCartExpanded(true)}
                aria-label="展开内购清单"
                aria-expanded="false"
              >
                <PanelRightOpen />
              </Button>
              <div className="relative mt-2 flex size-12 items-center justify-center rounded-2xl bg-primary text-white">
                <ShoppingCart />
                <span className="absolute -right-2 -top-2 flex min-w-6 items-center justify-center rounded-full bg-[#08a7b4] px-1.5 text-xs font-semibold text-white">
                  {regularQty + sampleQty}
                </span>
              </div>
              <p className="mt-3 hidden text-center text-xs font-medium text-primary lg:block">内购<br />清单</p>
              <div className="ml-auto lg:mb-1 lg:ml-0 lg:mt-auto">
                <Button
                  type="button"
                  size="icon"
                  className="rounded-full bg-[#08a7b4] text-white hover:bg-[#078e98]"
                  disabled={!meetsMinimum || !paymentFile || submitting}
                  onClick={() => void handleSubmit()}
                  aria-label="提交订单并填写收货信息"
                >
                  <Check />
                </Button>
              </div>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
};

export default StorefrontPage;
