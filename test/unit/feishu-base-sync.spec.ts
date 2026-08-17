import {
  buildFeishuPaymentAttachmentFields,
  buildFeishuPaymentAttachmentRecord,
} from '../../server/modules/purchase/feishu-base-sync.service';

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
      导出编号: 'EXP-TEST',
      订单号: 'EMP-001',
      员工姓名: '测试员工',
      文件名: '付款截图.png',
      文件类型: 'image/png',
      上传时间: 1786968000000,
      付款凭证: [{ file_token: 'box_test_token' }],
    });
  });
});
