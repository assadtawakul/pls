-- Allow HR/Ops members to INSERT employee_personal_info
CREATE POLICY "HR/Ops can insert personal info"
ON public.employee_personal_info
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.id = employee_personal_info.employee_id
    AND is_hr_or_ops_member(auth.uid(), e.organization_id)
  )
);

-- Allow HR/Ops members to UPDATE employee_personal_info
CREATE POLICY "HR/Ops can update personal info"
ON public.employee_personal_info
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.id = employee_personal_info.employee_id
    AND is_hr_or_ops_member(auth.uid(), e.organization_id)
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.id = employee_personal_info.employee_id
    AND is_hr_or_ops_member(auth.uid(), e.organization_id)
  )
);

-- Allow HR/Ops members to INSERT employee_professional_info
CREATE POLICY "HR/Ops can insert professional info"
ON public.employee_professional_info
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.id = employee_professional_info.employee_id
    AND is_hr_or_ops_member(auth.uid(), e.organization_id)
  )
);

-- Allow HR/Ops members to UPDATE employee_professional_info
CREATE POLICY "HR/Ops can update professional info"
ON public.employee_professional_info
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.id = employee_professional_info.employee_id
    AND is_hr_or_ops_member(auth.uid(), e.organization_id)
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.id = employee_professional_info.employee_id
    AND is_hr_or_ops_member(auth.uid(), e.organization_id)
  )
);