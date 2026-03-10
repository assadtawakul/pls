CREATE POLICY "Org admins HR and Ops can view notification log"
ON public.employee_notification_log
FOR SELECT
TO authenticated
USING (
  public.is_org_admin(auth.uid(), organization_id)
  OR public.is_hr_member(auth.uid(), organization_id)
  OR public.is_ops_member(auth.uid(), organization_id)
);