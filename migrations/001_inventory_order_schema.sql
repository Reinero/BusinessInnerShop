CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_code varchar(64) NOT NULL UNIQUE,
  barcode varchar(64),
  style_code varchar(64),
  name varchar(255) NOT NULL,
  specification varchar(255) NOT NULL DEFAULT '',
  category varchar(64) NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  is_sample boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inventory_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id),
  batch_code varchar(64) NOT NULL UNIQUE,
  source_row integer NOT NULL UNIQUE,
  production_date date,
  expiry_date date,
  is_active boolean NOT NULL DEFAULT true,
  initial_qty integer NOT NULL CHECK (initial_qty >= 0),
  available_qty integer NOT NULL CHECK (available_qty >= 0),
  reserved_qty integer NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
  sold_qty integer NOT NULL DEFAULT 0 CHECK (sold_qty >= 0),
  version integer NOT NULL DEFAULT 0 CHECK (version >= 0),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (available_qty + reserved_qty + sold_qty = initial_qty)
);

CREATE INDEX IF NOT EXISTS inventory_batches_product_fefo_idx
  ON inventory_batches(product_id, expiry_date, production_date, id);

CREATE TABLE IF NOT EXISTS purchase_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  minimum_regular_qty integer NOT NULL DEFAULT 2 CHECK (minimum_regular_qty >= 0),
  base_shipping_fee_cents integer NOT NULL DEFAULT 500 CHECK (base_shipping_fee_cents >= 0),
  extra_regular_fee_cents integer NOT NULL DEFAULT 150 CHECK (extra_regular_fee_cents >= 0),
  sample_fee_cents integer NOT NULL DEFAULT 50 CHECK (sample_fee_cents >= 0),
  maximum_qty_per_sku integer NOT NULL DEFAULT 99 CHECK (maximum_qty_per_sku > 0),
  shipping_region varchar(128) NOT NULL DEFAULT '广东省内',
  activity_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO purchase_settings(id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no varchar(40) NOT NULL UNIQUE,
  buyer_id varchar(128) NOT NULL,
  buyer_name varchar(255) NOT NULL,
  idempotency_key varchar(128) NOT NULL,
  request_hash varchar(128) NOT NULL,
  status varchar(32) NOT NULL,
  total_item_qty integer NOT NULL CHECK (total_item_qty > 0),
  total_amount_cents integer NOT NULL CHECK (total_amount_cents >= 0),
  shipping_fee_cents integer NOT NULL CHECK (shipping_fee_cents >= 0),
  payable_amount_cents integer NOT NULL CHECK (payable_amount_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancelled_at timestamptz,
  completed_at timestamptz,
  UNIQUE (buyer_id, idempotency_key),
  CHECK (status IN ('SUBMITTED', 'CONFIRMED', 'FULFILLING', 'COMPLETED', 'CANCELLED'))
);

CREATE INDEX IF NOT EXISTS orders_buyer_created_idx
  ON orders(buyer_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_idx
  ON orders(status, created_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id),
  product_id uuid NOT NULL REFERENCES products(id),
  sku_code varchar(64) NOT NULL,
  product_name varchar(255) NOT NULL,
  specification varchar(255) NOT NULL,
  category varchar(64) NOT NULL,
  unit_price_cents integer NOT NULL CHECK (unit_price_cents >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  subtotal_cents integer NOT NULL CHECK (subtotal_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (order_id, product_id)
);

CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

CREATE TABLE IF NOT EXISTS inventory_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id),
  order_item_id uuid NOT NULL REFERENCES order_items(id),
  batch_id uuid NOT NULL REFERENCES inventory_batches(id),
  quantity integer NOT NULL CHECK (quantity > 0),
  status varchar(16) NOT NULL DEFAULT 'ACTIVE',
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (order_item_id, batch_id),
  CHECK (status IN ('ACTIVE', 'RELEASED', 'CONSUMED'))
);

CREATE INDEX IF NOT EXISTS inventory_allocations_order_idx
  ON inventory_allocations(order_id, status);

CREATE TABLE IF NOT EXISTS inventory_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES inventory_batches(id),
  order_id uuid NOT NULL REFERENCES orders(id),
  order_item_id uuid NOT NULL REFERENCES order_items(id),
  action varchar(16) NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  delta_available integer NOT NULL,
  delta_reserved integer NOT NULL,
  delta_sold integer NOT NULL,
  actor_id varchar(128) NOT NULL,
  idempotency_key varchar(128) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (batch_id, action, idempotency_key),
  CHECK (action IN ('RESERVE', 'RELEASE', 'CONSUME'))
);

CREATE INDEX IF NOT EXISTS inventory_ledger_order_idx
  ON inventory_ledger(order_id, created_at, id);

