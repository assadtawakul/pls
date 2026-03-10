DROP POLICY IF EXISTS "Admins can manage assets" ON public.assets;

CREATE POLICY "Admins and department leaders can manage assets"
ON public.assets
FOR ALL
USING (
  is_org_admin(auth.uid(), organization_id)
  OR is_department_leader(auth.uid())
  OR is_ops_member(auth.uid(), organization_id)
)
WITH CHECK (
  is_org_admin(auth.uid(), organization_id)
  OR is_department_leader(auth.uid())
  OR is_ops_member(auth.uid(), organization_id)
);