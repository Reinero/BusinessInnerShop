const assert = require('node:assert/strict');

const baseUrl = 'http://localhost:8080/app/app_17bff1gtapr/api/purchase';
const headers = {
  Cookie: 'suda-csrf-token=acceptance-test',
  'X-Suda-Csrf-Token': 'acceptance-test',
  'Content-Type': 'application/json',
};

const request = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers || {}) },
  });
  const data = await response.json();
  return { status: response.status, data };
};

const run = async () => {
  const catalog = await request('/catalog');
  assert.equal(catalog.status, 200);
  const regularProducts = catalog.data.products
    .filter((item) => !item.isSample && item.availableQty > 0)
    .slice(0, 2);
  assert.equal(regularProducts.length, 2, '至少需要两个有库存正装');

  const created = await request('/orders', {
    method: 'POST',
    body: JSON.stringify({
      idempotencyKey: `shipping_${Date.now()}`,
      items: regularProducts.map((item) => ({ productId: item.id, quantity: 1 })),
    }),
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.equal(created.data.order.shippingInfo, null);
  const orderId = created.data.order.id;

  const shipping = {
    recipientName: '地址验收用户',
    mobile: '13800138000',
    province: '广东省',
    city: '广州市',
    district: '天河区',
    addressDetail: '验收大道 8 号测试大厦 101',
  };
  const updated = await request(`/orders/${orderId}/shipping`, {
    method: 'PUT',
    body: JSON.stringify(shipping),
  });
  assert.equal(updated.status, 200, JSON.stringify(updated.data));
  assert.deepEqual(
    Object.fromEntries(Object.keys(shipping).map((key) => [key, updated.data.order.shippingInfo[key]])),
    shipping,
  );

  const fetched = await request(`/orders/${orderId}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.data.shippingInfo.mobile, shipping.mobile);

  const cancelled = await request(`/orders/${orderId}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ action: 'CANCEL', idempotencyKey: `cleanup_${Date.now()}` }),
  });
  assert.equal(cancelled.status, 201, JSON.stringify(cancelled.data));
  assert.equal(cancelled.data.order.status, 'CANCELLED');

  process.stdout.write(JSON.stringify({
    orderId,
    shippingRegistered: true,
    finalStatus: cancelled.data.order.status,
  }) + '\n');
};

run().catch((error) => {
  process.stderr.write(`${error.stack || error.message || String(error)}\n`);
  process.exit(1);
});
