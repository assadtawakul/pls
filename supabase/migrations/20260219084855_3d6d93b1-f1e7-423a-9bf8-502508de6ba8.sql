
-- Allow org members to insert leave quotas (for auto-initialization)
CREATE POLICY "Org members can insert leave quota"
ON public.leave_quota
FOR INSERT
WITH CHECK (is_org_member(auth.uid(), organization_id));

-- Allow org members to update leave quotas (for HR adjustments)
CREATE POLICY "Org members can update leave quota"
ON public.leave_quota
FOR UPDATE
USING (is_org_member(auth.uid(), organization_id));

-- Allow org members to delete leave quotas
CREATE POLICY "Org members can delete leave quota"
ON public.leave_quota
FOR DELETE
USING (is_org_member(auth.uid(), organization_id));