CREATE TABLE IF NOT EXISTS order_submit_commands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id varchar(128) NOT NULL,
  buyer_name varchar(255) NOT NULL,
  idempotency_key varchar(128) NOT NULL,
  request_hash varchar(128) NOT NULL,
  cart jsonb NOT NULL,
  result_order_id uuid,
  result_order_no varchar(40),
  result_status varchar(32),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (buyer_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS order_action_commands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id),
  action varchar(32) NOT NULL,
  actor_id varchar(128) NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  idempotency_key varchar(128) NOT NULL,
  result_status varchar(32),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (order_id, action, idempotency_key),
  CHECK (action IN ('CONFIRM', 'START_FULFILLMENT', 'COMPLETE', 'CANCEL'))
);

CREATE OR REPLACE FUNCTION process_order_submit_command()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_existing_order orders%ROWTYPE;
  v_settings purchase_settings%ROWTYPE;
  v_item record;
  v_batch record;
  v_order_id uuid;
  v_order_item_id uuid;
  v_order_no varchar(40);
  v_quantity integer;
  v_remaining integer;
  v_take integer;
  v_available integer;
  v_item_count integer;
  v_distinct_count integer;
  v_regular_qty integer := 0;
  v_sample_qty integer := 0;
  v_total_qty integer := 0;
  v_total_amount integer := 0;
  v_shipping_fee integer := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(
    hashtextextended(NEW.buyer_id || ':' || NEW.idempotency_key, 0)
  );

  SELECT *
  INTO v_existing_order
  FROM orders
  WHERE buyer_id = NEW.buyer_id
    AND idempotency_key = NEW.idempotency_key;

  IF FOUND THEN
    IF v_existing_order.request_hash <> NEW.request_hash THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'IDEMPOTENCY_CONFLICT';
    END IF;
    NEW.result_order_id := v_existing_order.id;
    NEW.result_order_no := v_existing_order.order_no;
    NEW.result_status := v_existing_order.status;
    RETURN NEW;
  END IF;

  IF jsonb_typeof(NEW.cart) <> 'array' OR jsonb_array_length(NEW.cart) = 0 THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'EMPTY_CART';
  END IF;

  IF jsonb_array_length(NEW.cart) > 50 THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'TOO_MANY_CART_ITEMS';
  END IF;

  SELECT count(*), count(DISTINCT item ->> 'productId')
  INTO v_item_count, v_distinct_count
  FROM jsonb_array_elements(NEW.cart) AS item;

  IF v_item_count <> v_distinct_count THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'DUPLICATE_PRODUCT';
  END IF;

  SELECT * INTO STRICT v_settings FROM purchase_settings WHERE id = 1;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(NEW.cart) AS item
    WHERE coalesce(item ->> 'productId', '') = ''
      OR coalesce(item ->> 'quantity', '') !~ '^[1-9][0-9]*$'
      OR (item ->> 'quantity')::integer > v_settings.maximum_qty_per_sku
  ) THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVALID_CART_ITEM';
  END IF;

  FOR v_item IN
    SELECT
      p.id,
      p.sku_code,
      p.name,
      p.specification,
      p.category,
      p.price_cents,
      p.is_sample,
      (item ->> 'quantity')::integer AS quantity
    FROM jsonb_array_elements(NEW.cart) AS item
    JOIN products p ON p.id = (item ->> 'productId')::uuid
    WHERE p.is_active = true
    ORDER BY p.id
  LOOP
    PERFORM 1
    FROM inventory_batches b
    WHERE b.product_id = v_item.id
      AND b.is_active = true
      AND (b.expiry_date IS NULL OR b.expiry_date >= CURRENT_DATE)
    ORDER BY b.expiry_date NULLS LAST, b.production_date NULLS LAST, b.id
    FOR UPDATE;

    SELECT coalesce(sum(b.available_qty), 0)::integer
    INTO v_available
    FROM inventory_batches b
    WHERE b.product_id = v_item.id
      AND b.is_active = true
      AND (b.expiry_date IS NULL OR b.expiry_date >= CURRENT_DATE);

    IF v_available < v_item.quantity THEN
      RAISE EXCEPTION USING
        ERRCODE = 'P0001',
        MESSAGE = 'INSUFFICIENT_STOCK:' || v_item.sku_code;
    END IF;

    v_total_qty := v_total_qty + v_item.quantity;
    v_total_amount := v_total_amount + (v_item.price_cents * v_item.quantity);
    IF v_item.is_sample THEN
      v_sample_qty := v_sample_qty + v_item.quantity;
    ELSE
      v_regular_qty := v_regular_qty + v_item.quantity;
    END IF;
  END LOOP;

  IF v_item_count <> (
    SELECT count(*)
    FROM jsonb_array_elements(NEW.cart) AS item
    JOIN products p ON p.id = (item ->> 'productId')::uuid
    WHERE p.is_active = true
  ) THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'PRODUCT_NOT_FOUND_OR_INACTIVE';
  END IF;

  IF v_regular_qty < v_settings.minimum_regular_qty THEN
    RAISE EXCEPTION USING
      ERRCODE = 'P0001',
      MESSAGE = 'MINIMUM_REGULAR_QTY:' || v_settings.minimum_regular_qty::text;
  END IF;

  v_shipping_fee := v_settings.base_shipping_fee_cents
    + greatest(v_regular_qty - v_settings.minimum_regular_qty, 0)
      * v_settings.extra_regular_fee_cents
    + v_sample_qty * v_settings.sample_fee_cents;

  v_order_id := gen_random_uuid();
  v_order_no := 'EP' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS')
    || upper(substr(replace(v_order_id::text, '-', ''), 1, 6));

  INSERT INTO orders(
    id,
    order_no,
    buyer_id,
    buyer_name,
    idempotency_key,
    request_hash,
    status,
    total_item_qty,
    total_amount_cents,
    shipping_fee_cents,
    payable_amount_cents
  )
  VALUES (
    v_order_id,
    v_order_no,
    NEW.buyer_id,
    NEW.buyer_name,
    NEW.idempotency_key,
    NEW.request_hash,
    'SUBMITTED',
    v_total_qty,
    v_total_amount,
    v_shipping_fee,
    v_total_amount + v_shipping_fee
  );

  FOR v_item IN
    SELECT
      p.id,
      p.sku_code,
      p.name,
      p.specification,
      p.category,
      p.price_cents,
      (item ->> 'quantity')::integer AS quantity
    FROM jsonb_array_elements(NEW.cart) AS item
    JOIN products p ON p.id = (item ->> 'productId')::uuid
    ORDER BY p.id
  LOOP
    INSERT INTO order_items(
      order_id,
      product_id,
      sku_code,
      product_name,
      specification,
      category,
      unit_price_cents,
      quantity,
      subtotal_cents
    )
    VALUES (
      v_order_id,
      v_item.id,
      v_item.sku_code,
      v_item.name,
      v_item.specification,
      v_item.category,
      v_item.price_cents,
      v_item.quantity,
      v_item.price_cents * v_item.quantity
    )
    RETURNING id INTO v_order_item_id;

    v_remaining := v_item.quantity;
    FOR v_batch IN
      SELECT b.id, b.available_qty
      FROM inventory_batches b
      WHERE b.product_id = v_item.id
        AND b.available_qty > 0
        AND b.is_active = true
        AND (b.expiry_date IS NULL OR b.expiry_date >= CURRENT_DATE)
      ORDER BY b.expiry_date NULLS LAST, b.production_date NULLS LAST, b.id
      FOR UPDATE
    LOOP
      EXIT WHEN v_remaining = 0;
      v_take := least(v_remaining, v_batch.available_qty);

      UPDATE inventory_batches
      SET available_qty = available_qty - v_take,
          reserved_qty = reserved_qty + v_take,
          version = version + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = v_batch.id
        AND available_qty >= v_take;

      IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'CONCURRENT_STOCK_CONFLICT';
      END IF;

      INSERT INTO inventory_allocations(
        order_id,
        order_item_id,
        batch_id,
        quantity,
        status
      )
      VALUES (v_order_id, v_order_item_id, v_batch.id, v_take, 'ACTIVE');

      INSERT INTO inventory_ledger(
        batch_id,
        order_id,
        order_item_id,
        action,
        quantity,
        delta_available,
        delta_reserved,
        delta_sold,
        actor_id,
        idempotency_key
      )
      VALUES (
        v_batch.id,
        v_order_id,
        v_order_item_id,
        'RESERVE',
        v_take,
        -v_take,
        v_take,
        0,
        NEW.buyer_id,
        NEW.idempotency_key
      );

      v_remaining := v_remaining - v_take;
    END LOOP;

    IF v_remaining <> 0 THEN
      RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'CONCURRENT_STOCK_CONFLICT';
    END IF;
  END LOOP;

  NEW.result_order_id := v_order_id;
  NEW.result_order_no := v_order_no;
  NEW.result_status := 'SUBMITTED';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS order_submit_commands_process_trigger ON order_submit_commands;
