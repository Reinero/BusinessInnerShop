BEGIN;

INSERT INTO purchase_settings(id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- 商品主数据：同一 SKU 多批次只生成一条商品记录。
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N04-023', '8886477212014', '8886477212014',
  '(NING)水杨酸焕采精华液(10ml)', '10ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E04-021', '8886477211659', '8886477211659',
  '(EXPRESSIONS)舒润头皮护理洗发水(50ml)', '50ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E04-032', '8886477213875', '8886477213875',
  '(EXPRESSIONS)植萃舒缓芦荟胶(30g)', '30g', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-069', '8886477211284', '8886477211284',
  '(EXPRESSIONS)薰衣草按摩精油(15ml)', '15ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-084-a', '8886477213042', '8886477213042',
  '(EXPRESSIONS)水润透亮面膜(25ml)升级版', '25ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N005-X002', '8886477213455', '8886477213455',
  '(NING DERMOLOGIE)光感润白淡斑精华液(10ml)升级版', '10ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N009-X000', '8886477213325', '8886477213325',
  '(NING DERMOLOGIE)冰川净澈清洁泥膜(20g)', '20g', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E003-X000', '8886477214421', '8886477214421',
  '(EXPRESSIONS)亮白淡斑面霜(15g)', '15g/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E001-X000', '8886477214407', '8886477214407',
  '(EXPRESSIONS)韵诗盈丽丰胸霜(15g)', '15g/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N034-X000', '8886477214179', '8886477214179',
  '(NING DERMOLOGIE)净痘焕肤面膜(28ml)', '28ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N002-X000', '8886477214353', '8886477214353',
  '(NING DERMOLOGIE)清盈水润身体防晒霜SPF50 PA+++(15g)', '15g/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N04-009', '8886477211970', '8886477211970',
  '(NING)紧致修护眼霜(10g)', '10g', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV002-X000', '8886477214384', '8886477214384',
  '(DEVIANCE)丝滑美肤身体脱毛膏(60g)', '60g/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N04-039', '8886477214346', '8886477214346',
  '(NING DERMOLOGIE)莹润焕白淡斑霜(15g)', '15g/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E04-015', '8886477211826', '8886477211826',
  '(EXPRESSIONS)清透润颜防晒霜SPF50 PA+++(10g)', '10g', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E04-010', '8886477211765', '8886477211765',
  '(EXPRESSIONS)净润焕亮清洁泥膜(20g)', '20g', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N005-X001', '8886477214315', '8886477214315',
  '(NING DERMOLOGIE)光感润白淡斑精华液(15ml)', '15ml/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E04-016', '8886477211758', '8886477211758',
  '(EXPRESSIONS)清脂粒舒缓眼霜(10g)', '10g', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N04-001-a', '8886477213301', '8886477213301',
  '(NING DERMOLOGIE)氨基酸净透焕亮洁颜蜜(20ml)', '20ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV003-X000', '8886477214391', '8886477214391',
  '(DEVIANCE)水润倍护身体防晒霜SPF50 PA+++(15g)', '15g/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-042-a', '8886477212861', '8886477212861',
  '(NING)玻尿酸水光保湿面膜(25ml)23B2', '25ml/片', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N04-013-a', '8886477213530', '8886477213530',
  '(NING DERMOLOGIE)视黄醇淡纹紧致精华液(10ml)', '10ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV009-X000', '8886477215015', '8886477215015',
  '(DEVIANCE)透亮身体素颜霜(20g)', '20g', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N04-024-a', '8886477213516', '8886477213516',
  '(NING DERMOLOGIE)维C抗氧亮白精华液(10ml)', '10ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV001-X000', '8886477214377', '8886477214377',
  '(DEVIANCE)净透控油洁面乳(20g)', '20g/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-067', '8886477211161', '8886477211161',
  '(EXPRESSIONS)氨基酸洁净洗面奶(20g)', '20g/支', '正装',
  100, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV012-X000', '8886477215206', '8886477215206',
  '(DEVIANCE)美白焕肤香氛沐浴露(50ml)', '50ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV011-X000', '8886477215046', '8886477215046',
  '(DEVIANCE)头皮净澈洗发水(50ml)', '50ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E04-011', '8886477212274', '8886477212274',
  '(EXPRESSIONS)静谧花园焕亮身体乳(50g)23A1', '50g', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N007-X000', '8886477214322', '8886477214322',
  '(NING DERMOLOGIE)紧致亮眸眼部精华霜(15g)', '15g/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV007-X000', '8886477215022', '8886477215022',
  '(DEVIANCE)氨基酸净透亮白洁面乳(20ml)', '20ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N040-X000', '8886477215879', '8886477215879',
  '(NING DERMOLOGIE)虾青素双抗发光面贴膜(30ml)', '30ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N035-X000', '8886477213738', '8886477213738',
  '(NING DERMOLOGIE)光感润白淡斑面膜(28ml)', '', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N04-032', '8886477213097', '8886477213097',
  '(NING)熬夜焕颜发光面膜(20g)', '20g/支', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N04-034-a', '8886477213103', '8886477213103',
  '(NING)塑颜紧致发光精华水(30ml)23A1', '30ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'B002-X000', '8886477216319', '8886477216319',
  '(BORN2FLY)男士控油净肤舒爽沐浴露(50ml)', '50ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'B005-X000', '8886477215916', '8886477215916',
  '(BORN2FLY)男士耀白焕亮面膜(28ml)', '28ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'B006-X000', '8886477216302', '8886477216302',
  '(BORN2FLY)男士控油平衡洗面奶(20g)', '20g', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N058-X000', '8886477213790', '8886477213790',
  'NING法令纹贴', '10ml/对', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N037-X000', '8886477215268', '8886477215268',
  '(NING DERMOLOGIE)塑颜紧致发光精华水(30ml)', '30ml', '小样',
  100, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-035', '8886477211512', '8886477211512',
  '(NING)洁净焕肤去角质啫喱(200g)', '200ml', '正装',
  300, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-048', '8886477212830', '8886477212830',
  '(NING)冰川净澈清洁泥膜(110g)23C3', '110G/罐', '正装',
  300, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-010-a', '8886477211628', '8886477211628',
  '(NING)胶原紧致焕亮眼贴(60片/盒)升级版', '60片/盒', '正装',
  300, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E005-X000', '8886477214186', '8886477214186',
  '(EXPRESSIONS)舒润净澈脱毛套组(10g+10g)升级版', '10g+10g', '小样',
  300, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E04-030', '8886477212212', '8886477212212',
  '(EXPRESSIONS)温和纯净脱毛膏(60g)', '60g', '小样',
  300, true
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-040', '8886477210102', '8886477210102',
  '(EXPRESSIONS)氨基酸洁净洗面奶(120g)', '120g', '正装',
  300, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-049', '8886477213035', '8886477213035',
  '(NING)水杨酸控油祛痘面膜(100g)23A1', '100g/瓶', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'L001-001', '8886477218863', '8886477218863',
  '(LYUV)胶原蛋白果冻(15g*30)', '15g*30', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-085', '8886477213219', '8886477213219',
  '(EXPRESSIONS)美白焕亮精华水(120ml)', '120ml', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV01-016', '8886477214117', '8886477214117',
  '(DEVIANCE)丝滑美肤身体脱毛膏(110g)', '110/支', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-057', '8886477213851', '8886477213851',
  '(NING DERMOLOGIE)B5舒缓润颜精华液(30ml)', '30ml', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-058', '8886477210478', '8886477210478',
  '(EXPRESSIONS)清脂粒舒缓眼霜(30g)', '30ml', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-075-a', '8886477213059', '8886477213059',
  '(EXPRESSIONS)水润透亮面膜(25ml*10)升级版', '25ml*10', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-008', '8886477209939', '8886477209939',
  '(EXPRESSIONS)金榄温润脱毛膏(60ml+60ml)', '60ml+60ml', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N005-001', '8886477214216', '8886477214216',
  '(NING DERMOLOGIE)光感润白淡斑精华液(30ml)升级版', '30ml/瓶', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV004-000', '8886477214162', '8886477214162',
  '(DEVIANCE)植萃清洁私处护理液(150ml)', '150ml', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N005-000', '8886477213448', '8886477213448',
  '(NING DERMOLOGIE)光感润白淡斑精华液(30ml)', '30ml/瓶', '正装',
  500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-081', '8886477212373', '8886477212373',
  '(EXPRESSIONS)香氛美肌沐浴露(500ML)23A1', '500ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV01-011', '8886477213981', '8886477213981',
  '(DEVIANCE)清爽倍护防晒喷雾 SPF50 PA+++ (150ml)', '150ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV01-014', '8886477214032', '8886477214032',
  '(DEVIANCE)透亮身体素颜霜(200g)', '200g/瓶', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-073-a', '8886477222242', '8886477222242',
  '(EXPRESSIONS)温和纯净脱毛膏(150g)23B1', '150g', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV01-017', '8886477214087', '8886477214087',
  '(DEVIANCE)温润丝滑私处脱毛膏(200g)', '200g/支', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-066-a', '8886477210676', '8886477210676',
  '(EXPRESSIONS)颈部淡纹御龄霜(50g)升级版', '50g', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV01-015', '8886477214100', '8886477214100',
  '(DEVIANCE)水润倍护身体防晒霜SPF50 PA+++(80g)', '80g/瓶', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-058', '8886477213998', '8886477213998',
  '(NING DERMOLOGIE)轻透水感防晒喷雾SPF50 PA+++(150ml)', '150ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-056', '8886477213868', '8886477213868',
  '(NING DERMOLOGIE)B5舒缓润颜精华液(50ml)', '50ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-003-b', '8886477213547', '8886477213547',
  '(NING DERMOLOGIE)莹润焕白淡斑霜(30g)', '30g', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-054', '8886477210522', '8886477210522',
  '(EXPRESSIONS)净屑止痒香氛洗发水(500ml)', '500ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-055', '8886477210539', '8886477210539',
  '(EXPRESSIONS)柔顺润泽香氛洗发水(500ml)', '500ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-053', '8886477210515', '8886477210515',
  '(EXPRESSIONS)蓬松控油香氛洗发水(500ml)', '500ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N009-000', '8886477213318', '8886477213318',
  '(NING DERMOLOGIE)冰川净澈清洁泥膜(110g)', '110g', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-050', '8886477210454', '8886477210454',
  '(EXPRESSIONS)清透润颜防晒霜(50g)', '50g', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV01-013', '8886477214049', '8886477214049',
  '(DEVIANCE)水感光护防晒霜SPF50 PA+++(50g)', '50g', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E016-001', '8886477218443', '8886477218443',
  '(EXPRESSIONS WELLNESS)清脂粒舒缓眼霜(30g)(亚马逊版)', '30g', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-045', '8886477210218', '8886477210218',
  '(EXPRESSIONS)防脱滋养育发液(100ml)', '100ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV01-018', '8886477215091', '8886477215091',
  '(DEVIANCE)防脱固发洗发水(500ml)', '500ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'DEV01-019', '8886477214131', '8886477214131',
  '(DEVIANCE)头皮净澈洗发水(500ml)', '500ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-063', '8886477214278', '8886477214278',
  '(NING DERMOLOGIE)植萃修护净痘凝露(50g)(海外版)', '50g/瓶', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-087', '4570079713560', '4570079713560',
  '(EXPRESSIONS)爱碧生蓬松净澈丰盈洗发水(500ml)', '500ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-042-a', '8886477211222', '8886477211222',
  '(EXPRESSIONS)润养焕亮身体乳(300g)升级版', '300g', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N044-000', '8886477217088', '8886477217088',
  '(NING DERMOLOGIE)光感润白淡斑精华液(30ml)升级版①20241017', '30ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-061', '8886477213257', '8886477213257',
  '(NING DERMOLOGIE)氨基酸净透洁面乳(100g)', '100g', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N042-000', '8886477216005', '8886477216005',
  '(NING DERMOLOGIE)光感亮泽美白精华水(110ml)', '110ml', '正装',
  1000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-036', '8886477211505', '8886477211505',
  '(NING)清盈水润身体防晒霜SPF50 PA+++(80g)', '80g', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N002-000', '8886477213813', '8886477213813',
  '(NING DERMOLOGIE)清盈水润身体防晒霜SPF50 PA+++(80g)', '80g', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-051', '8886477213028', '8886477213028',
  '(NING)多维光护水感防晒乳SPF50+ PA+++(45g)23A1', '45g/瓶', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-060', '8886477213233', '8886477213233',
  '(NING)紧致修护眼霜(30g)23A1海外版', '30g', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-054', '8886477212984', '8886477212984',
  '(NING)玻尿酸水光保湿面膜(25ml*20片)', '25ml*20片', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E02-090', '8886477222228', '8886477222228',
  '(EXPRESSIONS)水润焕采素颜霜(50g)(海外版)', '50g/瓶', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-055', '8886477213844', '8886477213844',
  '(NING DERMOLOGIE)舒缓润护冰沙霜(110g)', '110g', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-052', '8886477213004', '8886477213004',
  '(NING)塑颜紧致发光面霜(50g)', '50g/瓶', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'B003-000', '8886477215930', '8886477215930',
  '(BORN2FLY)男士清新净爽私处护理液(240ml)', '240ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'B001-000', '8886477216135', '8886477216135',
  '(BORN2FLY)男士控油去屑劲爽洗发水(480ml)', '480ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'B006-000', '8886477216289', '8886477216289',
  '(BORN2FLY)男士控油平衡洗面奶(150g)', '150g', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'B002-000', '8886477216296', '8886477216296',
  '(BORN2FLY)男士控油净肤舒爽沐浴露(500ml)', '500ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N001-002', '8886477217903', '8886477217903',
  '(NING DERMOLOGIE)植萃修护净痘凝露(50g)', '50g', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'A002-000', '6970843350591', '6970843350591',
  '(爱碧生)薰衣草身体按摩精油(100ml)', '100ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'D006-000', '6975511438182', '6975511438182',
  '(黛雯丝)清爽去屑香氛洗发水(500ml)', '500ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'D005-000', '6975511438168', '6975511438168',
  '(黛雯丝)净透控油香氛洗发水(500ml)', '500ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'D007-000', '6975511438175', '6975511438175',
  '(黛雯丝)柔顺丝滑香氛洗发水(500ml)', '500ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'D004-000', '6905623023082', '6905623023082',
  '(黛雯丝)亮润柔顺香氛护发素(500ml)', '500ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'D003-000', '6905623023075', '6905623023075',
  '(黛雯丝)舒柔净澈香氛洗发水(500ml)', '500ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'D002-000', '6905623023068', '6905623023068',
  '(黛雯丝)去屑舒爽香氛洗发水(500ml)', '500ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'D001-000', '6905623023051', '6905623023051',
  '(黛雯丝)控油丰盈香氛洗发水(500ml)', '500ml', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N001-000', '8886477213585', '8886477213585',
  '(NING DERMOLOGIE)植萃修护净痘凝露(50g)国际版', '50g', '正装',
  1500, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-050', '8886477212991', '8886477212991',
  '(NING)熬夜焕颜发光面膜(100g)23A1', '100g/瓶', '正装',
  2000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'B005-000', '8886477215923', '8886477215923',
  '(BORN2FLY)男士耀白焕亮面膜(28ml*15)', '28ml*15', '正装',
  2000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N037-000', '8886477215251', '8886477215251',
  '(NING DERMOLOGIE)塑颜紧致发光精华水(120ml)', '120ml', '正装',
  2000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'N02-031-a', '8886477213295', '8886477213295',
  '(NING DERMOLOGIE)氨基酸净透焕亮洁颜蜜(200ml)23A1', '200ml', '正装',
  2000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E021-000', '8886477216951', '8886477216951',
  '(EXPRESSIONS)轻柔丝滑净透洗发水(480ml)', '480ml', '正装',
  2000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;
INSERT INTO products(
  sku_code, barcode, style_code, name, specification, category, price_cents, is_sample
) VALUES (
  'E024-000', '8886477216944', '8886477216944',
  '(EXPRESSIONS)头皮净爽轻盈洗发水(480ml)', '480ml', '正装',
  2000, false
)
ON CONFLICT (sku_code) DO UPDATE SET
  barcode = EXCLUDED.barcode,
  style_code = EXCLUDED.style_code,
  name = EXCLUDED.name,
  specification = EXCLUDED.specification,
  category = EXCLUDED.category,
  price_cents = EXCLUDED.price_cents,
  is_sample = EXCLUDED.is_sample,
  updated_at = CURRENT_TIMESTAMP;

-- 批次库存：按原 Excel 行号生成稳定批次键，重复执行不会覆盖交易后库存。
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0004', 4, '2024-01-20', '2027-01-19',
  181, 181, 0, 0
FROM products WHERE sku_code = 'N04-023'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0005', 5, '2024-01-22', '2027-01-21',
  1, 1, 0, 0
FROM products WHERE sku_code = 'E04-021'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0006', 6, '2024-02-14', '2027-02-13',
  106, 106, 0, 0
FROM products WHERE sku_code = 'E04-032'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0007', 7, '2024-02-25', '2027-02-24',
  36, 36, 0, 0
FROM products WHERE sku_code = 'E02-069'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0008', 8, '2024-02-28', '2027-02-27',
  22, 22, 0, 0
FROM products WHERE sku_code = 'E02-084-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0009', 9, '2024-02-28', '2027-02-27',
  6, 6, 0, 0
FROM products WHERE sku_code = 'N005-X002'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0010', 10, '2024-03-17', '2027-03-17',
  10, 10, 0, 0
FROM products WHERE sku_code = 'E02-084-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0011', 11, '2024-03-20', '2027-03-20',
  3, 3, 0, 0
FROM products WHERE sku_code = 'N009-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0012', 12, '2024-03-23', '2027-03-22',
  1, 1, 0, 0
FROM products WHERE sku_code = 'E02-069'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0013', 13, '2024-03-22', '2027-03-22',
  101, 101, 0, 0
FROM products WHERE sku_code = 'E003-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0014', 14, '2024-03-22', '2027-03-22',
  43, 43, 0, 0
FROM products WHERE sku_code = 'E001-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0015', 15, '2024-03-23', '2027-03-23',
  21, 21, 0, 0
FROM products WHERE sku_code = 'E02-069'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0016', 16, '2024-03-24', '2027-03-24',
  3, 3, 0, 0
FROM products WHERE sku_code = 'N034-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0017', 17, '2024-03-27', '2027-03-27',
  53, 53, 0, 0
FROM products WHERE sku_code = 'N002-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0018', 18, '2024-03-28', '2027-03-28',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N04-009'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0019', 19, '2024-03-30', '2027-03-29',
  3082, 3082, 0, 0
FROM products WHERE sku_code = 'DEV002-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0020', 20, '2024-03-30', '2027-03-30',
  24, 24, 0, 0
FROM products WHERE sku_code = 'N04-039'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0021', 21, '2024-03-30', '2027-03-30',
  10, 10, 0, 0
FROM products WHERE sku_code = 'E04-015'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0022', 22, '2024-04-02', '2027-04-02',
  11, 11, 0, 0
FROM products WHERE sku_code = 'E04-010'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0023', 23, '2024-04-06', '2027-04-06',
  76, 76, 0, 0
FROM products WHERE sku_code = 'N005-X001'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0024', 24, '2024-04-07', '2027-04-07',
  73, 73, 0, 0
FROM products WHERE sku_code = 'E04-016'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0025', 25, '2024-04-08', '2027-04-08',
  38, 38, 0, 0
FROM products WHERE sku_code = 'N04-001-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0026', 26, '2024-04-09', '2027-04-09',
  2789, 2789, 0, 0
FROM products WHERE sku_code = 'DEV003-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0027', 27, '2024-04-09', '2027-04-09',
  6, 6, 0, 0
FROM products WHERE sku_code = 'N02-042-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0028', 28, '2024-04-10', '2027-04-10',
  20, 20, 0, 0
FROM products WHERE sku_code = 'E02-084-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0029', 29, '2024-04-13', '2027-04-13',
  15, 15, 0, 0
FROM products WHERE sku_code = 'E04-021'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0030', 30, '2024-04-15', '2027-04-15',
  525, 525, 0, 0
FROM products WHERE sku_code = 'N04-013-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0031', 31, '2024-04-17', '2027-04-17',
  51, 51, 0, 0
FROM products WHERE sku_code = 'N02-042-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0032', 32, '2024-04-19', '2027-04-18',
  2800, 2800, 0, 0
FROM products WHERE sku_code = 'DEV009-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0033', 33, '2024-04-22', '2027-04-22',
  34, 34, 0, 0
FROM products WHERE sku_code = 'N04-024-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0034', 34, '2024-04-23', '2027-04-23',
  106, 106, 0, 0
FROM products WHERE sku_code = 'DEV001-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0035', 35, '2024-04-23', '2027-04-23',
  28, 28, 0, 0
FROM products WHERE sku_code = 'N009-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0036', 36, '2024-04-26', '2027-04-26',
  20, 20, 0, 0
FROM products WHERE sku_code = 'E02-067'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0037', 37, '2024-05-04', '2027-05-04',
  1429, 1429, 0, 0
FROM products WHERE sku_code = 'DEV012-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0038', 38, '2024-05-09', '2027-05-09',
  858, 858, 0, 0
FROM products WHERE sku_code = 'DEV011-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0039', 39, '2024-05-09', '2027-05-09',
  48, 48, 0, 0
FROM products WHERE sku_code = 'E04-011'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0040', 40, '2024-05-16', '2027-05-16',
  335, 335, 0, 0
FROM products WHERE sku_code = 'N007-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0041', 41, '2024-05-17', '2027-05-17',
  1642, 1642, 0, 0
FROM products WHERE sku_code = 'DEV007-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0042', 42, '2024-05-17', '2027-05-17',
  87, 87, 0, 0
FROM products WHERE sku_code = 'DEV007-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0043', 43, '2024-06-19', '2027-06-18',
  175, 175, 0, 0
FROM products WHERE sku_code = 'N040-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0044', 44, '2024-06-19', '2027-06-19',
  21, 21, 0, 0
FROM products WHERE sku_code = 'N035-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0045', 45, '2024-06-25', '2027-06-25',
  384, 384, 0, 0
FROM products WHERE sku_code = 'N04-032'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0046', 46, '2024-08-07', '2027-08-07',
  233, 233, 0, 0
FROM products WHERE sku_code = 'E04-032'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0047', 47, '2024-08-12', '2027-08-12',
  87, 87, 0, 0
FROM products WHERE sku_code = 'N04-034-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0048', 48, '2024-08-29', '2027-08-29',
  1794, 1794, 0, 0
FROM products WHERE sku_code = 'B002-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0049', 49, '2024-09-02', '2027-09-01',
  164, 164, 0, 0
FROM products WHERE sku_code = 'N034-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0050', 50, '2024-09-02', '2027-09-02',
  32, 32, 0, 0
FROM products WHERE sku_code = 'N034-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0051', 51, '2024-09-05', '2027-09-05',
  9191, 9191, 0, 0
FROM products WHERE sku_code = 'B005-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0052', 52, '2024-09-06', '2027-09-05',
  1645, 1645, 0, 0
FROM products WHERE sku_code = 'B006-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0053', 53, '2024-09-08', '2027-09-08',
  29, 29, 0, 0
FROM products WHERE sku_code = 'N058-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0054', 54, '2024-09-18', '2027-09-18',
  91, 91, 0, 0
FROM products WHERE sku_code = 'N037-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0055', 55, '2024-11-01', '2027-11-01',
  69, 69, 0, 0
FROM products WHERE sku_code = 'N058-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0056', 56, '2024-11-05', '2027-11-04',
  173, 173, 0, 0
FROM products WHERE sku_code = 'N034-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0057', 57, '2024-11-05', '2027-11-05',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N034-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0058', 58, '2024-11-26', '2027-11-26',
  100, 100, 0, 0
FROM products WHERE sku_code = 'N034-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0059', 59, '2024-11-26', '2027-11-26',
  50, 50, 0, 0
FROM products WHERE sku_code = 'N034-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0060', 60, '2025-01-26', '2028-01-25',
  50, 50, 0, 0
FROM products WHERE sku_code = 'N034-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0061', 61, '2023-12-13', '2026-12-12',
  14, 14, 0, 0
FROM products WHERE sku_code = 'N02-035'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0062', 62, '2024-01-20', '2027-01-19',
  12, 12, 0, 0
FROM products WHERE sku_code = 'N02-048'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0063', 63, '2024-01-20', '2027-01-19',
  12, 12, 0, 0
FROM products WHERE sku_code = 'N02-048'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0064', 64, '2024-01-26', '2027-01-26',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N02-010-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0065', 65, '2024-02-18', '2027-02-17',
  34, 34, 0, 0
FROM products WHERE sku_code = 'E005-X000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0066', 66, '2024-02-21', '2027-02-20',
  419, 419, 0, 0
FROM products WHERE sku_code = 'E04-030'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0067', 67, '2024-04-26', '2027-04-26',
  2, 2, 0, 0
FROM products WHERE sku_code = 'E02-040'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0068', 68, '2023-11-13', '2026-11-12',
  55, 55, 0, 0
FROM products WHERE sku_code = 'N02-049'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0069', 69, '2025-05-28', '2026-11-27',
  68, 68, 0, 0
FROM products WHERE sku_code = 'L001-001'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0070', 70, '2024-01-29', '2027-01-28',
  9, 9, 0, 0
FROM products WHERE sku_code = 'E02-085'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0071', 71, '2024-02-20', '2027-02-19',
  420, 420, 0, 0
FROM products WHERE sku_code = 'DEV01-016'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0072', 72, '2024-02-20', '2027-02-19',
  2509, 2509, 0, 0
FROM products WHERE sku_code = 'DEV01-016'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0073', 73, '2024-02-20', '2027-02-19',
  19, 19, 0, 0
FROM products WHERE sku_code = 'N02-057'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0074', 74, '2024-02-20', '2027-02-19',
  26, 26, 0, 0
FROM products WHERE sku_code = 'DEV01-016'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0075', 75, '2024-02-20', '2027-02-19',
  27, 27, 0, 0
FROM products WHERE sku_code = 'DEV01-016'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0076', 76, '2024-03-13', '2027-03-13',
  1, 1, 0, 0
FROM products WHERE sku_code = 'E02-058'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0077', 77, '2024-03-17', '2027-03-17',
  4, 4, 0, 0
FROM products WHERE sku_code = 'E02-075-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0078', 78, '2024-03-30', '2027-03-30',
  2334, 2334, 0, 0
FROM products WHERE sku_code = 'E02-008'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0079', 79, '2024-03-30', '2027-03-30',
  60, 60, 0, 0
FROM products WHERE sku_code = 'E02-008'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0080', 80, '2024-03-30', '2027-03-30',
  613, 613, 0, 0
FROM products WHERE sku_code = 'E02-008'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0081', 81, '2024-04-06', '2027-04-06',
  5, 5, 0, 0
FROM products WHERE sku_code = 'N005-001'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0082', 82, '2024-04-07', '2027-04-07',
  7, 7, 0, 0
FROM products WHERE sku_code = 'E02-058'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0083', 83, '2024-04-12', '2027-04-12',
  863, 863, 0, 0
FROM products WHERE sku_code = 'DEV004-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0084', 84, '2024-04-14', '2027-04-14',
  2, 2, 0, 0
FROM products WHERE sku_code = 'N005-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0085', 85, '2024-02-02', '2027-02-01',
  13, 13, 0, 0
FROM products WHERE sku_code = 'E02-081'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0086', 86, '2024-02-06', '2027-02-05',
  39, 39, 0, 0
FROM products WHERE sku_code = 'DEV01-011'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0087', 87, '2024-02-06', '2027-02-05',
  727, 727, 0, 0
FROM products WHERE sku_code = 'DEV01-011'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0088', 88, '2024-02-06', '2027-02-05',
  1774, 1774, 0, 0
FROM products WHERE sku_code = 'DEV01-011'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0089', 89, '2024-02-17', '2027-02-16',
  43, 43, 0, 0
FROM products WHERE sku_code = 'DEV01-014'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0090', 90, '2024-02-17', '2027-02-16',
  86, 86, 0, 0
FROM products WHERE sku_code = 'DEV01-014'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0091', 91, '2024-02-18', '2027-02-17',
  1440, 1440, 0, 0
FROM products WHERE sku_code = 'DEV01-014'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0092', 92, '2024-02-18', '2027-02-17',
  540, 540, 0, 0
FROM products WHERE sku_code = 'DEV01-014'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0093', 93, '2024-02-18', '2027-02-17',
  4, 4, 0, 0
FROM products WHERE sku_code = 'E02-073-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0094', 94, '2024-02-19', '2027-02-18',
  2, 2, 0, 0
FROM products WHERE sku_code = 'E02-073-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0095', 95, '2024-02-25', '2027-02-24',
  1620, 1620, 0, 0
FROM products WHERE sku_code = 'DEV01-017'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0096', 96, '2024-02-25', '2027-02-24',
  1548, 1548, 0, 0
FROM products WHERE sku_code = 'DEV01-017'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0097', 97, '2024-02-25', '2027-02-24',
  6, 6, 0, 0
FROM products WHERE sku_code = 'DEV01-017'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0098', 98, '2024-02-27', '2027-02-26',
  36, 36, 0, 0
FROM products WHERE sku_code = 'E02-066-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0099', 99, '2024-02-27', '2027-02-26',
  4, 4, 0, 0
FROM products WHERE sku_code = 'DEV01-015'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0100', 100, '2024-03-08', '2027-03-08',
  7, 7, 0, 0
FROM products WHERE sku_code = 'N02-058'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0101', 101, '2024-03-11', '2027-03-11',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N02-056'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0102', 102, '2024-03-15', '2027-03-15',
  6, 6, 0, 0
FROM products WHERE sku_code = 'N02-003-b'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0103', 103, '2024-03-18', '2027-03-18',
  42, 42, 0, 0
FROM products WHERE sku_code = 'E02-054'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0104', 104, '2024-03-19', '2027-03-19',
  16, 16, 0, 0
FROM products WHERE sku_code = 'E02-055'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0105', 105, '2024-03-19', '2027-03-19',
  50, 50, 0, 0
FROM products WHERE sku_code = 'E02-055'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0106', 106, '2024-03-19', '2027-03-19',
  50, 50, 0, 0
FROM products WHERE sku_code = 'E02-073-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0107', 107, '2024-03-20', '2027-03-20',
  224, 224, 0, 0
FROM products WHERE sku_code = 'E02-053'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0108', 108, '2024-03-20', '2027-03-20',
  5, 5, 0, 0
FROM products WHERE sku_code = 'N009-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0109', 109, '2024-03-30', '2027-03-30',
  11, 11, 0, 0
FROM products WHERE sku_code = 'E02-050'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0110', 110, '2024-04-04', '2027-04-04',
  45, 45, 0, 0
FROM products WHERE sku_code = 'DEV01-013'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0111', 111, '2024-04-04', '2027-04-04',
  491, 491, 0, 0
FROM products WHERE sku_code = 'DEV01-013'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0112', 112, '2024-04-07', '2027-04-07',
  50, 50, 0, 0
FROM products WHERE sku_code = 'E016-001'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0113', 113, '2024-04-07', '2027-04-07',
  1, 1, 0, 0
FROM products WHERE sku_code = 'E02-045'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0114', 114, '2024-05-01', '2027-05-01',
  1, 1, 0, 0
FROM products WHERE sku_code = 'DEV01-018'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0115', 115, '2024-05-09', '2027-05-09',
  3, 3, 0, 0
FROM products WHERE sku_code = 'DEV01-019'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0116', 116, '2024-05-10', '2027-05-10',
  53, 53, 0, 0
FROM products WHERE sku_code = 'N02-063'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0117', 117, '2024-06-02', '2027-06-02',
  1, 1, 0, 0
FROM products WHERE sku_code = 'E02-087'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0118', 118, '2024-06-09', '2027-06-09',
  1, 1, 0, 0
FROM products WHERE sku_code = 'E02-042-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0119', 119, '2024-06-26', '2027-06-26',
  7, 7, 0, 0
FROM products WHERE sku_code = 'E02-073-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0120', 120, '2024-11-09', '2027-11-09',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N044-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0121', 121, '2024-11-16', '2027-11-16',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N02-061'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0122', 122, '2024-12-09', '2027-12-09',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N044-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0123', 123, '2024-12-09', '2027-12-09',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N042-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0124', 124, '2024-02-20', '2027-02-19',
  48, 48, 0, 0
FROM products WHERE sku_code = 'N02-036'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0125', 125, '2024-03-02', '2027-03-02',
  16, 16, 0, 0
FROM products WHERE sku_code = 'N002-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0126', 126, '2024-03-12', '2027-03-12',
  3, 3, 0, 0
FROM products WHERE sku_code = 'N02-036'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0127', 127, '2024-03-27', '2027-03-27',
  2, 2, 0, 0
FROM products WHERE sku_code = 'N002-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0128', 128, '2024-03-28', '2027-03-28',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N02-051'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0129', 129, '2024-03-29', '2027-03-29',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N02-060'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0130', 130, '2024-04-08', '2027-04-08',
  17, 17, 0, 0
FROM products WHERE sku_code = 'N02-054'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0131', 131, '2024-04-17', '2027-04-17',
  12, 12, 0, 0
FROM products WHERE sku_code = 'N02-054'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0132', 132, '2024-05-04', '2027-05-04',
  168, 168, 0, 0
FROM products WHERE sku_code = 'N002-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0133', 133, '2024-05-06', '2027-05-06',
  48, 48, 0, 0
FROM products WHERE sku_code = 'E02-090'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0134', 134, '2024-05-06', '2027-05-06',
  60, 60, 0, 0
FROM products WHERE sku_code = 'E02-090'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0135', 135, '2024-05-25', '2027-05-25',
  10, 10, 0, 0
FROM products WHERE sku_code = 'N02-055'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0136', 136, '2024-06-04', '2027-06-04',
  2, 2, 0, 0
FROM products WHERE sku_code = 'N02-052'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0137', 137, '2024-08-29', '2027-08-28',
  15, 15, 0, 0
FROM products WHERE sku_code = 'B003-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0138', 138, '2024-08-30', '2027-08-30',
  27, 27, 0, 0
FROM products WHERE sku_code = 'B001-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0139', 139, '2024-09-06', '2027-09-06',
  55, 55, 0, 0
FROM products WHERE sku_code = 'B006-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0140', 140, '2024-09-07', '2027-09-07',
  2, 2, 0, 0
FROM products WHERE sku_code = 'B002-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0141', 141, '2024-11-23', '2027-11-23',
  19, 19, 0, 0
FROM products WHERE sku_code = 'N001-002'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0142', 142, '2024-12-20', '2027-12-20',
  18, 18, 0, 0
FROM products WHERE sku_code = 'A002-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0143', 143, '2024-12-21', '2027-12-21',
  21, 21, 0, 0
FROM products WHERE sku_code = 'A002-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0144', 144, '2024-12-22', '2027-12-21',
  342, 342, 0, 0
FROM products WHERE sku_code = 'D006-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0145', 145, '2024-12-22', '2027-12-22',
  283, 283, 0, 0
FROM products WHERE sku_code = 'D005-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0146', 146, '2024-12-22', '2027-12-22',
  331, 331, 0, 0
FROM products WHERE sku_code = 'D007-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0147', 147, '2024-12-27', '2027-12-27',
  108, 108, 0, 0
FROM products WHERE sku_code = 'D004-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0148', 148, '2024-12-28', '2027-12-28',
  180, 180, 0, 0
FROM products WHERE sku_code = 'D003-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0149', 149, '2024-12-29', '2027-12-29',
  197, 197, 0, 0
FROM products WHERE sku_code = 'D002-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0150', 150, '2024-12-29', '2027-12-29',
  215, 215, 0, 0
FROM products WHERE sku_code = 'D001-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0151', 151, '2025-01-17', '2028-01-17',
  6, 6, 0, 0
FROM products WHERE sku_code = 'N001-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0152', 152, '2024-06-13', '2027-06-13',
  3, 3, 0, 0
FROM products WHERE sku_code = 'N02-050'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0153', 153, '2024-06-25', '2027-06-25',
  8, 8, 0, 0
FROM products WHERE sku_code = 'N02-050'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0154', 154, '2024-09-05', '2027-09-04',
  44, 44, 0, 0
FROM products WHERE sku_code = 'B005-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0155', 155, '2024-09-18', '2027-09-18',
  42, 42, 0, 0
FROM products WHERE sku_code = 'N037-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0156', 156, '2024-10-25', '2027-10-25',
  1, 1, 0, 0
FROM products WHERE sku_code = 'N02-031-a'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0157', 157, '2024-11-16', '2027-11-16',
  2, 2, 0, 0
FROM products WHERE sku_code = 'E021-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0158', 158, '2025-01-11', '2028-01-11',
  24, 24, 0, 0
FROM products WHERE sku_code = 'E021-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0159', 159, '2025-01-11', '2028-01-11',
  325, 325, 0, 0
FROM products WHERE sku_code = 'E021-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0160', 160, '2025-01-19', '2028-01-19',
  1, 1, 0, 0
FROM products WHERE sku_code = 'E024-000'
ON CONFLICT (source_row) DO NOTHING;
INSERT INTO inventory_batches(
  product_id, batch_code, source_row, production_date, expiry_date,
  initial_qty, available_qty, reserved_qty, sold_qty
)
SELECT id, 'SRC-0161', 161, '2025-01-19', '2028-01-19',
  118, 118, 0, 0
FROM products WHERE sku_code = 'E024-000'
ON CONFLICT (source_row) DO NOTHING;

COMMIT;
