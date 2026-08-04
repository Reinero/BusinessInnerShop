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

const getCatalog = async () => {
  const result = await request('/catalog');
  assert.equal(result.status, 200, '商品目录接口应成功');
  return result.data;
};

const findSku = (catalog, skuCode) => {
  const product = catalog.products.find((item) => item.skuCode === skuCode);
  assert.ok(product, `应存在 SKU ${skuCode}`);
  return product;
};

const postOrder = (idempotencyKey, items) => request('/orders', {
  method: 'POST',
  body: JSON.stringify({ idempotencyKey, items }),
});

const cancelOrder = (orderId, idempotencyKey) => request(`/orders/${orderId}/cancel`, {
  method: 'POST',
  body: JSON.stringify({ action: 'CANCEL', idempotencyKey }),
});

const run = async () => {
  const initialCatalog = await getCatalog();
  const shampoo = findSku(initialCatalog, 'B001-000');
  const cleanser = findSku(initialCatalog, 'B006-000');
  const limited = findSku(initialCatalog, 'B002-000');

  const idempotencyKey = `idem_${Date.now()}`;
  const identicalRequests = Array.from({ length: 10 }, () => postOrder(idempotencyKey, [
    { productId: shampoo.id, quantity: 1 },
    { productId: cleanser.id, quantity: 1 },
  ]));
  const idempotentResults = await Promise.all(identicalRequests);
  assert.ok(
    idempotentResults.every((result) => result.status === 201),
    `幂等并发请求应全部成功：${JSON.stringify(idempotentResults.map((result) => ({
      status: result.status,
      message: result.data?.error?.message,
    })))}`,
  );
  const idempotentOrderIds = new Set(idempotentResults.map((result) => result.data.order.id));
  assert.equal(idempotentOrderIds.size, 1, '相同幂等键只能生成一个订单');
  const idempotentOrderId = idempotentResults[0].data.order.id;

  const cancelKey = `cancel_${Date.now()}`;
  const cancelResults = await Promise.all(
    Array.from({ length: 10 }, () => cancelOrder(idempotentOrderId, cancelKey)),
  );
  assert.ok(cancelResults.every((result) => result.status === 201), '重复取消应幂等成功');
  assert.ok(
    cancelResults.every((result) => result.data.order.status === 'CANCELLED'),
    '重复取消后订单应保持已取消',
  );

  const oversellPrefix = `race_${Date.now()}`;
  const oversellResults = await Promise.all(
    Array.from({ length: 10 }, (_, index) => postOrder(`${oversellPrefix}_${index}`, [
      { productId: limited.id, quantity: limited.availableQty },
    ])),
  );
  const oversellSuccesses = oversellResults.filter((result) => result.status === 201);
  const oversellConflicts = oversellResults.filter((result) => result.status === 409);
  assert.equal(oversellSuccesses.length, 1, '并发抢购只能有一个订单成功');
  assert.equal(oversellConflicts.length, 9, '其余并发抢购应返回库存冲突');

  const oversellOrderId = oversellSuccesses[0].data.order.id;
  const afterOversellCatalog = await getCatalog();
  const afterOversellLimited = findSku(afterOversellCatalog, 'B002-000');
  assert.equal(afterOversellLimited.availableQty, 0, '抢购成功后库存应精确归零');

  const beforeAtomicShampoo = findSku(afterOversellCatalog, 'B001-000').availableQty;
  const atomicFailure = await postOrder(`atomic_${Date.now()}`, [
    { productId: limited.id, quantity: 1 },
    { productId: shampoo.id, quantity: 1 },
  ]);
  assert.equal(atomicFailure.status, 409, '任一商品库存不足时整单应失败');
  const afterAtomicCatalog = await getCatalog();
  const afterAtomicShampoo = findSku(afterAtomicCatalog, 'B001-000').availableQty;
  assert.equal(afterAtomicShampoo, beforeAtomicShampoo, '整单失败不得扣减其他商品库存');

  const cleanup = await cancelOrder(oversellOrderId, `cleanup_${Date.now()}`);
  assert.equal(cleanup.status, 201, '并发测试订单应可取消回补');
  const finalCatalog = await getCatalog();
  const restoredLimited = findSku(finalCatalog, 'B002-000');
  assert.equal(restoredLimited.availableQty, limited.availableQty, '取消后库存应完整恢复');

  process.stdout.write(JSON.stringify({
    idempotencyRequests: idempotentResults.length,
    uniqueOrdersForSameKey: idempotentOrderIds.size,
    repeatedCancels: cancelResults.length,
    oversellSuccesses: oversellSuccesses.length,
    oversellConflicts: oversellConflicts.length,
    atomicFailureStatus: atomicFailure.status,
    restoredLimitedStock: restoredLimited.availableQty,
  }) + '\n');
};

run().catch((error) => {
  process.stderr.write(`${error.stack || error.message || String(error)}\n`);
  process.exit(1);
});
