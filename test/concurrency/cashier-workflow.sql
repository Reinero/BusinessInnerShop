BEGIN;

DO $$
DECLARE
  v_order_id uuid;
  v_status varchar(32);
  v_key varchar(128) := 'cashier_workflow_acceptance';
BEGIN
  INSERT INTO orders(
    order_no, buyer_id, buyer_name, idempotency_key, request_hash, status,
    total_item_qty, total_amount_cents, shipping_fee_cents, payable_amount_cents,
    recipient_name, mobile, province, city, district, address_detail,
    shipping_info_completed_at
  )
  VALUES (
    'ACCEPTANCE-CASHIER-WORKFLOW', 'acceptance-cashier-buyer', '验收测试用户',
    v_key, v_key, 'SUBMITTED', 1, 100, 0, 100, '验收测试用户',
    '13800138000', '广东省', '广州市', '天河区', '验收路 1 号', CURRENT_TIMESTAMP
  )
  RETURNING id INTO v_order_id;

  INSERT INTO order_action_commands(
    order_id, action, actor_id, is_admin, idempotency_key
  )
  VALUES (
    v_order_id, 'CONFIRM', 'acceptance-admin', true,
    v_key || '_confirm'
  );

  SELECT status INTO STRICT v_status FROM orders WHERE id = v_order_id;
  IF v_status <> 'CASHIER_CONFIRMED' THEN
    RAISE EXCEPTION 'TEST_FAILED: expected CASHIER_CONFIRMED, got %', v_status;
  END IF;

  INSERT INTO order_action_commands(
    order_id, action, actor_id, is_admin, idempotency_key
  )
  VALUES (
    v_order_id, 'CASHIER_CONFIRM', 'acceptance-cashier', true,
    v_key || '_cashier'
  );

  SELECT status INTO STRICT v_status FROM orders WHERE id = v_order_id;
  IF v_status <> 'CONFIRMED' THEN
    RAISE EXCEPTION 'TEST_FAILED: expected CONFIRMED, got %', v_status;
  END IF;
END;
$$;

ROLLBACK;
