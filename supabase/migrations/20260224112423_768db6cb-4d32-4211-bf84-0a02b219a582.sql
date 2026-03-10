
-- Backfill existing employees with sequential integer biometric_ids
WITH numbered AS (
  SELECT id, organization_id,
    ROW_NUMBER() OVER (PARTITION BY organization_id ORDER BY created_at) as seq
  FROM employees
  WHERE biometric_id IS NULL OR biometric_id = ''
)
UPDATE employees SET biometric_id = numbered.seq::text
FROM numbered WHERE employees.id = numbered.id;

-- Also handle employees that already have non-integer biometric_ids - reassign them
WITH all_numbered AS (
  SELECT id, organization_id,
    ROW_NUMBER() OVER (PARTITION BY organization_id ORDER BY created_at) as seq
  FROM employees
)
UPDATE employees SET biometric_id = all_numbered.seq::text
FROM all_numbered WHERE employees.id = all_numbered.id;

-- Create function to auto-generate next biometric_id on INSERT
CREATE OR REPLACE FUNCTION public.generate_biometric_id()
RETURNS TRIGGER AS $$
DECLARE next_id INTEGER;
BEGIN
  IF NEW.biometric_id IS NULL OR NEW.biometric_id = '' THEN
    SELECT COALESCE(MAX(biometric_id::integer), 0) + 1
    INTO next_id
    FROM employees
    WHERE organization_id = NEW.organization_id
    AND biometric_id ~ '^\d+$';
    NEW.biometric_id := next_id::text;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public;

-- Create trigger
CREATE TRIGGER trg_auto_biometric_id
BEFORE INSERT ON employees
FOR EACH ROW EXECUTE FUNCTION public.generate_biometric_id();
