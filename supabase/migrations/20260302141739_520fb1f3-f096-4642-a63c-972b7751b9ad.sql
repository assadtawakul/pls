
-- First remove rows with tag types that are being removed
DELETE FROM employee_daily_tags WHERE tag_type IN ('holiday', 'wfh', 'absent');

-- Now update the constraint
ALTER TABLE employee_daily_tags DROP CONSTRAINT IF EXISTS employee_daily_tags_tag_type_check;
ALTER TABLE employee_daily_tags ADD CONSTRAINT employee_daily_tags_tag_type_check
  CHECK (tag_type IN ('half_day', 'late', 'early_leave', 'early_day', 'forgot_checkout', 'no_report', 'forgot_wrapup', 'incomplete_hours', 'non_working_day', 'manual_break'));
