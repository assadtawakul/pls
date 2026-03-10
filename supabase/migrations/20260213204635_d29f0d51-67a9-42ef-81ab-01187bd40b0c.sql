
-- Create a security definer function to check if user is in HR department
CREATE OR REPLACE FUNCTION public.is_hr_member(_user_id uuid, _org_id uuid)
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
      AND department = 'hr'
      AND status = 'active'
  )
$$;

-- Combined HR or Ops member check
CREATE OR REPLACE FUNCTION public.is_hr_or_ops_member(_user_id uuid, _org_id uuid)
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
      AND department IN ('hr', 'ops')
      AND status = 'active'
  )
$$;

-- EMPLOYEES: HR can insert
CREATE POLICY "HR can insert employees"
ON public.employees FOR INSERT TO authenticated
WITH CHECK (is_hr_or_ops_member(auth.uid(), organization_id));

-- EMPLOYEES: HR can update
CREATE POLICY "HR can update employees"
ON public.employees FOR UPDATE TO authenticated
USING (is_hr_or_ops_member(auth.uid(), organization_id));

-- TEAMS: HR can manage
CREATE POLICY "HR and ops can manage teams"
ON public.teams FOR ALL TO authenticated
USING (is_hr_or_ops_member(auth.uid(), organization_id))
WITH CHECK (is_hr_or_ops_member(auth.uid(), organization_id));

-- PUBLIC_HOLIDAYS: HR can manage
CREATE POLICY "HR and ops can manage public holidays"
ON public.public_holidays FOR ALL TO authenticated
USING (is_hr_or_ops_member(auth.uid(), organization_id))
WITH CHECK (is_hr_or_ops_member(auth.uid(), organization_id));

-- PLAYBOOKS: HR can manage
CREATE POLICY "HR and ops can manage playbooks"
ON public.playbooks FOR ALL TO authenticated
USING (is_hr_or_ops_member(auth.uid(), organization_id))
WITH CHECK (is_hr_or_ops_member(auth.uid(), organization_id));

-- ANNOUNCEMENTS: HR can manage
CREATE POLICY "HR and ops can manage announcements"
ON public.announcements FOR ALL TO authenticated
USING (is_hr_or_ops_member(auth.uid(), organization_id))
WITH CHECK (is_hr_or_ops_member(auth.uid(), organization_id));

-- STARS_OF_MONTH: HR can manage
CREATE POLICY "HR and ops can manage stars"
ON public.stars_of_month FOR ALL TO authenticated
USING (is_hr_or_ops_member(auth.uid(), organization_id))
WITH CHECK (is_hr_or_ops_member(auth.uid(), organization_id));

-- DEPARTMENTS: HR can manage
CREATE POLICY "HR and ops can manage departments"
ON public.departments FOR ALL TO authenticated
USING (is_hr_or_ops_member(auth.uid(), organization_id))
WITH CHECK (is_hr_or_ops_member(auth.uid(), organization_id));

-- REQUESTS: HR can update (approve/reject)
CREATE POLICY "HR can update requests"
ON public.requests FOR UPDATE TO authenticated
USING (is_hr_member(auth.uid(), organization_id));

-- HELPDESK_TICKETS: Department members can update
CREATE POLICY "HR can update helpdesk tickets"
ON public.helpdesk_tickets FOR UPDATE TO authenticated
USING (is_hr_or_ops_member(auth.uid(), organization_id));
