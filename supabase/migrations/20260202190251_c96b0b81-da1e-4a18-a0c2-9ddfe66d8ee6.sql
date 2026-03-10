-- Step 1: First, delete duplicate projects keeping only the latest one for each name/org combination
DELETE FROM projects 
WHERE id IN (
  SELECT id FROM (
    SELECT id,
           ROW_NUMBER() OVER (PARTITION BY organization_id, name ORDER BY created_at DESC) as rn
    FROM projects
  ) duplicates
  WHERE rn > 1
);

-- Step 2: Allow Ops to DELETE projects
DROP POLICY IF EXISTS "Org admins can delete projects" ON public.projects;
DROP POLICY IF EXISTS "Org admins and ops can delete projects" ON public.projects;
CREATE POLICY "Org admins and ops can delete projects" 
ON public.projects FOR DELETE TO authenticated
USING (is_org_admin(auth.uid(), organization_id) OR is_ops_member(auth.uid(), organization_id));

-- Step 3: Allow Ops to UPDATE projects
DROP POLICY IF EXISTS "Org admins can update projects" ON public.projects;
DROP POLICY IF EXISTS "Org admins and ops can update projects" ON public.projects;
CREATE POLICY "Org admins and ops can update projects" 
ON public.projects FOR UPDATE TO authenticated
USING (is_org_admin(auth.uid(), organization_id) OR is_ops_member(auth.uid(), organization_id));

-- Step 4: Allow Ops to manage skills - SELECT
DROP POLICY IF EXISTS "Org members can view skills" ON public.skills;
CREATE POLICY "Org members can view skills" 
ON public.skills FOR SELECT TO authenticated
USING (is_org_member(auth.uid(), organization_id));

-- Step 5: Allow Ops to manage skills - INSERT/UPDATE/DELETE
DROP POLICY IF EXISTS "Org admins can manage skills" ON public.skills;
DROP POLICY IF EXISTS "Org admins and ops can manage skills" ON public.skills;
CREATE POLICY "Org admins and ops can manage skills" 
ON public.skills FOR ALL TO authenticated
USING (is_org_admin(auth.uid(), organization_id) OR is_ops_member(auth.uid(), organization_id))
WITH CHECK (is_org_admin(auth.uid(), organization_id) OR is_ops_member(auth.uid(), organization_id));

-- Step 6: Allow Ops to manage employee_daily_tags - SELECT
DROP POLICY IF EXISTS "Org members can view employee_daily_tags" ON public.employee_daily_tags;
CREATE POLICY "Org members can view employee_daily_tags" 
ON public.employee_daily_tags FOR SELECT TO authenticated
USING (is_org_member(auth.uid(), organization_id));

-- Step 7: Allow Ops to manage employee_daily_tags - INSERT/UPDATE/DELETE  
DROP POLICY IF EXISTS "Admins can manage tags" ON public.employee_daily_tags;
DROP POLICY IF EXISTS "Org admins and ops can manage tags" ON public.employee_daily_tags;
CREATE POLICY "Org admins and ops can manage tags" 
ON public.employee_daily_tags FOR ALL TO authenticated
USING (is_org_admin(auth.uid(), organization_id) OR is_ops_member(auth.uid(), organization_id))
WITH CHECK (is_org_admin(auth.uid(), organization_id) OR is_ops_member(auth.uid(), organization_id));

-- Step 8: Add unique constraint to prevent duplicate projects
CREATE UNIQUE INDEX IF NOT EXISTS unique_project_name_per_org 
ON projects (organization_id, name);