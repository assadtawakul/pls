-- Sample Project Assignments Migration
-- Assign some employees to existing projects for testing

-- First, let's create some project assignments
-- Get the first few projects and employees and assign them

-- Assign employees to projects (this will work if projects and employees exist)
INSERT INTO project_assignments (project_id, employee_id, role, assigned_at)
SELECT 
  p.id,
  e.id,
  CASE 
    WHEN e.employee_role = 'engagement_manager' THEN 'engagement_manager'::employee_role
    WHEN e.employee_role = 'project_manager' THEN 'project_manager'::employee_role
    WHEN e.employee_role = 'team_lead' THEN 'project_manager'::employee_role
    ELSE 'professional'::employee_role
  END,
  now()
FROM projects p
CROSS JOIN employees e
WHERE e.status = 'active'
  AND NOT EXISTS (
    SELECT 1 FROM project_assignments pa 
    WHERE pa.project_id = p.id AND pa.employee_id = e.id
  )
LIMIT 30
ON CONFLICT DO NOTHING;