-- Create a security definer function to check if user is in Ops department
CREATE OR REPLACE FUNCTION public.is_ops_member(_user_id uuid, _org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.employees
    WHERE user_id = _user_id 
    AND organization_id = _org_id 
    AND department = 'ops'
    AND status = 'active'
  )
$$;

-- Drop the existing INSERT policy
DROP POLICY IF EXISTS "Org admins can insert projects" ON public.projects;

-- Create new INSERT policy that allows both admins AND ops members
CREATE POLICY "Org admins and ops can insert projects" 
ON public.projects 
FOR INSERT 
TO authenticated
WITH CHECK (
  is_org_admin(auth.uid(), organization_id) 
  OR is_ops_member(auth.uid(), organization_id)
);