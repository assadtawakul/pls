-- Allow HR members to DELETE tags from employee_daily_tags
CREATE POLICY "HR members can delete employee daily tags"
ON public.employee_daily_tags
FOR DELETE
TO authenticated
USING (
  public.is_hr_or_ops_member(auth.uid(), organization_id)
);

-- Allow HR members to UPDATE tags in employee_daily_tags
CREATE POLICY "HR members can update employee daily tags"
ON public.employee_daily_tags
FOR UPDATE
TO authenticated
USING (
  public.is_hr_or_ops_member(auth.uid(), organization_id)
)
WITH CHECK (
  public.is_hr_or_ops_member(auth.uid(), organization_id)
);