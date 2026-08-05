INSERT INTO user_shipping_addresses (
  user_id,
  address_hash,
  recipient_name,
  mobile,
  province,
  city,
  district,
  address_detail,
  use_count,
  last_used_at,
  created_at
)
SELECT
  buyer_id,
  encode(digest(concat_ws('|', recipient_name, mobile, province, city, district, address_detail), 'sha256'), 'hex'),
  recipient_name,
  mobile,
  province,
  city,
  district,
  address_detail,
  COUNT(*)::integer,
  MAX(COALESCE(shipping_info_completed_at, updated_at)),
  MIN(created_at)
FROM orders
WHERE shipping_info_completed_at IS NOT NULL
  AND recipient_name IS NOT NULL
  AND mobile IS NOT NULL
  AND province IS NOT NULL
  AND city IS NOT NULL
  AND district IS NOT NULL
  AND address_detail IS NOT NULL
GROUP BY buyer_id, recipient_name, mobile, province, city, district, address_detail
ON CONFLICT (user_id, address_hash) DO NOTHING;
