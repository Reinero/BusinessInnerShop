const fs = require('node:fs');
const path = require('node:path');
const XLSX = require('xlsx');

const projectRoot = path.resolve(__dirname, '..');
const sourcePath = path.join(projectRoot, 'inventory-source.xlsx');
const outputPath = path.join(projectRoot, 'migrations', '002_inventory_seed.sql');

const workbook = XLSX.readFile(sourcePath, { cellDates: true });
const worksheet = workbook.Sheets['低价内购明细表'];
if (!worksheet) {
  throw new Error('未找到工作表：低价内购明细表');
}

const rows = XLSX.utils.sheet_to_json(worksheet, {
  header: 1,
  defval: null,
  raw: true,
});

const quote = (value) => `'${String(value ?? '').replace(/'/g, "''")}'`;

const toIsoDate = (value) => {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) throw new Error(`无法解析 Excel 日期序号：${value}`);
    return [parsed.y, String(parsed.m).padStart(2, '0'), String(parsed.d).padStart(2, '0')].join('-');
  }
  const text = String(value).trim();
  if (/^\d{5}(?:\.\d+)?$/.test(text)) return toIsoDate(Number(text));
  const matched = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (!matched) throw new Error(`无法解析日期：${text}`);
  return [matched[1], matched[2].padStart(2, '0'), matched[3].padStart(2, '0')].join('-');
};

const products = new Map();
const batches = [];

for (let rowIndex = 3; rowIndex < rows.length; rowIndex += 1) {
  const row = rows[rowIndex];
  const skuCode = String(row[0] ?? '').trim();
  if (!skuCode) continue;

  const product = {
    skuCode,
    barcode: String(row[1] ?? '').trim(),
    styleCode: String(row[2] ?? '').trim(),
    name: String(row[3] ?? '').trim(),
    specification: String(row[4] ?? '').trim(),
    category: String(row[8] ?? '').trim(),
    priceCents: Math.round(Number(row[9]) * 100),
  };
  const previous = products.get(skuCode);
  if (previous && JSON.stringify(previous) !== JSON.stringify(product)) {
    throw new Error(`同一 SKU 的商品主数据不一致：${skuCode}`);
  }
  products.set(skuCode, product);

  const quantity = Number(row[5]);
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error(`库存数量无效：Excel 第 ${rowIndex + 1} 行`);
  }
  batches.push({
    skuCode,
    sourceRow: rowIndex + 1,
    batchCode: `SRC-${String(rowIndex + 1).padStart(4, '0')}`,
    productionDate: toIsoDate(row[6]),
    expiryDate: toIsoDate(row[7]),
    quantity,
  });
}

const lines = [
  'BEGIN;',
  '',
  'INSERT INTO purchase_settings(id)',
  'VALUES (1)',
  'ON CONFLICT (id) DO NOTHING;',
  '',
  '-- 商品主数据：同一 SKU 多批次只生成一条商品记录。',
];

for (const product of products.values()) {
  lines.push(
    'INSERT INTO products(',
    '  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample',
    ') VALUES (',
    `  ${quote(product.skuCode)}, ${quote(product.barcode)}, ${quote(product.styleCode)},`,
    `  ${quote(product.name)}, ${quote(product.specification)}, ${quote(product.category)},`,
    `  ${product.priceCents}, ${product.category === '小样' ? 'true' : 'false'}`,
    ')',
    'ON CONFLICT (sku_code) DO UPDATE SET',
    '  barcode = EXCLUDED.barcode,',
    '  style_code = EXCLUDED.style_code,',
    '  name = EXCLUDED.name,',
    '  specification = EXCLUDED.specification,',
    '  category = EXCLUDED.category,',
    '  price_cents = EXCLUDED.price_cents,',
    '  is_sample = EXCLUDED.is_sample,',
    '  updated_at = CURRENT_TIMESTAMP;',
  );
}

lines.push('', '-- 批次库存：按原 Excel 行号生成稳定批次键，重复执行不会覆盖交易后库存。');
for (const batch of batches) {
  const productionDate = batch.productionDate ? quote(batch.productionDate) : 'NULL';
  const expiryDate = batch.expiryDate ? quote(batch.expiryDate) : 'NULL';
  lines.push(
    'INSERT INTO inventory_batches(',
    '  product_id, batch_code, source_row, production_date, expiry_date,',
    '  initial_qty, available_qty, reserved_qty, sold_qty',
    ')',
    `SELECT id, ${quote(batch.batchCode)}, ${batch.sourceRow}, ${productionDate}, ${expiryDate},`,
    `  ${batch.quantity}, ${batch.quantity}, 0, 0`,
    `FROM products WHERE sku_code = ${quote(batch.skuCode)}`,
    'ON CONFLICT (source_row) DO NOTHING;',
  );
}

lines.push('', 'COMMIT;', '');
fs.writeFileSync(outputPath, lines.join('\n'), 'utf8');

process.stdout.write(
  JSON.stringify({
    products: products.size,
    batches: batches.length,
    totalQuantity: batches.reduce((sum, batch) => sum + batch.quantity, 0),
    outputPath,
  }) + '\n',
);
