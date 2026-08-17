import { buildFeishuPaymentAttachmentFields } from '../../server/modules/purchase/feishu-base-sync.service';

describe('buildFeishuPaymentAttachmentFields', () => {
  it('使用附件字段名写入付款凭证，避免把字段 ID 误作字段名', () => {
    const fields: Record<string, unknown> = buildFeishuPaymentAttachmentFields('box_test_token');

    expect(fields).toEqual({
      付款凭证: [{ file_token: 'box_test_token' }],
    });
    expect(fields).not.toHaveProperty('fldvjx8GGs');
  });
});
