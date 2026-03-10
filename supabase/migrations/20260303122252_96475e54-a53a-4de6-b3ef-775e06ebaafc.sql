UPDATE employees 
SET status = 'active' 
WHERE user_id IS NOT NULL 
  AND status IN ('pending_biometric', 'inactive')
  AND id IN (
    SELECT e.id FROM employees e
    JOIN organization_members om ON om.user_id = e.user_id
  );