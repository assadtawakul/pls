-- Drop existing problematic policies on organization_members
DROP POLICY IF EXISTS "Members can view organization members" ON public.organization_members;
DROP POLICY IF EXISTS "Owners and admins can manage organization members" ON public.organization_members;
DROP POLICY IF EXISTS "Owners and admins can update organization members" ON public.organization_members;
DROP POLICY IF EXISTS "Owners can delete organization members" ON public.organization_members;

-- Create new policies using security definer functions to avoid recursion

-- Users can view their own membership
CREATE POLICY "Users can view own membership"
ON public.organization_members
FOR SELECT
USING (user_id = auth.uid());

-- Users can insert their own membership (for creating organizations)
CREATE POLICY "Users can insert own membership"
ON public.organization_members
FOR INSERT
WITH CHECK (user_id = auth.uid());

-- Admins can manage other members (using security definer function)
CREATE POLICY "Admins can update members"
ON public.organization_members
FOR UPDATE
USING (is_org_admin(auth.uid(), organization_id));

-- Owners can delete members
CREATE POLICY "Owners can delete members"
ON public.organization_members
FOR DELETE
USING (is_org_admin(auth.uid(), organization_id));