
-- Fix designations RLS: Allow Ops and HR leader members to INSERT designations
-- First, create a helper function to check if user is an ops or hr department leader
CREATE OR REPLACE FUNCTION public.is_department_leader(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.department_leaders
    WHERE user_id = _user_id
  )
$$;

-- Add INSERT policy for department leaders on designations
CREATE POLICY "Department leaders can insert designations"
ON public.designations
FOR INSERT
TO authenticated
WITH CHECK (
  organization_id IN (
    SELECT om.organization_id 
    FROM organization_members om 
    WHERE om.user_id = auth.uid()
  )
  AND public.is_department_leader(auth.uid())
);
