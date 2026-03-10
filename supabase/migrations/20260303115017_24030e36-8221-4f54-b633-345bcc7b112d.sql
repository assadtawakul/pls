DROP POLICY IF EXISTS "HR members can create credential requests" ON public.hr_credential_requests;

CREATE POLICY "HR Ops and admins can create credential requests"
ON public.hr_credential_requests FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.user_id = auth.uid()
    AND e.department IN ('hr', 'ops')
    AND e.organization_id = hr_credential_requests.organization_id
  )
  OR
  public.is_org_admin(auth.uid(), organization_id)
);