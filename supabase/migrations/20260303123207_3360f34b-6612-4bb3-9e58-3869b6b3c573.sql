ALTER TABLE public.department_leaders 
  DROP CONSTRAINT department_leaders_organization_id_department_key;

ALTER TABLE public.department_leaders 
  ADD CONSTRAINT department_leaders_org_dept_user_key 
  UNIQUE (organization_id, department, user_id);