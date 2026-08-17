import * as XLSX from 'xlsx';

import type { OperationsOrderExportFormat } from '@shared/api.interface';

const BEIJING_TIME_OFFSET_MS = 8 * 60 * 60 * 1000;

export const formatBeijingDateTime = (isoDateTime: string): string => {
  const instant: Date = new Date(isoDateTime);
  if (Number.isNaN(instant.getTime())) return '';
  return new Date(instant.getTime() + BEIJING_TIME_OFFSET_MS)
    .toISOString()
    .replace('T', ' ')
    .slice(0, 19);
};

export interface PurchaseExportLine {
  orderNo: string;
  statusLabel: string;
  createdAt: string;
  buyerName: string;
  recipientName: string;
  mobile: string;
  province: string;
  city: string;
  district: string;
  addressDetail: string;
  shippingInfoCompleted: boolean;
  paymentTime: string;
  attachmentText: string;
  attachmentUrl: string;
  skuCode: string;
  batchCode: string;
  productionDate: string;
  productName: string;
  specification: string;
  category: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  shippingFee: number;
  payableAmount: number;
  confirmerName: string;
  attachments: PurchaseExportAttachment[];
}

export interface PurchaseExportAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  url: string;
  createdAt: string;
}

export type PurchaseExportCell = string | number;
export type PurchaseExportRecord = Record<string, PurchaseExportCell>;

export const standardHeaders = [
  '订单号', '订单状态', '业务员', '下单时间', '员工姓名', '收货人', '手机号码',
  '省份', '城市', '区县', '详细地址', '付款附件', '商品编码', '生产批次',
  '生产日期', '商品名称', '规格', '类别', '数量', '单价', '商品小计',
  '订单邮费', '订单应付金额',
] as const;

export const getExportLinesForFormat = (
  format: OperationsOrderExportFormat,
  lines: PurchaseExportLine[],
): PurchaseExportLine[] => format === 'LOGISTICS'
  ? lines.filter((line: PurchaseExportLine) => line.shippingInfoCompleted)
  : lines;

export const buildOperationsExportRecords = (
  format: OperationsOrderExportFormat,
  lines: PurchaseExportLine[],
): PurchaseExportRecord[] => {
  const exportLines: PurchaseExportLine[] = getExportLinesForFormat(format, lines);
  if (format === 'LOGISTICS') {
    return exportLines.map((line: PurchaseExportLine) => ({
      线上订单号: line.orderNo,
      下单时间: line.createdAt,
      '买家帐号（必填）': line.buyerName,
      收款账号: '',
      支付单号: '',
      付款方式: '',
      '付款时间（不填写订单导入后为待支付状态）': line.paymentTime,
      卖家备注: '爱碧生员工内购',
      买家留言: '',
      运费: line.shippingFee,
      应付金额: line.payableAmount,
      '收货人姓名（必填）': line.recipientName,
      '手机（必填）': line.mobile,
      固话: '',
      '省份（必填）': line.province,
      '城市（必填）': line.city,
      '区县（必填）': line.district,
      '地址（必填）': line.addressDetail,
      邮编: '',
      线上商品编码: line.skuCode,
      '商品编码（必填）': `${line.skuCode}*${line.quantity}`,
      商品名称: line.productName,
      颜色及规格: line.specification,
      '数量（必填）': line.quantity,
      '商品单价（必填）': line.unitPrice,
      是否赠品: line.unitPrice === 0 ? '是' : '否',
      单位用量: '',
      生产批次: line.batchCode,
      生产日期: line.productionDate,
      快递公司: '',
      快递单号: '',
      发货时间: '',
      状态: line.statusLabel,
      业务员: line.confirmerName,
      '便签|线下备注': line.attachmentText,
      店铺名称: '爱碧生员工内购',
      计划发货时间: '',
    }));
  }
  return exportLines.map((line: PurchaseExportLine) => ({
    订单号: line.orderNo,
    订单状态: line.statusLabel,
    业务员: line.confirmerName,
    下单时间: line.createdAt,
    员工姓名: line.buyerName,
    收货人: line.recipientName || '待登记',
    手机号码: line.mobile,
    省份: line.province,
    城市: line.city,
    区县: line.district,
    详细地址: line.addressDetail,
    付款附件: line.attachmentText,
    商品编码: line.skuCode,
    生产批次: line.batchCode,
    生产日期: line.productionDate,
    商品名称: line.productName,
    规格: line.specification,
    类别: line.category,
    数量: line.quantity,
    单价: line.unitPrice,
    商品小计: line.subtotal,
    订单邮费: line.shippingFee,
    订单应付金额: line.payableAmount,
  }));
};

