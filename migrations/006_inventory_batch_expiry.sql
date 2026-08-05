BEGIN;

ALTER TABLE inventory_batches
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS inventory_batches_sellable_idx
  ON inventory_batches(product_id, is_active, expiry_date, production_date, id);

DO $$
DECLARE
  function_definition text;
  changed boolean := false;
BEGIN
  SELECT pg_get_functiondef('process_order_submit_command()'::regprocedure)
  INTO function_definition;

  IF position(E'WHERE b.product_id = v_item.id\n    ORDER BY' IN function_definition) > 0 THEN
    function_definition := replace(
      function_definition,
      E'WHERE b.product_id = v_item.id\n    ORDER BY',
      E'WHERE b.product_id = v_item.id\n      AND b.is_active = true\n      AND (b.expiry_date IS NULL OR b.expiry_date >= CURRENT_DATE)\n    ORDER BY'
    );
    changed := true;
  END IF;
  IF position('WHERE b.product_id = v_item.id;' IN function_definition) > 0 THEN
    function_definition := replace(
      function_definition,
      'WHERE b.product_id = v_item.id;',
      E'WHERE b.product_id = v_item.id\n      AND b.is_active = true\n      AND (b.expiry_date IS NULL OR b.expiry_date >= CURRENT_DATE);'
    );
    changed := true;
  END IF;
  IF position('AND b.available_qty > 0' IN function_definition) > 0 THEN
    function_definition := replace(
      function_definition,
      'AND b.available_qty > 0',
      E'AND b.available_qty > 0\n        AND b.is_active = true\n        AND (b.expiry_date IS NULL OR b.expiry_date >= CURRENT_DATE)'
    );
    changed := true;
  END IF;
  IF changed THEN
    EXECUTE function_definition;
  END IF;
END;
$$;

COMMIT;
