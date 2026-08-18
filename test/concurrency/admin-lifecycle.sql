BEGIN;

DO $$
DECLARE
  v_product_ids uuid[];
  v_order_id uuid;
  v_order_status varchar(32);
  v_key varchar(128) := 'admin_lifecycle_' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS');
  v_cart jsonb;
  v_returned_count integer;
  v_invalid_batch_count integer;
BEGIN
  SELECT array_agg(id ORDER BY id)
  INTO v_product_ids
  FROM (
    SELECT p.id
    FROM products p
    JOIN inventory_batches b ON b.product_id = p.id
    WHERE p.is_active = true AND p.is_sample = false
    GROUP BY p.id
    HAVING sum(b.available_qty) >= 2
    ORDER BY p.id
    LIMIT 2
  ) available_products;

  IF coalesce(array_length(v_product_ids, 1), 0) < 2 THEN
    RAISE EXCEPTION 'TEST_SETUP_FAILED: two regular products are required';
  END IF;

  v_cart := jsonb_build_array(
    jsonb_build_object('productId', v_product_ids[1]::text, 'quantity', 1),
    jsonb_build_object('productId', v_product_ids[2]::text, 'quantity', 1)
  );

  INSERT INTO order_submit_commands(
    buyer_id, buyer_name, idempotency_key, request_hash, cart
  )
  VALUES (
    'acceptance-admin-lifecycle', '验收测试用户', v_key,
    encode(digest(v_cart::text, 'sha256'), 'hex'), v_cart
  );

  SELECT id INTO STRICT v_order_id
  FROM orders
  WHERE buyer_id = 'acceptance-admin-lifecycle' AND idempotency_key = v_key;

  BEGIN
    INSERT INTO order_action_commands(
      order_id, action, actor_id, is_admin, idempotency_key
    ) VALUES (
      v_order_id, 'CONFIRM', 'acceptance-admin', true,
      v_key || '_confirm_blocked'
    );
    RAISE EXCEPTION 'TEST_FAILED: order confirmation must require shipping information';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%SHIPPING_INFO_REQUIRED%' THEN
      RAISE;
    END IF;
  END;

  UPDATE orders
  SET recipient_name = '验收用户',
      mobile = '13800138000',
      province = '广东省',
      city = '广州市',
      district = '天河区',
      address_detail = '验收路 1 号测试大厦',
      shipping_info_completed_at = CURRENT_TIMESTAMP
  WHERE id = v_order_id;

  INSERT INTO order_action_commands(order_id, action, actor_id, is_admin, idempotency_key)
  VALUES (
    v_order_id, 'CONFIRM', 'acceptance-admin', true,
    v_key || '_confirm'
  );
  INSERT INTO order_action_commands(order_id, action, actor_id, is_admin, idempotency_key)
  VALUES (
    v_order_id, 'CASHIER_CONFIRM', 'acceptance-cashier', true,
    v_key || '_cashier_confirm'
  );
  INSERT INTO order_action_commands(order_id, action, actor_id, is_admin, idempotency_key)
  VALUES (v_order_id, 'START_FULFILLMENT', 'acceptance-admin', true, v_key || '_fulfill');
  INSERT INTO order_action_commands(order_id, action, actor_id, is_admin, idempotency_key)
  VALUES (v_order_id, 'COMPLETE', 'acceptance-admin', true, v_key || '_complete');
  INSERT INTO order_action_commands(order_id, action, actor_id, is_admin, idempotency_key)
  VALUES (v_order_id, 'CANCEL', 'acceptance-admin', true, v_key || '_cancel_completed');

  SELECT status INTO STRICT v_order_status FROM orders WHERE id = v_order_id;
  IF v_order_status <> 'CANCELLED' THEN
    RAISE EXCEPTION 'TEST_FAILED: completed order was not cancelled';
  END IF;

  SELECT count(*) INTO v_returned_count
  FROM inventory_allocations
  WHERE order_id = v_order_id AND status = 'RETURNED';
  IF v_returned_count < 2 THEN
    RAISE EXCEPTION 'TEST_FAILED: consumed allocations were not returned';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM inventory_ledger
    WHERE order_id = v_order_id AND action = 'RESTORE'
  ) THEN
    RAISE EXCEPTION 'TEST_FAILED: RESTORE ledger is missing';
  END IF;

  SELECT count(*) INTO v_invalid_batch_count
  FROM inventory_batches
  WHERE available_qty + reserved_qty + sold_qty <> initial_qty
    OR available_qty < 0 OR reserved_qty < 0 OR sold_qty < 0;
  IF v_invalid_batch_count <> 0 THEN
    RAISE EXCEPTION 'TEST_FAILED: inventory invariant was broken';
  END IF;
END;
$$;

SELECT
  o.order_no,
  o.status,
  o.recipient_name,
  o.mobile,
  count(*) FILTER (WHERE l.action = 'RESTORE') AS restore_ledger_count,
  count(*) FILTER (WHERE a.status = 'RETURNED') AS returned_allocation_count
FROM orders o
JOIN inventory_allocations a ON a.order_id = o.id
JOIN inventory_ledger l ON l.order_id = o.id AND l.order_item_id = a.order_item_id
WHERE o.buyer_id = 'acceptance-admin-lifecycle'
GROUP BY o.id
ORDER BY o.created_at DESC
LIMIT 1;

ROLLBACK;
