BEGIN;

ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN (
    'SUBMITTED', 'CASHIER_CONFIRMED', 'CONFIRMED',
    'FULFILLING', 'COMPLETED', 'CANCELLED'
  ));

ALTER TABLE order_action_commands
  DROP CONSTRAINT IF EXISTS order_action_commands_action_check;
ALTER TABLE order_action_commands
  ADD CONSTRAINT order_action_commands_action_check
  CHECK (action IN (
    'CASHIER_CONFIRM', 'CONFIRM', 'START_FULFILLMENT', 'COMPLETE', 'CANCEL'
  ));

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

    IF NOT NEW.is_admin AND v_order.status NOT IN (
      'SUBMITTED', 'CASHIER_CONFIRMED', 'CONFIRMED'
    ) THEN
      RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVALID_ORDER_TRANSITION';
    END IF;

    IF v_order.status = 'COMPLETED' THEN
      FOR v_allocation IN
        SELECT a.id, a.batch_id, a.order_item_id, a.quantity
        FROM inventory_allocations a
        WHERE a.order_id = NEW.order_id
          AND a.status = 'CONSUMED'
        ORDER BY a.batch_id, a.id
        FOR UPDATE
      LOOP
        UPDATE inventory_batches
        SET available_qty = available_qty + v_allocation.quantity,
            sold_qty = sold_qty - v_allocation.quantity,
            version = version + 1,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = v_allocation.batch_id
          AND sold_qty >= v_allocation.quantity;

        IF NOT FOUND THEN
          RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVENTORY_STATE_CONFLICT';
        END IF;

        UPDATE inventory_allocations
        SET status = 'RETURNED', updated_at = CURRENT_TIMESTAMP
        WHERE id = v_allocation.id;

        INSERT INTO inventory_ledger(
          batch_id, order_id, order_item_id, action, quantity,
          delta_available, delta_reserved, delta_sold, actor_id, idempotency_key
        )
        VALUES (
          v_allocation.batch_id, NEW.order_id, v_allocation.order_item_id,
          'RESTORE', v_allocation.quantity, v_allocation.quantity, 0,
          -v_allocation.quantity, NEW.actor_id, NEW.idempotency_key
        );
      END LOOP;
    ELSE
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
          batch_id, order_id, order_item_id, action, quantity,
          delta_available, delta_reserved, delta_sold, actor_id, idempotency_key
        )
        VALUES (
          v_allocation.batch_id, NEW.order_id, v_allocation.order_item_id,
          'RELEASE', v_allocation.quantity, v_allocation.quantity,
          -v_allocation.quantity, 0, NEW.actor_id, NEW.idempotency_key
        );
      END LOOP;
    END IF;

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

  IF NEW.action = 'CASHIER_CONFIRM' AND v_order.status = 'SUBMITTED' THEN
    IF v_order.shipping_info_completed_at IS NULL THEN
      RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'SHIPPING_INFO_REQUIRED';
    END IF;
    UPDATE orders SET status = 'CASHIER_CONFIRMED', updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.order_id;
    NEW.result_status := 'CASHIER_CONFIRMED';
    RETURN NEW;
  END IF;

  IF NEW.action = 'CONFIRM' AND v_order.status = 'CASHIER_CONFIRMED' THEN
    UPDATE orders SET status = 'CONFIRMED', updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.order_id;
    NEW.result_status := 'CONFIRMED';
    RETURN NEW;
  END IF;

  IF NEW.action = 'START_FULFILLMENT' AND v_order.status = 'CONFIRMED' THEN
    UPDATE orders SET status = 'FULFILLING', updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.order_id;
    NEW.result_status := 'FULFILLING';
    RETURN NEW;
  END IF;

  IF NEW.action = 'COMPLETE' AND v_order.status = 'FULFILLING' THEN
    FOR v_allocation IN
      SELECT a.id, a.batch_id, a.order_item_id, a.quantity
      FROM inventory_allocations a
      WHERE a.order_id = NEW.order_id AND a.status = 'ACTIVE'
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
        batch_id, order_id, order_item_id, action, quantity,
        delta_available, delta_reserved, delta_sold, actor_id, idempotency_key
      )
      VALUES (
        v_allocation.batch_id, NEW.order_id, v_allocation.order_item_id,
        'CONSUME', v_allocation.quantity, 0, -v_allocation.quantity,
        v_allocation.quantity, NEW.actor_id, NEW.idempotency_key
      );
    END LOOP;

    UPDATE orders
    SET status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.order_id;
    NEW.result_status := 'COMPLETED';
    RETURN NEW;
  END IF;

  RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'INVALID_ORDER_TRANSITION';
END;
$$;

COMMIT;
