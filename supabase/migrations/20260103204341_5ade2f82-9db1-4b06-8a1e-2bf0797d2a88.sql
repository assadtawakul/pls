-- Delete any existing admin leader assignment and assign Alex Thompson (pro1@demo.com)
DELETE FROM department_leaders WHERE department = 'admin';

INSERT INTO department_leaders (organization_id, user_id, department, assigned_by)
SELECT 
  e.organization_id,
  e.user_id,
  'admin'::department_type,
  e.user_id
FROM employees e
WHERE e.email = 'pro1@demo.com'
AND e.user_id IS NOT NULL;