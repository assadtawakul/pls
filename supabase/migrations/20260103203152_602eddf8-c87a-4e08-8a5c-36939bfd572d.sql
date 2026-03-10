-- Assign Deborah Thompson as Admin Leader
INSERT INTO department_leaders (user_id, department, organization_id, assigned_by)
SELECT 
  e.user_id,
  'admin'::department_type,
  e.organization_id,
  (SELECT user_id FROM employees WHERE employee_code = 'PL001' LIMIT 1)
FROM employees e
WHERE e.email = 'deborah.thompson17@company.com'
AND e.user_id IS NOT NULL;