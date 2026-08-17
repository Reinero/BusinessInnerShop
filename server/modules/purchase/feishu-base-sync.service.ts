import { createHash, randomUUID } from 'node:crypto';

import axios, { type AxiosResponse } from 'axios';
import { BadGatewayException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';

import type {
  BaseExportListResponse,
  BaseExportStatus,
  BaseExportView,
  InventoryOverviewItem,
  OperationsOrderExportFormat,
  SupplyImportAction,
  SupplyImportRow,
} from '@shared/api.interface';
import {
  buildOperationsExportRecords,
  logisticsHeaders,
  standardHeaders,
  type PurchaseExportAttachment,
  type PurchaseExportLine,
  type PurchaseExportRecord,
} from './purchase-export';

const DEFAULT_BASE_TOKEN = 'IeUObgQcQaUDjsszpmHcvFxgnOc';
const DEFAULT_BASE_URL = 'https://s02uo5xtawt.feishu.cn/base/IeUObgQcQaUDjsszpmHcvFxgnOc';
const SUPPLY_TABLE_ID = 'tblqNw7OPd0AjP4U';
const INVENTORY_TABLE_ID = 'tblZ40WkwC2P2nRq';
const OPEN_API = 'https://open.feishu.cn/open-apis';
const BATCH_SIZE = 200;
const MAX_SINGLE_MEDIA_BYTES = 20 * 1024 * 1024;
const ATTACHMENT_UPLOAD_CONCURRENCY = 8;
const EXPORT_REUSE_WINDOW_MS = 10 * 60 * 1000;

const TABLE_NAMES = {
  batch: '导出批次',
  standard: '标准供货订单',
  logistics: '供应链物流订单',
  attachment: '付款凭证',
} as const;

interface BaseRecord {
  record_id: string;
  fields: Record<string, unknown>;
}

interface BaseTable {
  table_id: string;
  name: string;
}

interface BaseField {
  field_id: string;
  field_name: string;
  type: number;
  is_primary?: boolean;
}

interface BaseApiResponse {
  code: number;
  msg: string;
  data?: Record<string, unknown>;
}

interface ListRecordsResponse extends BaseApiResponse {
  data?: { items?: BaseRecord[]; has_more?: boolean; page_token?: string };
}

interface ListTablesResponse extends BaseApiResponse {
  data?: { items?: BaseTable[]; has_more?: boolean; page_token?: string };
}

interface ListFieldsResponse extends BaseApiResponse {
  data?: { items?: BaseField[]; has_more?: boolean; page_token?: string };
}

interface CreateTableResponse extends BaseApiResponse {
  data?: { table?: BaseTable };
}

interface CreateRecordsResponse extends BaseApiResponse {
  data?: { records?: BaseRecord[] };
}

interface UploadMediaResponse extends BaseApiResponse {
  data?: { file_token?: string };
}

interface FieldDefinition {
  name: string;
  type: 1 | 2 | 5 | 17;
  property?: Record<string, unknown>;
}

interface ExportTableSet {
  batch: BaseTable;
  standard: BaseTable;
  logistics: BaseTable;
  attachment: BaseTable;
}

export const buildFeishuPaymentAttachmentFields = (
  fileToken: string,
): Record<string, unknown> => ({
  付款凭证: [{ file_token: fileToken }],
});

export const buildFeishuPaymentAttachmentRecord = (
  exportNo: string,
  attachment: { orderNo: string; buyerName: string; file: PurchaseExportAttachment },
  fileToken: string,
): Record<string, unknown> => ({
  凭证编号: `${exportNo}-${attachment.file.id}`,
  导出编号: exportNo,
  订单号: attachment.orderNo,
  员工姓名: attachment.buyerName,
  文件名: attachment.file.fileName,
  文件类型: attachment.file.mimeType,
  上传时间: Date.parse(attachment.file.createdAt),
  ...buildFeishuPaymentAttachmentFields(fileToken),
});

export const buildOrderExportFingerprint = (
  format: OperationsOrderExportFormat,
  actorName: string,
  lines: PurchaseExportLine[],
): string => {
  const normalizedLines: PurchaseExportLine[] = lines.map((line: PurchaseExportLine) => ({
    ...line,
    attachmentText: '',
    attachmentUrl: '',
    attachments: line.attachments.map((file: PurchaseExportAttachment) => ({
      ...file,
      url: '',
    })),
  }));
  return createHash('sha256').update(JSON.stringify({
    format,
    actorName: actorName.trim() || '妙搭管理员',
    lines: normalizedLines,
  })).digest('hex');
};

@Injectable()
export class FeishuBaseSyncService {
  private readonly logger: Logger = new Logger(FeishuBaseSyncService.name);
  private accessToken = '';
  private accessTokenExpiresAt = 0;
  private readonly activeExports: Map<string, Promise<BaseExportView>> = new Map();
  private exportTablesPromise: Promise<ExportTableSet> | null = null;

  isConfigured(): boolean {
    return Boolean(this.getAppId() && this.getAppSecret() && this.getBaseToken());
  }

  getBaseToken(): string {
    return String(process.env.FEISHU_BASE_TOKEN ?? DEFAULT_BASE_TOKEN).trim();
  }

  getBaseUrl(): string {
    return String(process.env.FEISHU_BASE_URL ?? DEFAULT_BASE_URL).trim();
  }

  async createOrderExport(
    format: OperationsOrderExportFormat,
    lines: PurchaseExportLine[],
    actorName: string,
  ): Promise<BaseExportView> {
    this.assertConfigured();
    const tables: ExportTableSet = await this.getExportTables();
    const fingerprint: string = buildOrderExportFingerprint(format, actorName, lines);
    const activeExport: Promise<BaseExportView> | undefined = this.activeExports.get(fingerprint);
    if (activeExport) return activeExport;
    const exportPromise: Promise<BaseExportView> = this.createOrReuseOrderExport(
      tables,
      format,
      lines,
      actorName,
      fingerprint,
    );
    this.activeExports.set(fingerprint, exportPromise);
    try {
      return await exportPromise;
    } finally {
      if (this.activeExports.get(fingerprint) === exportPromise) {
        this.activeExports.delete(fingerprint);
      }
    }
  }

  private async createOrReuseOrderExport(
    tables: ExportTableSet,
    format: OperationsOrderExportFormat,
    lines: PurchaseExportLine[],
    actorName: string,
    fingerprint: string,
  ): Promise<BaseExportView> {
    const createdAt: number = Date.now();
    const reusable: BaseRecord | undefined = await this.findReusableExport(
      tables.batch.table_id,
      fingerprint,
      createdAt,
    );
    if (reusable) return this.toExportView(reusable);
    const exportNo: string = this.buildExportNo();
    const detailRecords: PurchaseExportRecord[] = buildOperationsExportRecords(format, lines);
    const attachments = this.collectAttachments(lines);
    const batchRecord: BaseRecord = await this.createSingleRecord(tables.batch.table_id, {
      导出编号: exportNo,
      导出样式: format,
      状态: 'CREATING',
      导出管理员: actorName || '妙搭管理员',
      导出时间: createdAt,
      明细数量: detailRecords.length,
      附件数量: attachments.length,
      数据指纹: fingerprint,
      说明: '正在生成多维表格导出快照',
    });

    try {
      const detailTable: BaseTable = format === 'LOGISTICS'
        ? tables.logistics
        : tables.standard;
      await this.batchCreateRecords(detailTable.table_id, detailRecords.map(
        (record: PurchaseExportRecord) => ({ 导出编号: exportNo, ...record }),
      ));
      await this.createAttachmentRecords(
        tables.attachment.table_id,
        exportNo,
        attachments,
      );
      const completedAt: number = Date.now();
      await this.updateSingleRecord(tables.batch.table_id, batchRecord.record_id, {
        状态: 'COMPLETED',
        完成时间: completedAt,
        说明: '导出完成；该数据为业务数据库在导出时点的只读快照',
      });
      return this.toExportView({
        ...batchRecord,
        fields: { ...batchRecord.fields, 状态: 'COMPLETED', 完成时间: completedAt },
      });
    } catch (error: unknown) {
      const message: string = this.errorMessage(error);
      const cleaned: boolean = await this.safelyDeleteExportChildren(tables, exportNo);
      await this.safelyUpdateRecord(tables.batch.table_id, batchRecord.record_id, {
        状态: 'FAILED',
        说明: `${message.slice(0, 420)}；${cleaned ? '已自动清理导出副本' : '自动清理未完成，请管理员作废该批次'}`,
      });
      throw error;
    }
  }

  private async findReusableExport(
    batchTableId: string,
    fingerprint: string,
    requestedAt: number,
  ): Promise<BaseRecord | undefined> {
    const records: BaseRecord[] = await this.listRecords(batchTableId);
    return records
      .filter((record: BaseRecord) => (
        this.toText(record.fields['数据指纹']) === fingerprint
        && ['CREATING', 'COMPLETED'].includes(this.toText(record.fields['状态']))
        && requestedAt - this.toNumber(record.fields['导出时间']) <= EXPORT_REUSE_WINDOW_MS
      ))
      .sort((left: BaseRecord, right: BaseRecord) => (
        this.toNumber(right.fields['导出时间']) - this.toNumber(left.fields['导出时间'])
      ))[0];
  }

  async listOrderExports(): Promise<BaseExportListResponse> {
    if (!this.isConfigured()) return { exports: [] };
    const tables: ExportTableSet = await this.getExportTables();
    const records: BaseRecord[] = await this.listRecords(tables.batch.table_id);
    const exports: BaseExportView[] = records
      .map((record: BaseRecord) => this.toExportView(record))
      .sort((left: BaseExportView, right: BaseExportView) => (
        right.createdAt.localeCompare(left.createdAt)
      ));
    return { exports };
  }

  async deleteOrderExport(
    exportNo: string,
    actorName: string,
    reason: string,
  ): Promise<BaseExportView> {
    this.assertConfigured();
    const tables: ExportTableSet = await this.getExportTables();
    const batchRecords: BaseRecord[] = await this.listRecords(tables.batch.table_id);
    const batchRecord: BaseRecord | undefined = batchRecords.find((record: BaseRecord) => (
      this.toText(record.fields['导出编号']) === exportNo
    ));
    if (!batchRecord) throw new Error('未找到对应的多维表格导出批次');
    await this.deleteExportChildren(tables, exportNo);
    const deletedAt: number = Date.now();
    await this.updateSingleRecord(tables.batch.table_id, batchRecord.record_id, {
      状态: 'DELETED',
      删除时间: deletedAt,
      说明: `${actorName || '妙搭管理员'} 已作废该导出副本${reason ? `：${reason}` : ''}`,
    });
    return this.toExportView({
      ...batchRecord,
      fields: { ...batchRecord.fields, 状态: 'DELETED', 删除时间: deletedAt },
    });
  }

  async syncInventory(items: InventoryOverviewItem[]): Promise<void> {
    if (!this.isConfigured()) return;
    const existing: BaseRecord[] = await this.listRecords(INVENTORY_TABLE_ID);
    const bySku: Map<string, BaseRecord> = new Map(existing.map((record: BaseRecord) => [
      this.toText(record.fields['商品编码']),
      record,
    ]));
    const creates: Array<{ fields: Record<string, unknown> }> = [];
    const updates: Array<{ record_id: string; fields: Record<string, unknown> }> = [];
    const now: number = Date.now();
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
        最近有效期: item.nearestExpiryDate
          ? Date.parse(`${item.nearestExpiryDate}T00:00:00+08:00`)
          : null,
        上架状态: item.isActive ? '上架' : '下架',
        最后同步: now,
      };
      const found: BaseRecord | undefined = bySku.get(item.skuCode);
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
    const now: number = Date.now();
    const records: Array<{ fields: Record<string, unknown> }> = rows.map((row: SupplyImportRow) => ({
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
      this.logger.error('同步商品库存到飞书多维表格失败', this.errorStack(error));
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
      this.logger.error('同步供货导入记录到飞书多维表格失败', this.errorStack(error));
    }
  }

  private async ensureExportTables(): Promise<ExportTableSet> {
    const batch: BaseTable = await this.ensureTable(TABLE_NAMES.batch, [
      { name: '导出编号', type: 1 },
      { name: '导出样式', type: 1 },
      { name: '状态', type: 1 },
      { name: '导出管理员', type: 1 },
      { name: '导出时间', type: 5, property: { date_formatter: 'yyyy-MM-dd HH:mm' } },
      { name: '完成时间', type: 5, property: { date_formatter: 'yyyy-MM-dd HH:mm' } },
      { name: '删除时间', type: 5, property: { date_formatter: 'yyyy-MM-dd HH:mm' } },
      { name: '明细数量', type: 2, property: { formatter: '0' } },
      { name: '附件数量', type: 2, property: { formatter: '0' } },
      { name: '数据指纹', type: 1 },
      { name: '说明', type: 1 },
    ]);
    const standard: BaseTable = await this.ensureDetailTable(TABLE_NAMES.standard, [...standardHeaders]);
    const logistics: BaseTable = await this.ensureDetailTable(TABLE_NAMES.logistics, [...logisticsHeaders]);
    const attachment: BaseTable = await this.ensureTable(TABLE_NAMES.attachment, [
      { name: '导出编号', type: 1 },
      { name: '凭证编号', type: 1 },
      { name: '订单号', type: 1 },
      { name: '员工姓名', type: 1 },
      { name: '文件名', type: 1 },
      { name: '文件类型', type: 1 },
      { name: '上传时间', type: 5, property: { date_formatter: 'yyyy-MM-dd HH:mm' } },
      { name: '付款凭证', type: 17 },
    ]);
    const attachmentFields: BaseField[] = await this.listFields(attachment.table_id);
    const attachmentField: BaseField | undefined = attachmentFields.find(
      (field: BaseField) => field.field_name === '付款凭证',
    );
    if (!attachmentField) throw new Error('付款凭证表缺少附件字段');
    return { batch, standard, logistics, attachment };
  }

  private getExportTables(): Promise<ExportTableSet> {
    if (this.exportTablesPromise) return this.exportTablesPromise;
    const pending: Promise<ExportTableSet> = this.ensureExportTables();
    this.exportTablesPromise = pending;
    void pending.catch(() => {
      if (this.exportTablesPromise === pending) this.exportTablesPromise = null;
    });
    return pending;
  }

  private async ensureDetailTable(name: string, headers: string[]): Promise<BaseTable> {
    const numberFields: Set<string> = new Set([
      '数量', '单价', '商品小计', '订单邮费', '订单应付金额',
      '运费', '应付金额', '数量（必填）', '商品单价（必填）',
    ]);
    const fields: FieldDefinition[] = [
      { name: '导出编号', type: 1 },
      ...headers.map((header: string) => ({
        name: header,
        type: numberFields.has(header) ? 2 as const : 1 as const,
        property: numberFields.has(header) ? { formatter: '0.00' } : undefined,
      })),
    ];
    return this.ensureTable(name, fields);
  }

  private async ensureTable(name: string, definitions: FieldDefinition[]): Promise<BaseTable> {
    const tables: BaseTable[] = await this.listTables();
    let table: BaseTable | undefined = tables.find((item: BaseTable) => item.name === name);
    if (!table) {
      const response: CreateTableResponse = await this.request<CreateTableResponse>(
        'POST',
        `/bitable/v1/apps/${this.getBaseToken()}/tables`,
        { table: { name } },
      );
      table = response.data?.table;
      if (!table) throw new Error(`创建多维表格数据表“${name}”失败`);
    }
    const fields: BaseField[] = await this.listFields(table.table_id);
    const primary: BaseField | undefined = fields.find((field: BaseField) => field.is_primary);
    const primaryDefinition: FieldDefinition = definitions[0];
    if (primary && !fields.some((field: BaseField) => field.field_name === primaryDefinition.name)) {
      await this.request<BaseApiResponse>(
        'PUT',
        `/bitable/v1/apps/${this.getBaseToken()}/tables/${table.table_id}/fields/${primary.field_id}`,
        { field_name: primaryDefinition.name, type: primary.type, property: primaryDefinition.property },
      );
      primary.field_name = primaryDefinition.name;
    }
    const knownNames: Set<string> = new Set(fields.map((field: BaseField) => field.field_name));
    knownNames.add(primaryDefinition.name);
    for (const definition of definitions.slice(1)) {
      if (knownNames.has(definition.name)) continue;
      await this.request<BaseApiResponse>(
        'POST',
        `/bitable/v1/apps/${this.getBaseToken()}/tables/${table.table_id}/fields`,
        { field_name: definition.name, type: definition.type, property: definition.property },
      );
      knownNames.add(definition.name);
    }
    return table;
  }

  private async createAttachmentRecords(
    tableId: string,
    exportNo: string,
    attachments: Array<{ orderNo: string; buyerName: string; file: PurchaseExportAttachment }>,
  ): Promise<void> {
    const fieldsList: Array<Record<string, unknown>> = await this.mapWithConcurrency(
      attachments,
      ATTACHMENT_UPLOAD_CONCURRENCY,
      async (
        attachment: { orderNo: string; buyerName: string; file: PurchaseExportAttachment },
      ): Promise<Record<string, unknown>> => {
        const fileToken: string = await this.uploadAttachment(attachment.file);
        return buildFeishuPaymentAttachmentRecord(exportNo, attachment, fileToken);
      },
    );
    await this.batchCreateRecords(tableId, fieldsList);
  }

  private async mapWithConcurrency<Input, Output>(
    items: Input[],
    concurrency: number,
    worker: (item: Input) => Promise<Output>,
  ): Promise<Output[]> {
    const results: Output[] = new Array<Output>(items.length);
    let nextIndex = 0;
    const runWorker = async (): Promise<void> => {
      while (nextIndex < items.length) {
        const index: number = nextIndex;
        nextIndex += 1;
        results[index] = await worker(items[index]);
      }
    };
    const workerCount: number = Math.min(concurrency, items.length);
    await Promise.all(Array.from(
      { length: workerCount },
      (): Promise<void> => runWorker(),
    ));
    return results;
  }

  private collectAttachments(
    lines: PurchaseExportLine[],
  ): Array<{ orderNo: string; buyerName: string; file: PurchaseExportAttachment }> {
    const unique = new Map<string, {
      orderNo: string;
      buyerName: string;
      file: PurchaseExportAttachment;
    }>();
    for (const line of lines) {
      for (const file of line.attachments) {
        if (!unique.has(file.id)) {
          unique.set(file.id, { orderNo: line.orderNo, buyerName: line.buyerName, file });
        }
      }
    }
    return [...unique.values()];
  }

  private async uploadAttachment(file: PurchaseExportAttachment): Promise<string> {
    const download: AxiosResponse<ArrayBuffer> = await axios.get<ArrayBuffer>(file.url, {
      responseType: 'arraybuffer',
      timeout: 30_000,
    });
    const bytes: Buffer = Buffer.from(download.data);
    if (bytes.byteLength > MAX_SINGLE_MEDIA_BYTES) {
      throw new Error(`附件“${file.fileName}”超过飞书单次素材上传 20 MB 限制`);
    }
    const safeName: string = file.fileName.replace(/[\\/?*<>:"|]/gu, '_').slice(0, 250);
    const body: FormData = new FormData();
    body.append('file_name', safeName || 'payment-proof');
    body.append('parent_type', file.mimeType.startsWith('image/') ? 'bitable_image' : 'bitable_file');
    body.append('parent_node', this.getBaseToken());
    body.append('size', String(bytes.byteLength));
    body.append(
      'file',
      new Blob([new Uint8Array(bytes)], { type: file.mimeType }),
      safeName || 'payment-proof',
    );
    const token: string = await this.getAccessToken();
    const response: AxiosResponse<UploadMediaResponse> = await axios.post<UploadMediaResponse>(
      `${OPEN_API}/drive/v1/medias/upload_all`,
      body,
      {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 40_000,
        validateStatus: () => true,
      },
    );
    if (response.data.code !== 0 || !response.data.data?.file_token) {
      throw new BadGatewayException(`飞书付款附件上传失败：${response.data.msg}`);
    }
    return response.data.data.file_token;
  }

  private async batchCreateRecords(
    tableId: string,
    fieldsList: Array<Record<string, unknown>>,
  ): Promise<BaseRecord[]> {
    const created: BaseRecord[] = [];
    for (let offset = 0; offset < fieldsList.length; offset += BATCH_SIZE) {
      const response: CreateRecordsResponse = await this.request<CreateRecordsResponse>(
        'POST',
        `/bitable/v1/apps/${this.getBaseToken()}/tables/${tableId}/records/batch_create`,
        { records: fieldsList.slice(offset, offset + BATCH_SIZE).map((fields) => ({ fields })) },
      );
      created.push(...(response.data?.records ?? []));
    }
    return created;
  }

  private async createSingleRecord(
    tableId: string,
    fields: Record<string, unknown>,
  ): Promise<BaseRecord> {
    const records: BaseRecord[] = await this.batchCreateRecords(tableId, [fields]);
    if (!records[0]) throw new Error('飞书多维表格未返回新建记录 ID');
    return records[0];
  }

  private async updateSingleRecord(
    tableId: string,
    recordId: string,
    fields: Record<string, unknown>,
  ): Promise<void> {
    await this.request<BaseApiResponse>(
      'POST',
      `/bitable/v1/apps/${this.getBaseToken()}/tables/${tableId}/records/batch_update`,
      { records: [{ record_id: recordId, fields }] },
    );
  }

  private async safelyUpdateRecord(
    tableId: string,
    recordId: string,
    fields: Record<string, unknown>,
  ): Promise<void> {
    try {
      await this.updateSingleRecord(tableId, recordId, fields);
    } catch (error: unknown) {
      this.logger.error('更新多维表格导出批次失败', this.errorStack(error));
    }
  }

  private async batchDeleteRecords(tableId: string, recordIds: string[]): Promise<void> {
    for (let offset = 0; offset < recordIds.length; offset += BATCH_SIZE) {
      await this.request<BaseApiResponse>(
        'POST',
        `/bitable/v1/apps/${this.getBaseToken()}/tables/${tableId}/records/batch_delete`,
        { records: recordIds.slice(offset, offset + BATCH_SIZE) },
      );
    }
  }

  private async deleteExportChildren(tables: ExportTableSet, exportNo: string): Promise<void> {
    const childTables: BaseTable[] = [tables.standard, tables.logistics, tables.attachment];
    for (const table of childTables) {
      const records: BaseRecord[] = await this.listRecords(table.table_id);
      const recordIds: string[] = records
        .filter((record: BaseRecord) => this.toText(record.fields['导出编号']) === exportNo)
        .map((record: BaseRecord) => record.record_id);
      await this.batchDeleteRecords(table.table_id, recordIds);
    }
  }

  private async safelyDeleteExportChildren(
    tables: ExportTableSet,
    exportNo: string,
  ): Promise<boolean> {
    try {
      await this.deleteExportChildren(tables, exportNo);
      return true;
    } catch (error: unknown) {
      this.logger.error(`自动清理多维表格导出副本失败：${exportNo}`, this.errorStack(error));
      return false;
    }
  }

  private async batchWrite(
    tableId: string,
    action: 'batch_create' | 'batch_update',
    records: Array<{ fields: Record<string, unknown>; record_id?: string }>,
  ): Promise<void> {
    for (let offset = 0; offset < records.length; offset += BATCH_SIZE) {
      await this.request<BaseApiResponse>(
        'POST',
        `/bitable/v1/apps/${this.getBaseToken()}/tables/${tableId}/records/${action}`,
        { records: records.slice(offset, offset + BATCH_SIZE) },
      );
    }
  }

  private async listTables(): Promise<BaseTable[]> {
    const tables: BaseTable[] = [];
    let pageToken = '';
    do {
      const query: URLSearchParams = new URLSearchParams({ page_size: '100' });
      if (pageToken) query.set('page_token', pageToken);
      const response: ListTablesResponse = await this.request<ListTablesResponse>(
        'GET',
        `/bitable/v1/apps/${this.getBaseToken()}/tables?${query.toString()}`,
      );
      tables.push(...(response.data?.items ?? []));
      pageToken = response.data?.has_more ? response.data.page_token ?? '' : '';
    } while (pageToken);
    return tables;
  }

  private async listFields(tableId: string): Promise<BaseField[]> {
    const fields: BaseField[] = [];
    let pageToken = '';
    do {
      const query: URLSearchParams = new URLSearchParams({ page_size: '100' });
      if (pageToken) query.set('page_token', pageToken);
      const response: ListFieldsResponse = await this.request<ListFieldsResponse>(
        'GET',
        `/bitable/v1/apps/${this.getBaseToken()}/tables/${tableId}/fields?${query.toString()}`,
      );
      fields.push(...(response.data?.items ?? []));
      pageToken = response.data?.has_more ? response.data.page_token ?? '' : '';
    } while (pageToken);
    return fields;
  }

  private async listRecords(tableId: string): Promise<BaseRecord[]> {
    const records: BaseRecord[] = [];
    let pageToken = '';
    do {
      const query: URLSearchParams = new URLSearchParams({ page_size: '500' });
      if (pageToken) query.set('page_token', pageToken);
      const response: ListRecordsResponse = await this.request<ListRecordsResponse>(
        'GET',
        `/bitable/v1/apps/${this.getBaseToken()}/tables/${tableId}/records?${query.toString()}`,
      );
      records.push(...(response.data?.items ?? []));
      pageToken = response.data?.has_more ? response.data.page_token ?? '' : '';
    } while (pageToken);
    return records;
  }

  private async request<ResponseBody extends BaseApiResponse>(
    method: 'GET' | 'POST' | 'PUT',
    path: string,
    data?: unknown,
    attempt = 0,
  ): Promise<ResponseBody> {
    const token: string = await this.getAccessToken();
    const response: AxiosResponse<ResponseBody> = await axios.request<ResponseBody>({
      method,
      url: `${OPEN_API}${path}`,
      headers: { Authorization: `Bearer ${token}` },
      data,
      timeout: 30_000,
      validateStatus: () => true,
    });
    if (response.data.code === 1254291 && attempt < 3) {
      await new Promise<void>((resolve: () => void) => setTimeout(resolve, 300 * (attempt + 1)));
      return this.request(method, path, data, attempt + 1);
    }
    if (response.data.code !== 0) {
      if ([91403, 1254302].includes(response.data.code)) {
        throw new BadGatewayException(
          '飞书应用无权管理该多维表格，请在 Base 中通过“添加文档应用”授予可管理权限',
        );
      }
      throw new BadGatewayException(
        `飞书多维表格写入失败（${response.data.code}: ${response.data.msg}）`,
      );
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
      app_id: this.getAppId(),
      app_secret: this.getAppSecret(),
    }, { timeout: 10_000 });
    if (response.data.code !== 0 || !response.data.tenant_access_token) {
      throw new ServiceUnavailableException(`飞书应用凭证无效：${response.data.msg}`);
    }
    this.accessToken = response.data.tenant_access_token;
    this.accessTokenExpiresAt = Date.now()
      + Math.max(60, Number(response.data.expire ?? 7200) - 300) * 1000;
    return this.accessToken;
  }

  private getAppId(): string {
    return String(process.env.FEISHU_APP_ID ?? process.env.FEISHU_BASE_APP_ID ?? '').trim();
  }

  private getAppSecret(): string {
    return String(process.env.FEISHU_APP_SECRET ?? process.env.FEISHU_BASE_APP_SECRET ?? '').trim();
  }

  private assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException(
        '飞书多维表格导出尚未配置，请联系管理员检查应用环境变量',
      );
    }
  }

  private buildExportNo(): string {
    const date: Date = new Date(Date.now() + 8 * 60 * 60 * 1000);
    const stamp: string = date.toISOString().replace(/[-:T]/gu, '').slice(0, 14);
    return `EXP-${stamp}-${randomUUID().slice(0, 6).toUpperCase()}`;
  }

  private toExportView(record: BaseRecord): BaseExportView {
    const statusText: string = this.toText(record.fields['状态']);
    const status: BaseExportStatus = ['CREATING', 'COMPLETED', 'FAILED', 'DELETED'].includes(statusText)
      ? statusText as BaseExportStatus
      : 'FAILED';
    const formatText: string = this.toText(record.fields['导出样式']);
    const format: OperationsOrderExportFormat = formatText === 'LOGISTICS' ? 'LOGISTICS' : 'STANDARD';
    return {
      exportNo: this.toText(record.fields['导出编号']),
      format,
      status,
      actorName: this.toText(record.fields['导出管理员']),
      createdAt: this.toIsoDate(record.fields['导出时间']),
      completedAt: this.toNullableIsoDate(record.fields['完成时间']),
      deletedAt: this.toNullableIsoDate(record.fields['删除时间']),
      detailCount: this.toNumber(record.fields['明细数量']),
      attachmentCount: this.toNumber(record.fields['附件数量']),
      baseUrl: this.getBaseUrl(),
      message: this.toText(record.fields['说明']),
    };
  }

  private actionLabel(action: SupplyImportAction): string {
    if (action === 'OVERWRITE') return '覆盖';
    if (action === 'APPEND') return '追加';
    return '新增';
  }

  private toText(value: unknown): string {
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    if (Array.isArray(value)) return value.map((item: unknown) => this.toText(item)).join('');
    if (value && typeof value === 'object' && 'text' in value) {
      return String((value as { text?: unknown }).text ?? '');
    }
    return String(value ?? '');
  }

  private toNumber(value: unknown): number {
    const parsed: number = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private toIsoDate(value: unknown): string {
    const date: Date = new Date(Number(value));
    return Number.isNaN(date.getTime()) ? new Date(0).toISOString() : date.toISOString();
  }

  private toNullableIsoDate(value: unknown): string | null {
    if (value === null || value === undefined || value === '') return null;
    const date: Date = new Date(Number(value));
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  private errorStack(error: unknown): string {
    return error instanceof Error ? error.stack ?? error.message : String(error);
  }
}
