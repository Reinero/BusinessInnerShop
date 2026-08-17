import {
  buildFeishuPaymentAttachmentFields,
  buildFeishuPaymentAttachmentRecord,
  buildOrderExportFingerprint,
} from '../../server/modules/purchase/feishu-base-sync.service';
import type { PurchaseExportLine } from '../../server/modules/purchase/purchase-export';

describe('buildFeishuPaymentAttachmentFields', () => {
  it('使用附件字段名写入付款凭证，避免把字段 ID 误作字段名', () => {
    const fields: Record<string, unknown> = buildFeishuPaymentAttachmentFields('box_test_token');

    expect(fields).toEqual({
      付款凭证: [{ file_token: 'box_test_token' }],
    });
    expect(fields).not.toHaveProperty('fldvjx8GGs');
  });

  it('上传完成后一次性构造可批量写入的附件记录', () => {
    const fields: Record<string, unknown> = buildFeishuPaymentAttachmentRecord(
      'EXP-TEST',
      {
        orderNo: 'EMP-001',
        buyerName: '测试员工',
        file: {
          id: 'attachment-1',
          fileName: '付款截图.png',
          mimeType: 'image/png',
          fileSize: 1024,
          url: 'https://example.com/payment.png',
          createdAt: '2026-08-17T12:00:00.000Z',
        },
      },
      'box_test_token',
    );

    expect(fields).toEqual({
      凭证编号: 'EXP-TEST-attachment-1',
      导出编号: 'EXP-TEST',
      订单号: 'EMP-001',
      员工姓名: '测试员工',
      文件名: '付款截图.png',
      文件类型: 'image/png',
      上传时间: 1786968000000,
      付款凭证: [{ file_token: 'box_test_token' }],
    });
  });

  it('忽略临时签名链接生成稳定的数据指纹', () => {
    const baseLine: PurchaseExportLine = {
      orderNo: 'EMP-001',
      statusLabel: '待配货',
      createdAt: '2026-08-17 20:00:00',
      buyerName: '测试员工',
      recipientName: '收货人',
      mobile: '13800138000',
      province: '广东省',
      city: '广州市',
      district: '白云区',
      addressDetail: '测试地址',
      shippingInfoCompleted: true,
      paymentTime: '2026-08-17 20:01:00',
      attachmentText: '付款截图.png: https://signed.example.com/old',
      attachmentUrl: 'https://signed.example.com/old',
      skuCode: 'SKU-001',
      batchCode: 'BATCH-001',
      productionDate: '2026-08-01',
      productName: '测试商品',
      specification: '100ml',
      category: '正装',
      quantity: 1,
      unitPrice: 15,
      subtotal: 15,
      shippingFee: 5,
      payableAmount: 20,
      confirmerName: '确认管理员',
      attachments: [{
        id: 'attachment-1',
        fileName: '付款截图.png',
        mimeType: 'image/png',
        fileSize: 1024,
        url: 'https://signed.example.com/old',
        createdAt: '2026-08-17T12:01:00.000Z',
      }],
    };
    const refreshedLine: PurchaseExportLine = {
      ...baseLine,
      attachmentText: '付款截图.png: https://signed.example.com/new',
      attachmentUrl: 'https://signed.example.com/new',
      attachments: baseLine.attachments.map((file) => ({
        ...file,
        url: 'https://signed.example.com/new',
      })),
    };

    expect(buildOrderExportFingerprint('LOGISTICS', '管理员', [baseLine]))
      .toBe(buildOrderExportFingerprint('LOGISTICS', '管理员', [refreshedLine]));
    expect(buildOrderExportFingerprint('STANDARD', '管理员', [baseLine]))
      .not.toBe(buildOrderExportFingerprint('LOGISTICS', '管理员', [baseLine]));
  });
});
