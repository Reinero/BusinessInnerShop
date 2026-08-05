import axios, { type AxiosResponse } from 'axios';
import { Injectable, Logger } from '@nestjs/common';

import type {
  InventoryOverviewItem,
  SupplyImportAction,
  SupplyImportRow,
} from '@shared/api.interface';

const BASE_TOKEN = 'IeUObgQcQaUDjsszpmHcvFxgnOc';
const SUPPLY_TABLE_ID = 'tblqNw7OPd0AjP4U';
const INVENTORY_TABLE_ID = 'tblZ40WkwC2P2nRq';
const OPEN_API = 'https://open.feishu.cn/open-apis';

interface BaseRecord {
  record_id: string;
  fields: Record<string, unknown>;
}

interface ListRecordsResponse {
  code: number;
  msg: string;
  data?: {
    items?: BaseRecord[];
    has_more?: boolean;
    page_token?: string;
  };
}

@Injectable()
export class FeishuBaseSyncService {
  private readonly logger = new Logger(FeishuBaseSyncService.name);
  private accessToken = '';
  private accessTokenExpiresAt = 0;

  isConfigured(): boolean {
    return Boolean(process.env.FEISHU_BASE_APP_ID && process.env.FEISHU_BASE_APP_SECRET);
  }

  async syncInventory(items: InventoryOverviewItem[]): Promise<void> {
    if (!this.isConfigured()) return;
    const existing = await this.listRecords(INVENTORY_TABLE_ID);
    const bySku = new Map(existing.map((record) => [
      this.toText(record.fields['商品编码']),
      record,
    ]));
    const creates: Array<{ fields: Record<string, unknown> }> = [];
    const updates: Array<{ record_id: string; fields: Record<string, unknown> }> = [];
    const now = Date.now();
    for (const item of items) {
      const fields: Record<string, unknown> = {
        商品编码: item.skuCode,
        商品名称: item.name,
        规格: item.specification,
        类别: item.category,
        单价: item.priceCents / 100,
        初始库存: item.initialQty,
        可用库存: item.availableQty,
        订单预留: item.reservedQty,
        已售数量: item.soldQty,
        批次数: item.batchCount,
        最近有效期: item.nearestExpiryDate ? Date.parse(`${item.nearestExpiryDate}T00:00:00+08:00`) : null,
        上架状态: item.isActive ? '上架' : '下架',
        最后同步: now,
      };
      const found = bySku.get(item.skuCode);
      if (found) updates.push({ record_id: found.record_id, fields });
      else creates.push({ fields });
    }
    await this.batchWrite(INVENTORY_TABLE_ID, 'batch_create', creates);
    await this.batchWrite(INVENTORY_TABLE_ID, 'batch_update', updates);
  }

  async appendSupplyImports(
    fileName: string,
    rows: SupplyImportRow[],
    actions: Map<string, SupplyImportAction>,
    actorName: string,
  ): Promise<void> {
    if (!this.isConfigured()) return;
    const now = Date.now();
    const records = rows.map((row) => ({
      fields: {
        批次号: `${row.skuCode}-${row.rowNumber}-${now}`,
        商品编码: row.skuCode,
        商品名称: row.name,
        供货数量: row.quantity,
        生产日期: row.productionDate ? Date.parse(`${row.productionDate}T00:00:00+08:00`) : null,
        有效期至: row.expiryDate ? Date.parse(`${row.expiryDate}T00:00:00+08:00`) : null,
        导入方式: this.actionLabel(actions.get(row.importKey) ?? (row.duplicate ? 'APPEND' : 'CREATE')),
        来源文件: fileName,
        操作人: actorName || '妙搭管理员',
        导入时间: now,
        同步状态: '已同步',
      },
    }));
    await this.batchWrite(SUPPLY_TABLE_ID, 'batch_create', records);
  }

  async safelySyncInventory(items: InventoryOverviewItem[]): Promise<void> {
    try {
      await this.syncInventory(items);
    } catch (error: unknown) {
      this.logger.error('同步商品库存到飞书多维表格失败', error instanceof Error ? error.stack : String(error));
    }
  }

  async safelyAppendSupplyImports(
    fileName: string,
    rows: SupplyImportRow[],
    actions: Map<string, SupplyImportAction>,
    actorName: string,
  ): Promise<void> {
    try {
      await this.appendSupplyImports(fileName, rows, actions, actorName);
    } catch (error: unknown) {
      this.logger.error('同步供货导入记录到飞书多维表格失败', error instanceof Error ? error.stack : String(error));
    }
  }

  private async batchWrite(
    tableId: string,
    action: 'batch_create' | 'batch_update',
    records: Array<{ fields: Record<string, unknown>; record_id?: string }>,
  ): Promise<void> {
    for (let offset = 0; offset < records.length; offset += 500) {
      await this.request('POST', `/bitable/v1/apps/${BASE_TOKEN}/tables/${tableId}/records/${action}`, {
        records: records.slice(offset, offset + 500),
      });
    }
  }

  private async listRecords(tableId: string): Promise<BaseRecord[]> {
    const records: BaseRecord[] = [];
    let pageToken = '';
    do {
      const query = new URLSearchParams({ page_size: '500' });
      if (pageToken) query.set('page_token', pageToken);
      const response = await this.request<ListRecordsResponse>(
        'GET',
        `/bitable/v1/apps/${BASE_TOKEN}/tables/${tableId}/records?${query.toString()}`,
      );
      records.push(...(response.data?.items ?? []));
      pageToken = response.data?.has_more ? response.data.page_token ?? '' : '';
    } while (pageToken);
    return records;
  }

  private async request<ResponseBody extends { code: number; msg: string }>(
    method: 'GET' | 'POST',
    path: string,
    data?: unknown,
  ): Promise<ResponseBody> {
    const token = await this.getAccessToken();
    const response: AxiosResponse<ResponseBody> = await axios.request<ResponseBody>({
      method,
      url: `${OPEN_API}${path}`,
      headers: { Authorization: `Bearer ${token}` },
      data,
      timeout: 10_000,
    });
    if (response.data.code !== 0) {
      throw new Error(`飞书 Base API ${response.data.code}: ${response.data.msg}`);
    }
    return response.data;
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.accessTokenExpiresAt) return this.accessToken;
    const response = await axios.post<{
      code: number;
      msg: string;
      tenant_access_token?: string;
      expire?: number;
    }>(`${OPEN_API}/auth/v3/tenant_access_token/internal`, {
      app_id: process.env.FEISHU_BASE_APP_ID,
      app_secret: process.env.FEISHU_BASE_APP_SECRET,
    }, { timeout: 10_000 });
    if (response.data.code !== 0 || !response.data.tenant_access_token) {
      throw new Error(`飞书应用凭证无效：${response.data.msg}`);
    }
    this.accessToken = response.data.tenant_access_token;
    this.accessTokenExpiresAt = Date.now() + Math.max(60, Number(response.data.expire ?? 7200) - 300) * 1000;
    return this.accessToken;
  }

  private actionLabel(action: SupplyImportAction): string {
    if (action === 'OVERWRITE') return '覆盖';
    if (action === 'APPEND') return '追加';
    return '新增';
  }

  private toText(value: unknown): string {
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) return value.map((item) => this.toText(item)).join('');
    if (value && typeof value === 'object' && 'text' in value) {
      return String((value as { text?: unknown }).text ?? '');
    }
    return String(value ?? '');
  }
}