CREATE TRIGGER order_submit_commands_process_trigger
BEFORE INSERT ON order_submit_commands
FOR EACH ROW
EXECUTE FUNCTION process_order_submit_command();

CREATE OR REPLACE FUNCTION process_order_action_command()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_order orders%ROWTYPE;
  v_allocation record;
BEGIN
  SELECT *
  INTO v_order
  FROM orders
  WHERE id = NEW.order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'ORDER_NOT_FOUND';
  END IF;

  IF NEW.action = 'CANCEL' THEN
    IF NEW.actor_id <> v_order.buyer_id AND NOT NEW.is_admin THEN
      RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'ORDER_ACCESS_DENIED';
    END IF;

    IF v_order.status = 'CANCELLED' THEN
      NEW.result_status := 'CANCELLED';
      RETURN NEW;
    END IF;

    IF v_order.status NOT IN ('SUBMITTED', 'CONFIRMED') THEN
      RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVALID_ORDER_TRANSITION';
    END IF;

    FOR v_allocation IN
      SELECT a.id, a.batch_id, a.order_item_id, a.quantity
      FROM inventory_allocations a
      WHERE a.order_id = NEW.order_id
        AND a.status = 'ACTIVE'
      ORDER BY a.batch_id, a.id
      FOR UPDATE
    LOOP
      UPDATE inventory_batches
      SET available_qty = available_qty + v_allocation.quantity,
          reserved_qty = reserved_qty - v_allocation.quantity,
          version = version + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = v_allocation.batch_id
        AND reserved_qty >= v_allocation.quantity;

      IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVENTORY_STATE_CONFLICT';
      END IF;

      UPDATE inventory_allocations
      SET status = 'RELEASED', updated_at = CURRENT_TIMESTAMP
      WHERE id = v_allocation.id;

      INSERT INTO inventory_ledger(
        batch_id,
        order_id,
        order_item_id,
        action,
        quantity,
        delta_available,
        delta_reserved,
        delta_sold,
        actor_id,
        idempotency_key
      )
      VALUES (
        v_allocation.batch_id,
        NEW.order_id,
        v_allocation.order_item_id,
        'RELEASE',
        v_allocation.quantity,
        v_allocation.quantity,
        -v_allocation.quantity,
        0,
        NEW.actor_id,
        NEW.idempotency_key
      );
    END LOOP;

    UPDATE orders
    SET status = 'CANCELLED',
        cancelled_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.order_id;
    NEW.result_status := 'CANCELLED';
    RETURN NEW;
  END IF;

  IF NOT NEW.is_admin THEN
    RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'ORDER_ACCESS_DENIED';
  END IF;

  IF NEW.action = 'CONFIRM' AND v_order.status = 'SUBMITTED' THEN
    UPDATE orders
    SET status = 'CONFIRMED', updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.order_id;
    NEW.result_status := 'CONFIRMED';
    RETURN NEW;
  END IF;

  IF NEW.action = 'START_FULFILLMENT' AND v_order.status = 'CONFIRMED' THEN
    UPDATE orders
    SET status = 'FULFILLING', updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.order_id;
    NEW.result_status := 'FULFILLING';
    RETURN NEW;
  END IF;

  IF NEW.action = 'COMPLETE' AND v_order.status = 'FULFILLING' THEN
    FOR v_allocation IN
      SELECT a.id, a.batch_id, a.order_item_id, a.quantity
      FROM inventory_allocations a
      WHERE a.order_id = NEW.order_id
        AND a.status = 'ACTIVE'
      ORDER BY a.batch_id, a.id
      FOR UPDATE
    LOOP
      UPDATE inventory_batches
      SET reserved_qty = reserved_qty - v_allocation.quantity,
          sold_qty = sold_qty + v_allocation.quantity,
          version = version + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = v_allocation.batch_id
        AND reserved_qty >= v_allocation.quantity;

      IF NOT FOUND THEN
        RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVENTORY_STATE_CONFLICT';
      END IF;

      UPDATE inventory_allocations
      SET status = 'CONSUMED', updated_at = CURRENT_TIMESTAMP
      WHERE id = v_allocation.id;

      INSERT INTO inventory_ledger(
        batch_id,
        order_id,
        order_item_id,
        action,
        quantity,
        delta_available,
        delta_reserved,
        delta_sold,
        actor_id,
        idempotency_key
      )
      VALUES (
        v_allocation.batch_id,
        NEW.order_id,
        v_allocation.order_item_id,
        'CONSUME',
        v_allocation.quantity,
        0,
        -v_allocation.quantity,
        v_allocation.quantity,
        NEW.actor_id,
        NEW.idempotency_key
      );
    END LOOP;

    UPDATE orders
    SET status = 'COMPLETED',
        completed_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.order_id;
    NEW.result_status := 'COMPLETED';
    RETURN NEW;
  END IF;

  RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVALID_ORDER_TRANSITION';
END;
$$;

DROP TRIGGER IF EXISTS order_action_commands_process_trigger ON order_action_commands;
CREATE TRIGGER order_action_commands_process_trigger
BEFORE INSERT ON order_action_commands
FOR EACH ROW
EXECUTE FUNCTION process_order_action_command();
