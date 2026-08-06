import { useMemo, useState } from 'react';
import { ChevronDown, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import type { InventoryBatchOverviewItem, ProductMutationRequest } from '@shared/api.interface';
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
} from '@client/src/components/ui/alert-dialog';
import { Badge } from '@client/src/components/ui/badge';
import { Button } from '@client/src/components/ui/button';
import { Card, CardContent } from '@client/src/components/ui/card';
import { Checkbox } from '@client/src/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';

interface ProductManagementPanelProps {
  items: InventoryBatchOverviewItem[];
  onChanged: () => Promise<void>;
}

interface ProductFormState {
  skuCode: string;
  barcode: string;
  styleCode: string;
  name: string;
  specification: string;
  category: string;
  price: string;
  isSample: boolean;
  isActive: boolean;
  initialQuantity: string;
  productionDate: string;
  expiryDate: string;
}

const emptyForm = (): ProductFormState => ({
  skuCode: '', barcode: '', styleCode: '', name: '', specification: '', category: '',
  price: '', isSample: false, isActive: true, initialQuantity: '0',
  productionDate: '', expiryDate: '',
});

const toForm = (item: InventoryBatchOverviewItem): ProductFormState => ({
  skuCode: item.skuCode,
  barcode: item.barcode ?? '',
  styleCode: item.styleCode ?? '',
  name: item.name,
  specification: item.specification,
  category: item.category,
  price: (item.priceCents / 100).toFixed(2),
  isSample: item.isSample,
  isActive: item.batchIsActive,
  initialQuantity: '0',
  productionDate: item.productionDate ?? '',
  expiryDate: item.expiryDate ?? '',
});

