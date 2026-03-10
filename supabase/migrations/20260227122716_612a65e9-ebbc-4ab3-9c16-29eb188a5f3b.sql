
-- Step 1: Drop old check constraint and recreate with all tag types
ALTER TABLE public.employee_daily_tags
  DROP CONSTRAINT IF EXISTS employee_daily_tags_tag_type_check;

ALTER TABLE public.employee_daily_tags
  ADD CONSTRAINT employee_daily_tags_tag_type_check
  CHECK (tag_type IN ('half_day', 'holiday', 'absent', 'late', 'early_leave', 'wfh', 'forgot_checkout', 'no_report', 'incomplete_hours'));

-- Step 2: Add RLS policy for employees to self-insert resolution tags
CREATE POLICY "employees_insert_own_resolution_tags"
  ON public.employee_daily_tags
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tag_type IN ('forgot_checkout', 'no_report')
    AND employee_id IN (
      SELECT id FROM public.employees WHERE user_id = auth.uid()
    )
  );
