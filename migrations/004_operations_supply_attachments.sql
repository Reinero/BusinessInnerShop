BEGIN;

CREATE TABLE IF NOT EXISTS admin_profiles (
  user_id varchar(128) PRIMARY KEY,
  name varchar(255) NOT NULL,
  avatar text,
  email varchar(255),
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id),
  uploader_id varchar(128) NOT NULL,
  bucket_id varchar(128) NOT NULL,
  file_path text NOT NULL,
  file_name varchar(255) NOT NULL,
  mime_type varchar(128) NOT NULL,
  file_size integer NOT NULL CHECK (file_size > 0 AND file_size <= 10485760),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (order_id, file_path)
);

CREATE INDEX IF NOT EXISTS order_attachments_order_idx
  ON order_attachments(order_id, created_at, id);

CREATE TABLE IF NOT EXISTS supply_import_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id),
  batch_id uuid NOT NULL REFERENCES inventory_batches(id),
  sku_code varchar(64) NOT NULL,
  batch_code varchar(64) NOT NULL,
  action varchar(16) NOT NULL CHECK (action IN ('CREATE', 'APPEND', 'OVERWRITE')),
  quantity integer NOT NULL CHECK (quantity >= 0),
  source_file varchar(255) NOT NULL,
  source_row integer NOT NULL,
  actor_id varchar(128) NOT NULL,
  actor_name varchar(255) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS supply_import_events_created_idx
  ON supply_import_events(created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS user_shipping_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id varchar(128) NOT NULL,
  address_hash char(64) NOT NULL,
  recipient_name varchar(30) NOT NULL,
  mobile varchar(20) NOT NULL,
  province varchar(30) NOT NULL,
  city varchar(30) NOT NULL,
  district varchar(30) NOT NULL,
  address_detail varchar(200) NOT NULL,
  use_count integer NOT NULL DEFAULT 1 CHECK (use_count > 0),
  last_used_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, address_hash)
);

CREATE INDEX IF NOT EXISTS user_shipping_addresses_user_idx
  ON user_shipping_addresses(user_id, last_used_at DESC, id DESC);

COMMIT;
