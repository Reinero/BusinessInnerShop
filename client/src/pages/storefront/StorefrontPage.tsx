import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  Minus,
  PackageCheck,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';

import type {
  CatalogResponse,
  ProductSummary,
  PurchaseSettingsView,
  SubmitOrderRequest,
} from '@shared/api.interface';
import { purchase } from '@client/src/api';
import { Alert, AlertDescription, AlertTitle } from '@client/src/components/ui/alert';
import { Badge } from '@client/src/components/ui/badge';
import { Button } from '@client/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@client/src/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@client/src/components/ui/empty';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';

const money = (cents: number): string => `¥${(cents / 100).toFixed(2)}`;

const StorefrontPage = () => {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [keyword, setKeyword] = useState<string>('');
  const [category, setCategory] = useState<string>('全部');
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const submitKeyRef = useRef<string | null>(null);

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

  const categories: string[] = useMemo(() => {
    const values: string[] = catalog?.products.map((item: ProductSummary) => item.category) ?? [];
    return ['全部', ...Array.from(new Set<string>(values))];
  }, [catalog]);

  const visibleProducts: ProductSummary[] = useMemo(() => {
    const normalizedKeyword: string = keyword.trim().toLowerCase();
    return (catalog?.products ?? []).filter((product: ProductSummary) => {
      const matchesCategory: boolean = category === '全部' || product.category === category;
      const text: string = [product.name, product.skuCode, product.specification]
        .join(' ')
        .toLowerCase();
      return matchesCategory && (!normalizedKeyword || text.includes(normalizedKeyword));
    });
  }, [catalog, category, keyword]);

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
    const idempotencyKey: string = submitKeyRef.current ?? crypto.randomUUID();
    submitKeyRef.current = idempotencyKey;
    const request: SubmitOrderRequest = {
      idempotencyKey,
      items: cartProducts.map((product: ProductSummary) => ({
        productId: product.id,
        quantity: cart[product.id] ?? 0,
      })),
    };
    try {
      setSubmitting(true);
      const result = await purchase.submitOrder(request);
      toast.success(`订单 ${result.order.orderNo} 已提交，库存已锁定`);
      setCart({});
      submitKeyRef.current = null;
      const refreshed: CatalogResponse = await purchase.getCatalog();
      setCatalog(refreshed);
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
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/15 via-background to-background p-6 lg:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <Badge variant="secondary">仅限员工 · 实时库存</Badge>
            <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">低价员工内购</h1>
            <p className="leading-7 text-muted-foreground">
              登录身份自动识别。选好商品与数量后提交，系统会在数据库原子校验库存并按临期优先锁定批次。
            </p>
          </div>
          <div className="grid min-w-64 gap-2 text-sm">
            <div className="flex items-center gap-2"><ShieldCheck className="text-primary" />整单验库，不拆单超卖</div>
            <div className="flex items-center gap-2"><PackageCheck className="text-primary" />取消一次性回补库存</div>
            <div className="flex items-center gap-2"><Truck className="text-primary" />配送范围：{settings.shippingRegion}</div>
          </div>
        </div>
      </section>

      <Alert variant="warning">
        <Truck className="size-4" />
        <AlertTitle>邮费规则</AlertTitle>
        <AlertDescription>
          每单至少 {settings.minimumRegularQty} 件正装；基础邮费 {money(settings.baseShippingFeeCents)}，
          超出部分每件正装 {money(settings.extraRegularFeeCents)}，小样每件 {money(settings.sampleFeeCents)}。
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-64 flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="搜索商品名称、编码或规格"
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((item: string) => (
                <Button
                  key={item}
                  type="button"
                  size="sm"
                  variant={category === item ? 'default' : 'outline'}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </Button>
              ))}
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
                  <Card key={product.id} className="flex min-h-64 flex-col overflow-hidden">
                    <CardHeader className="gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-lg font-semibold text-primary">
                          {product.category.slice(0, 1)}
                        </div>
                        <Badge variant={product.isSample ? 'secondary' : 'outline'}>{product.category}</Badge>
                      </div>
                      <CardTitle className="line-clamp-2 text-base leading-6">{product.name}</CardTitle>
                      <p className="text-xs text-muted-foreground">{product.skuCode} · {product.specification}</p>
                    </CardHeader>
                    <CardContent className="mt-auto space-y-4">
                      <div className="flex items-end justify-between gap-3">
                        <span className="text-2xl font-semibold text-primary">{money(product.priceCents)}</span>
                        <span className={soldOut ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
                          {soldOut ? '已售罄' : `可购 ${product.availableQty}`}
                        </span>
                      </div>
                      {product.nearestExpiryDate && (
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <CalendarClock className="size-3.5" />最近效期 {product.nearestExpiryDate}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-3">
                        <Button
                          type="button"
                          size="icon"
                          variant="outline"
                          disabled={quantity === 0}
                          onClick={() => updateQuantity(product, -1)}
                          aria-label={`减少 ${product.name}`}
                        >
                          <Minus />
                        </Button>
                        <span className="min-w-10 text-center text-lg font-semibold">{quantity}</span>
                        <Button
                          type="button"
                          size="icon"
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

        <aside className="xl:sticky xl:top-28 xl:self-start">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-2 text-xl"><ShoppingCart />购物车</CardTitle>
                <Badge variant="secondary">{regularQty + sampleQty} 件</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {cartProducts.length === 0 ? (
                <p className="rounded-xl bg-muted p-5 text-center text-sm text-muted-foreground">请选择商品和购买数量</p>
              ) : (
                <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                  {cartProducts.map((product: ProductSummary) => (
                    <div key={product.id} className="flex items-start justify-between gap-3 border-b pb-3 text-sm">
                      <div className="min-w-0">
                        <p className="line-clamp-2 font-medium">{product.name}</p>
                        <p className="text-xs text-muted-foreground">{product.specification} × {cart[product.id]}</p>
                      </div>
                      <span className="shrink-0 font-medium">{money(product.priceCents * (cart[product.id] ?? 0))}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2 border-t pt-4 text-sm">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">商品金额</span><span>{money(goodsAmount)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">预估邮费</span><span>{money(shippingFee)}</span></div>
                <div className="flex justify-between gap-3 text-base font-semibold"><span>应付合计</span><span className="text-primary">{money(goodsAmount + shippingFee)}</span></div>
              </div>

              {!meetsMinimum && cartProducts.length > 0 && (
                <p className="text-sm text-warning">还需 {Math.max(settings.minimumRegularQty - regularQty, 0)} 件正装才可提交</p>
              )}

              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={!meetsMinimum || submitting}
                onClick={() => void handleSubmit()}
                data-ai-section-type="button"
              >
                {submitting ? '正在原子验库…' : <><Check />提交订单并锁定库存</>}
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
};

export default StorefrontPage;
