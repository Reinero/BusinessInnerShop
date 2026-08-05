import { useRef, useState } from 'react';
import { CheckSquare2, FileUp, PackagePlus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

import type {
  SupplyImportAction,
  SupplyImportPreviewResponse,
  SupplyImportRow,
} from '@shared/api.interface';
import { purchase } from '@client/src/api';
import { Badge } from '@client/src/components/ui/badge';
import { Button } from '@client/src/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@client/src/components/ui/card';
import { Checkbox } from '@client/src/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@client/src/components/ui/table';

interface SupplyImportPanelProps {
  onChanged: () => Promise<void>;
}

const SupplyImportPanel = ({ onChanged }: SupplyImportPanelProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<SupplyImportPreviewResponse | null>(null);
  const [actions, setActions] = useState<Record<string, SupplyImportAction>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [committing, setCommitting] = useState<boolean>(false);

  const chooseFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    if (!/\.(xlsx|xls)$/iu.test(file.name)) {
      toast.error('请选择 .xlsx 或 .xls 格式的供货文件');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('供货文件不能超过 10MB');
      return;
    }
    try {
      setLoading(true);
      const response = await purchase.previewSupplyImport(file);
      setPreview(response);
      setActions(Object.fromEntries(response.rows.map((row) => [
        row.importKey,
        row.duplicate ? 'OVERWRITE' : 'CREATE',
      ])) as Record<string, SupplyImportAction>);
      toast.success(`已读取 ${response.rows.length} 行，发现 ${response.duplicateCount} 个同有效期重复批次`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '供货文件读取失败');
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const setAllDuplicates = (overwrite: boolean): void => {
    if (!preview) return;
    setActions((current) => Object.fromEntries(preview.rows.map((row) => [
      row.importKey,
      row.duplicate ? (overwrite ? 'OVERWRITE' : 'APPEND') : current[row.importKey] ?? 'CREATE',
    ])) as Record<string, SupplyImportAction>);
  };

  const commit = async (): Promise<void> => {
    if (!preview) return;
    try {
      setCommitting(true);
      const result = await purchase.commitSupplyImport({
        fileName: preview.fileName,
        rows: preview.rows,
        resolutions: preview.rows.map((row) => ({
          importKey: row.importKey,
          action: actions[row.importKey] ?? (row.duplicate ? 'APPEND' : 'CREATE'),
        })),
      });
      toast.success(`导入完成：新增商品 ${result.createdProducts} 个，新增批次 ${result.appendedBatches} 个，覆盖批次 ${result.overwrittenBatches} 个`);
      setPreview(null);
      setActions({});
      await onChanged();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '供货数据导入失败');
    } finally {
      setCommitting(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="brand-display flex items-center gap-2 text-2xl font-semibold text-primary">
            <FileUp className="size-6 text-[#0797a3]" />导入供货 Excel
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            以“商品编码 + 生产日期 + 有效期至”识别批次；不同有效期始终分开新增，只有完全相同批次才询问覆盖或追加。
          </p>
        </div>
        <div>
          <input
            ref={fileInputRef}
            className="hidden"
            type="file"
            accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            onChange={(event) => void chooseFile(event.target.files?.[0])}
          />
          <Button type="button" variant="outline" disabled={loading || committing} onClick={() => fileInputRef.current?.click()}>
            {loading ? <RefreshCw className="animate-spin" /> : <FileUp />}
            {loading ? '读取中…' : '选择供货文件'}
          </Button>
        </div>
      </div>

      {preview && (
        <Card className="brand-page-card rounded-2xl">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="text-lg">{preview.fileName}</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                新批次 {preview.newCount} 个 · 同日期重复批次 {preview.duplicateCount} 个
              </p>
            </div>
            {preview.duplicateCount > 0 && (
              <div className="flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setAllDuplicates(true)}>重复项全部覆盖</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setAllDuplicates(false)}>重复项全部追加</Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-h-[28rem] overflow-auto rounded-xl border">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-white">
                  <TableRow>
                    <TableHead className="w-24">处理方式</TableHead>
                    <TableHead>商品</TableHead>
                    <TableHead>编码</TableHead>
                    <TableHead>规格</TableHead>
                    <TableHead className="text-right">供货数</TableHead>
                    <TableHead>生产/有效期</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.rows.map((row: SupplyImportRow) => {
                    const action = actions[row.importKey];
                    return (
                      <TableRow key={row.importKey}>
                        <TableCell>
                          {row.duplicate ? (
                            <label className="flex cursor-pointer items-center gap-2 text-sm">
                              <Checkbox
                                checked={action === 'OVERWRITE'}
                                onCheckedChange={(checked) => setActions((current) => ({
                                  ...current,
                                  [row.importKey]: checked ? 'OVERWRITE' : 'APPEND',
                                }))}
                              />
                              {action === 'OVERWRITE' ? '覆盖' : '追加'}
                            </label>
                          ) : (
                            <Badge variant="secondary"><PackagePlus className="mr-1 size-3" />新增</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <p className="font-medium">{row.name}</p>
                          {row.duplicate && <p className="text-xs text-muted-foreground">现有：{row.existingProductName}</p>}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{row.skuCode}</TableCell>
                        <TableCell>{row.specification || '—'}</TableCell>
                        <TableCell className="text-right font-semibold">{row.quantity}</TableCell>
                        <TableCell className="text-xs">{row.productionDate ?? '—'} / {row.expiryDate ?? '—'}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#edf9f7] p-4">
              <p className="text-sm text-[#35536c]">
                <CheckSquare2 className="mr-1.5 inline size-4 text-[#0797a3]" />
                提交时会再次锁定并校验商品与批次，防止多人同时导入造成覆盖冲突。
              </p>
              <Button type="button" disabled={committing} onClick={() => void commit()}>
                {committing && <RefreshCw className="animate-spin" />}{committing ? '正在导入…' : `确认导入 ${preview.rows.length} 行`}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </section>
  );
};

export default SupplyImportPanel;
