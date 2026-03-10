-- Ensure new employees automatically receive all default internal projects
DROP TRIGGER IF EXISTS auto_assign_internal_projects_on_employee ON public.employees;
CREATE TRIGGER auto_assign_internal_projects_on_employee
AFTER INSERT ON public.employees
FOR EACH ROW
EXECUTE FUNCTION public.auto_assign_internal_projects();

-- Seed default time-tracking projects for every organization (idempotent)
WITH default_projects AS (
  SELECT o.id AS organization_id,
         v.name,
         v.description,
         v.status::public.project_status AS status
  FROM public.organizations o
  CROSS JOIN (
    VALUES
      ('Research & Development', 'Internal time tracking for research, experimentation, learning, and innovation work.', 'active'),
      ('Interviews', 'Internal time tracking for candidate screening, interviews, evaluations, and hiring coordination.', 'active'),
      ('Project Estimation', 'Internal time tracking for estimations, scoping, discovery, planning, and proposal preparation.', 'active')
  ) AS v(name, description, status)
), inserted_projects AS (
  INSERT INTO public.projects (
    organization_id,
    name,
    description,
    status,
    start_date,
    progress,
    capacity_required,
    allocated_employees
  )
  SELECT
    dp.organization_id,
    dp.name,
    dp.description,
    dp.status,
    CURRENT_DATE,
    0,
    0,
    0
  FROM default_projects dp
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.projects p
    WHERE p.organization_id = dp.organization_id
      AND lower(p.name) = lower(dp.name)
  )
  RETURNING id, organization_id, name
)
INSERT INTO public.internal_projects (project_id, organization_id, auto_assign_new_employees)
SELECT p.id, p.organization_id, true
FROM public.projects p
WHERE lower(p.name) IN (
  'research & development',
  'interviews',
  'project estimation'
)
AND NOT EXISTS (
  SELECT 1
  FROM public.internal_projects ip
  WHERE ip.project_id = p.id
    AND ip.organization_id = p.organization_id
);

-- Backfill assignments for existing active employees (idempotent)
INSERT INTO public.project_assignments (
  project_id,
  employee_id,
  role,
  assigned_at,
  committed_hours,
  current_hours
)
SELECT
  ip.project_id,
  e.id,
  'professional'::public.employee_role,
  now(),
  0,
  0
FROM public.internal_projects ip
JOIN public.projects p
  ON p.id = ip.project_id
JOIN public.employees e
  ON e.organization_id = ip.organization_id
WHERE ip.auto_assign_new_employees = true
  AND lower(p.name) IN (
    'research & development',
    'interviews',
    'project estimation'
  )
  AND e.status = 'active'
  AND NOT EXISTS (
    SELECT 1
    FROM public.project_assignments pa
    WHERE pa.project_id = ip.project_id
      AND pa.employee_id = e.id
  );