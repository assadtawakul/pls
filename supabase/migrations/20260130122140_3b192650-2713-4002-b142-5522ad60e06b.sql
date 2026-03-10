-- Allow employees to insert their own personal info
CREATE POLICY "Employees can insert own personal info"
ON employee_personal_info
FOR INSERT
TO authenticated
WITH CHECK (
  employee_id IN (
    SELECT id FROM employees WHERE user_id = auth.uid()
  )
);

-- Allow employees to update their own personal info  
CREATE POLICY "Employees can update own personal info"
ON employee_personal_info
FOR UPDATE
TO authenticated
USING (
  employee_id IN (
    SELECT id FROM employees WHERE user_id = auth.uid()
  )
)
WITH CHECK (
  employee_id IN (
    SELECT id FROM employees WHERE user_id = auth.uid()
  )
);