const ProductManagementPanel = ({ items, onChanged }: ProductManagementPanelProps) => {
  const [search, setSearch] = useState<string>('');
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<InventoryBatchOverviewItem | null>(null);
  const [deleting, setDeleting] = useState<InventoryBatchOverviewItem | null>(null);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [saving, setSaving] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(false);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return items;
    return items.filter((item) => [
      item.name, item.skuCode, item.barcode, item.styleCode, item.category,
      item.batchCode, item.productionDate, item.expiryDate,
    ]
      .some((value) => String(value ?? '').toLowerCase().includes(keyword)));
  }, [items, search]);

  const openCreate = (): void => {
    setEditing(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (item: InventoryBatchOverviewItem): void => {
    setEditing(item);
    setForm(toForm(item));
    setDialogOpen(true);
  };

  const setValue = <Key extends keyof ProductFormState>(key: Key, value: ProductFormState[Key]): void => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const save = async (): Promise<void> => {
    const price = Number(form.price);
    const initialQuantity = Number(form.initialQuantity || 0);
    if (!form.skuCode.trim() || !form.name.trim()) {
      toast.error('商品编码和商品名称不能为空');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      toast.error('请输入有效商品价格');
      return;
    }
    if (!form.expiryDate) {
      toast.error('有效期至为必填项，不同有效期将作为独立批次展示');
      return;
    }
    if (!editing && (!Number.isInteger(initialQuantity) || initialQuantity < 0)) {
      toast.error('初始库存必须是非负整数');
      return;
    }
    const payload: ProductMutationRequest = {
      skuCode: form.skuCode.trim(),
      barcode: form.barcode.trim() || null,
      styleCode: form.styleCode.trim() || null,
      name: form.name.trim(),
      specification: form.specification.trim(),
      category: form.category.trim(),
      priceCents: Math.round(price * 100),
      isSample: form.isSample,
      isActive: true,
      batchIsActive: form.isActive,
      productionDate: form.productionDate || null,
      expiryDate: form.expiryDate,
      ...(!editing ? {
        initialQuantity,
      } : {}),
    };
    try {
      setSaving(true);
      if (editing) await purchase.updateProductBatch(editing.id, editing.batchId, payload);
      else await purchase.createProduct(payload);
      toast.success(editing ? '商品信息已更新' : '商品已新增');
      setDialogOpen(false);
      await onChanged();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '商品保存失败');
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (): Promise<void> => {
    if (!deleting) return;
    try {
      setSaving(true);
      await purchase.deactivateProductBatch(deleting.id, deleting.batchId);
      toast.success('该有效期批次已下架；其他批次与历史流水不受影响');
      setDeleting(null);
      await onChanged();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '商品删除失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="brand-display text-2xl font-semibold text-primary">商品批次管理</h2>
          <p className="mt-1 text-sm text-muted-foreground">{items.length} 个批次 · 到期批次自动下架，修改有效期后可恢复销售。</p>
        </div>
        <Button type="button" variant="outline" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? '收起' : '展开'}<ChevronDown className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </Button>
      </div>
      {expanded && <Card className="brand-page-card rounded-2xl">
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative min-w-0 flex-1 sm:max-w-xl">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索名称、编码、类别、批次号或有效期" />
            </div>
            <Button type="button" onClick={openCreate}><Plus />新增商品批次</Button>
          </div>
          <div className="max-h-[34rem] overflow-auto rounded-xl border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-white">
                <TableRow>
                  <TableHead>商品</TableHead><TableHead>编码/批次</TableHead><TableHead>类别</TableHead><TableHead>有效期至</TableHead>
                  <TableHead className="text-right">售价</TableHead><TableHead className="text-right">可用/预留/已售</TableHead>
                  <TableHead>状态</TableHead><TableHead className="w-24 text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => (
                  <TableRow key={item.batchId} className={!item.isSellable ? 'bg-muted/25' : undefined}>
                    <TableCell><p className="font-medium">{item.name}</p><p className="text-xs text-muted-foreground">{item.specification || '无规格'}</p></TableCell>
                    <TableCell><p className="font-mono text-xs">{item.skuCode}</p><p className="text-xs text-muted-foreground">{item.batchCode}</p></TableCell>
                    <TableCell>{item.category || '未分类'}</TableCell>
                    <TableCell><p className="font-medium">{item.expiryDate ?? '未设置'}</p><p className="text-xs text-muted-foreground">生产 {item.productionDate ?? '—'}</p></TableCell>
                    <TableCell className="text-right">¥{(item.priceCents / 100).toFixed(2)}</TableCell>
                    <TableCell className="text-right">{item.availableQty} / {item.reservedQty} / {item.soldQty}</TableCell>
                    <TableCell><Badge variant={item.isSellable ? 'secondary' : 'outline'}>{item.isExpired ? '已到期·自动下架' : item.isSellable ? '上架' : '已下架'}</Badge></TableCell>
                    <TableCell><div className="flex justify-end gap-1"><Button size="icon" variant="ghost" type="button" aria-label={`编辑${item.name} ${item.expiryDate}`} onClick={() => openEdit(item)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" type="button" aria-label={`下架${item.name} ${item.expiryDate}`} disabled={!item.batchIsActive || item.reservedQty > 0} onClick={() => setDeleting(item)}><Trash2 className="size-4" /></Button></div></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editing ? '编辑商品批次' : '新增商品批次'}</DialogTitle><DialogDescription>商品编码对应主商品；生产日期和有效期共同区分库存批次，不同有效期不会合并。</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="product-sku">商品编码 *</Label><Input id="product-sku" value={form.skuCode} onChange={(event) => setValue('skuCode', event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="product-name">商品名称 *</Label><Input id="product-name" value={form.name} onChange={(event) => setValue('name', event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="product-barcode">国标码</Label><Input id="product-barcode" value={form.barcode} onChange={(event) => setValue('barcode', event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="product-style">款式编码</Label><Input id="product-style" value={form.styleCode} onChange={(event) => setValue('styleCode', event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="product-spec">颜色及规格</Label><Input id="product-spec" value={form.specification} onChange={(event) => setValue('specification', event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="product-category">产品类别</Label><Input id="product-category" value={form.category} onChange={(event) => setValue('category', event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="product-price">内购价（元）</Label><Input id="product-price" inputMode="decimal" value={form.price} onChange={(event) => setValue('price', event.target.value)} /></div>
            {!editing && <div className="space-y-2"><Label htmlFor="product-qty">初始库存</Label><Input id="product-qty" inputMode="numeric" value={form.initialQuantity} onChange={(event) => setValue('initialQuantity', event.target.value)} /></div>}
            <div className="space-y-2"><Label htmlFor="product-production">生产日期</Label><Input id="product-production" type="date" value={form.productionDate} onChange={(event) => setValue('productionDate', event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="product-expiry">有效期至 *</Label><Input id="product-expiry" type="date" required value={form.expiryDate} onChange={(event) => setValue('expiryDate', event.target.value)} /></div>
          </div>
          <div className="flex flex-wrap gap-6 rounded-xl bg-muted/40 p-3 text-sm">
            <label className="flex items-center gap-2"><Checkbox checked={form.isSample} onCheckedChange={(checked) => setValue('isSample', checked === true)} />样品/赠品</label>
            <label className="flex items-center gap-2"><Checkbox checked={form.isActive} onCheckedChange={(checked) => setValue('isActive', checked === true)} />批次允许上架（有效期到达后仍会自动下架）</label>
          </div>
          <DialogFooter><Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>取消</Button><Button type="button" disabled={saving} onClick={() => void save()}>{saving ? '保存中…' : '保存商品'}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>下架“{deleting?.name}”的 {deleting?.expiryDate} 批次？</AlertDialogTitle><AlertDialogDescription>仅此有效期批次停止销售，其他有效期批次、历史订单和库存流水全部保留；如有预留库存则不能下架。</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>取消</AlertDialogCancel><AlertDialogAction onClick={() => void deactivate()}>确认下架批次</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </section>
  );
};

export default ProductManagementPanel;
