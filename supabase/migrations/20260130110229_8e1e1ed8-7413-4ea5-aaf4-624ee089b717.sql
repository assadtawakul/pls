-- Drop existing constraint
ALTER TABLE requests DROP CONSTRAINT IF EXISTS requests_type_check;

-- Add new constraint with all types used by the application
ALTER TABLE requests ADD CONSTRAINT requests_type_check 
CHECK (type IN (
  -- Core HR types (original)
  'leave', 'wfh', 'equipment', 'training', 'other',
  -- Professional request types
  'half_day', 'work_on_holiday', 'profile_change', 'time_change', 
  'experience_letter', 'field_work', 'insurance_update', 'insurance_cancel',
  'engagement_change', 'add_hours',
  -- Manager request types
  'resource_shifting', 'create_project', 'allocate_project', 'deallocate_project',
  'shift_project_to_me', 'grant_repo_access', 'create_repository', 'grant_jira_access'
));