export const logisticsHeaders = [
  '线上订单号',
  '下单时间',
  '买家帐号（必填）',
  '收款账号',
  '支付单号',
  '付款方式',
  '付款时间（不填写订单导入后为待支付状态）',
  '卖家备注',
  '买家留言',
  '运费',
  '应付金额',
  '收货人姓名（必填）',
  '手机（必填）',
  '固话',
  '省份（必填）',
  '城市（必填）',
  '区县（必填）',
  '地址（必填）',
  '邮编',
  '线上商品编码',
  '商品编码（必填）',
  '商品名称',
  '颜色及规格',
  '数量（必填）',
  '商品单价（必填）',
  '是否赠品',
  '单位用量',
  '生产批次',
  '生产日期',
  '快递公司',
  '快递单号',
  '发货时间',
  '状态',
  '业务员',
  '便签|线下备注',
  '店铺名称',
  '计划发货时间',
] as const;

const attachHyperlinks = (
  worksheet: XLSX.WorkSheet,
  rows: PurchaseExportLine[],
  columnIndex: number,
): void => {
  rows.forEach((row: PurchaseExportLine, index: number) => {
    if (!row.attachmentUrl) return;
    const address: string = XLSX.utils.encode_cell({ r: index + 1, c: columnIndex });
    if (!worksheet[address]) return;
    worksheet[address].l = { Target: row.attachmentUrl, Tooltip: '打开付款附件' };
    worksheet[address].s = { alignment: { wrapText: true, vertical: 'top' } };
  });
};

const buildStandardWorksheet = (lines: PurchaseExportLine[]): XLSX.WorkSheet => {
  const records: PurchaseExportRecord[] = buildOperationsExportRecords('STANDARD', lines);
  const data: Array<Array<string | number>> = [
    [...standardHeaders],
    ...records.map((record: PurchaseExportRecord) => (
      standardHeaders.map((header: string) => record[header] ?? '')
    )),
  ];
  const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(data);
  worksheet['!cols'] = [
    { wch: 28 }, { wch: 12 }, { wch: 16 }, { wch: 20 }, { wch: 12 },
    { wch: 12 }, { wch: 16 }, { wch: 10 }, { wch: 12 }, { wch: 12 },
    { wch: 36 }, { wch: 45 }, { wch: 18 }, { wch: 22 }, { wch: 14 },
    { wch: 42 }, { wch: 18 }, { wch: 10 }, { wch: 8 }, { wch: 10 },
    { wch: 12 }, { wch: 12 }, { wch: 14 },
  ];
  attachHyperlinks(worksheet, lines, 11);
  return worksheet;
};

const buildLogisticsWorksheet = (lines: PurchaseExportLine[]): XLSX.WorkSheet => {
  const shippableLines: PurchaseExportLine[] = getExportLinesForFormat('LOGISTICS', lines);
  const records: PurchaseExportRecord[] = buildOperationsExportRecords('LOGISTICS', lines);
  const data: Array<Array<string | number>> = [
    [...logisticsHeaders],
    ...records.map((record: PurchaseExportRecord) => (
      logisticsHeaders.map((header: string) => record[header] ?? '')
    )),
  ];
  const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(data);
  worksheet['!cols'] = logisticsHeaders.map((header: string, index: number) => {
    if ([0, 1, 6, 17, 21, 34].includes(index)) return { wch: 28 };
    if ([2, 7, 8, 22, 32, 33, 35].includes(index)) return { wch: 18 };
    return { wch: Math.max(12, Math.min(22, header.length + 4)) };
  });
  attachHyperlinks(worksheet, shippableLines, 34);
  return worksheet;
};

export const buildOperationsOrdersWorkbook = (
  format: OperationsOrderExportFormat,
  lines: PurchaseExportLine[],
): Buffer => {
  const worksheet: XLSX.WorkSheet = format === 'LOGISTICS'
    ? buildLogisticsWorksheet(lines)
    : buildStandardWorksheet(lines);
  const workbook: XLSX.WorkBook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, format === 'LOGISTICS' ? '订单信息' : '供货订单');
  return Buffer.from(XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' }));
};
