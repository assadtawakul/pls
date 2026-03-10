-- Allow employees to insert their own attendance records
CREATE POLICY "Employees can insert own attendance"
ON public.attendance
FOR INSERT
WITH CHECK (
  employee_id IN (
    SELECT id FROM public.employees WHERE user_id = auth.uid()
  )
);

-- Allow employees to update their own attendance records
CREATE POLICY "Employees can update own attendance"
ON public.attendance
FOR UPDATE
USING (
  employee_id IN (
    SELECT id FROM public.employees WHERE user_id = auth.uid()
  )
);