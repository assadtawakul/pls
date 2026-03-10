-- Allow employees to update their own record (limited fields for onboarding and personal info)
CREATE POLICY "Employees can update their own profile"
ON public.employees
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);