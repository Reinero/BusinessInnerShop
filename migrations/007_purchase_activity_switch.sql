BEGIN;

ALTER TABLE purchase_settings
  ADD COLUMN IF NOT EXISTS activity_enabled boolean;

UPDATE purchase_settings
SET activity_enabled = true
WHERE activity_enabled IS NULL;

ALTER TABLE purchase_settings
  ALTER COLUMN activity_enabled SET DEFAULT true,
  ALTER COLUMN activity_enabled SET NOT NULL;

COMMIT;
