BEGIN;

DO $$
DECLARE
  v_order_ids uuid[];
  v_confirmed_count integer;
  v_key varchar(128) := 'batch_confirm_acceptance';
BEGIN
  INSERT INTO orders(
    order_no, buyer_id, buyer_name, idempotency_key, request_hash, status,
    total_item_qty, total_amount_cents, shipping_fee_cents, payable_amount_cents,
    recipient_name, mobile, province, city, district, address_detail,
    shipping_info_completed_at
  )
  VALUES
    (
      'ACCEPTANCE-BATCH-CONFIRM-1', 'acceptance-batch-buyer-1', '批量验收用户一',
      v_key || '_1', v_key || '_1', 'SUBMITTED', 1, 100, 0, 100,
      '批量验收用户一', '13800138001', '广东省', '广州市', '天河区',
      '验收路 1 号', CURRENT_TIMESTAMP
    ),
    (
      'ACCEPTANCE-BATCH-CONFIRM-2', 'acceptance-batch-buyer-2', '批量验收用户二',
      v_key || '_2', v_key || '_2', 'SUBMITTED', 1, 100, 0, 100,
      '批量验收用户二', '13800138002', '广东省', '广州市', '天河区',
      '验收路 2 号', CURRENT_TIMESTAMP
    );

  SELECT array_agg(id ORDER BY id)
  INTO v_order_ids
  FROM orders
  WHERE buyer_id IN ('acceptance-batch-buyer-1', 'acceptance-batch-buyer-2')
    AND idempotency_key IN (v_key || '_1', v_key || '_2');

  INSERT INTO order_action_commands(
    order_id, action, actor_id, is_admin, idempotency_key
  )
  SELECT
    selected.order_id, 'CONFIRM', 'acceptance-admin', true,
    v_key || '_' || row_number() OVER ()::text
  FROM unnest(v_order_ids) AS selected(order_id);

  SELECT count(*)
  INTO v_confirmed_count
  FROM orders
  WHERE id = ANY(v_order_ids)
    AND status = 'CASHIER_CONFIRMED';

  IF v_confirmed_count <> 2 THEN
    RAISE EXCEPTION 'TEST_FAILED: expected 2 confirmed orders, got %',
      v_confirmed_count;
  END IF;
END;
$$;

ROLLBACK;
