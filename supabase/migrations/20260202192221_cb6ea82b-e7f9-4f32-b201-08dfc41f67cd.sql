-- Phase 1: RLS Policy Fixes for Ops Members

-- 1. Allow Ops to manage project_assignments
DROP POLICY IF EXISTS "Org members can view project_assignments" ON public.project_assignments;
DROP POLICY IF EXISTS "Org admins can manage project_assignments" ON public.project_assignments;

CREATE POLICY "Org members can view project_assignments" 
ON public.project_assignments FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_id
    AND is_org_member(auth.uid(), p.organization_id)
  )
);

CREATE POLICY "Org admins and ops can manage project_assignments" 
ON public.project_assignments FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_id
    AND (is_org_admin(auth.uid(), p.organization_id) OR is_ops_member(auth.uid(), p.organization_id))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = project_id
    AND (is_org_admin(auth.uid(), p.organization_id) OR is_ops_member(auth.uid(), p.organization_id))
  )
);

-- 2. Clean up duplicate projects
DELETE FROM projects 
WHERE id IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY organization_id, name ORDER BY created_at DESC) as rn
    FROM projects
  ) sub
  WHERE rn > 1
);

-- 3. Add unique constraint to prevent duplicate projects
CREATE UNIQUE INDEX IF NOT EXISTS unique_project_name_per_org 
ON projects (organization_id, name);

-- 4. Update account_closing_checklist_items RLS for Ops
DROP POLICY IF EXISTS "Org admins can manage checklist items" ON public.account_closing_checklist_items;
DROP POLICY IF EXISTS "Org admins and ops can manage checklist items" ON public.account_closing_checklist_items;

CREATE POLICY "Org admins and ops can manage checklist items" 
ON public.account_closing_checklist_items FOR ALL TO authenticated
USING (is_org_admin(auth.uid(), organization_id) OR is_ops_member(auth.uid(), organization_id))
WITH CHECK (is_org_admin(auth.uid(), organization_id) OR is_ops_member(auth.uid(), organization_id));