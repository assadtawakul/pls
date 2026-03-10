-- Insert existing demo leaders into department_leaders table
-- This links the employee accounts to their department leader roles
INSERT INTO department_leaders (organization_id, user_id, department)
SELECT 
  e.organization_id,
  e.user_id,
  e.department
FROM employees e
WHERE e.email IN (
  'hr.lead@demo.com', 
  'ops.lead@demo.com', 
  'finance.lead@demo.com', 
  'accounts.lead@demo.com'
)
AND e.user_id IS NOT NULL
ON CONFLICT DO NOTHING;