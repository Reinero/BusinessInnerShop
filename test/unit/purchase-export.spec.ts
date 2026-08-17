import * as XLSX from 'xlsx';

import {
  buildOperationsOrdersWorkbook,
  buildOperationsExportRecords,
  formatBeijingDateTime,
  logisticsHeaders,
  type PurchaseExportLine,
} from '../../server/modules/purchase/purchase-export';

const confirmedLine: PurchaseExportLine = {
  orderNo: 'EMP-20260811-001',
  statusLabel: '待配货',
  createdAt: formatBeijingDateTime('2026-08-11T06:20:30.000Z'),
  buyerName: '内购员工',
  recipientName: '收货人',
  mobile: '13800138000',
  province: '广东省',
  city: '广州市',
  district: '白云区',
  addressDetail: '测试路 1 号',
  shippingInfoCompleted: true,
  paymentTime: formatBeijingDateTime('2026-08-11T06:22:30.000Z'),
  attachmentText: '付款截图.png: https://example.com/payment.png',
  attachmentUrl: 'https://example.com/payment.png',
  skuCode: 'SKU-001',
  batchCode: 'BATCH-202608',
  productionDate: '2026-08-01',
  productName: '测试商品',
  specification: '100ml',
  category: '正装',
  quantity: 2,
  unitPrice: 15,
  subtotal: 30,
  shippingFee: 5,
  payableAmount: 35,
  confirmerName: '确认管理员',
  attachments: [{
    id: 'attachment-1',
    fileName: '付款截图.png',
    mimeType: 'image/png',
    fileSize: 1024,
    url: 'https://example.com/payment.png',
    createdAt: '2026-08-11T06:22:30.000Z',
  }],
};

const readRows = (buffer: Buffer): unknown[][] => {
  const workbook: XLSX.WorkBook = XLSX.read(buffer, { type: 'buffer' });
  const worksheet: XLSX.WorkSheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: '' });
};

describe('buildOperationsOrdersWorkbook', () => {
  it('将 UTC 时间转换为北京时间，并正确处理跨日', () => {
    expect(formatBeijingDateTime('2026-08-11T06:25:07.000Z'))
      .toBe('2026-08-11 14:25:07');
    expect(formatBeijingDateTime('2026-08-11T18:30:00.000Z'))
      .toBe('2026-08-12 02:30:00');
  });

  it('输出标准格式的生产批次、生产日期和确认管理员', () => {
    const rows: unknown[][] = readRows(buildOperationsOrdersWorkbook('STANDARD', [confirmedLine]));

    expect(rows[0]).toContain('生产批次');
    expect(rows[0]).toContain('生产日期');
    expect(rows[1][2]).toBe('确认管理员');
    expect(rows[1][3]).toBe('2026-08-11 14:20:30');
    expect(rows[1][13]).toBe('BATCH-202608');
    expect(rows[1][14]).toBe('2026-08-01');
  });

  it('输出与供应链模板一致的 37 列，并且业务员只取确认管理员', () => {
    const rows: unknown[][] = readRows(buildOperationsOrdersWorkbook('LOGISTICS', [
      confirmedLine,
      { ...confirmedLine, orderNo: 'EMP-20260811-002', confirmerName: '' },
    ]));

    expect(rows[0]).toEqual(logisticsHeaders);
    expect(rows[0]).toHaveLength(37);
    expect(rows[1][27]).toBe('BATCH-202608');
    expect(rows[1][28]).toBe('2026-08-01');
    expect(rows[1][1]).toBe('2026-08-11 14:20:30');
    expect(rows[1][6]).toBe('2026-08-11 14:22:30');
    expect(rows[1][33]).toBe('确认管理员');
    expect(rows[2][33]).toBe('');
  });

  it('供应链格式不导出尚未登记收货信息的订单', () => {
    const rows: unknown[][] = readRows(buildOperationsOrdersWorkbook('LOGISTICS', [
      { ...confirmedLine, shippingInfoCompleted: false },
    ]));

    expect(rows).toHaveLength(1);
  });

  it('Base 记录映射与本地物流格式保持同一列结构', () => {
    const records = buildOperationsExportRecords('LOGISTICS', [confirmedLine]);

    expect(Object.keys(records[0])).toEqual([...logisticsHeaders]);
    expect(records[0]['生产批次']).toBe('BATCH-202608');
    expect(records[0]['生产日期']).toBe('2026-08-01');
    expect(records[0]['业务员']).toBe('确认管理员');
  });
});
