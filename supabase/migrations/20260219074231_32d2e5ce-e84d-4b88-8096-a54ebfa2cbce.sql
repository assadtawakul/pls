
-- ====== RLS Policies for OPS Panel QA Fixes ======

-- 1. Allow ops members to update requests targeted to ops department
CREATE POLICY "Ops members can update ops-targeted requests"
ON public.requests FOR UPDATE TO authenticated
USING (
  public.is_ops_member(auth.uid(), organization_id) 
  AND target_department = 'ops'
)
WITH CHECK (
  public.is_ops_member(auth.uid(), organization_id) 
  AND target_department = 'ops'
);

-- 2. Internal projects: Allow ops members full CRUD
CREATE POLICY "Ops members can select internal projects"
ON public.internal_projects FOR SELECT TO authenticated
USING (public.is_ops_member(auth.uid(), organization_id));

CREATE POLICY "Ops members can insert internal projects"
ON public.internal_projects FOR INSERT TO authenticated
WITH CHECK (public.is_ops_member(auth.uid(), organization_id));

CREATE POLICY "Ops members can update internal projects"
ON public.internal_projects FOR UPDATE TO authenticated
USING (public.is_ops_member(auth.uid(), organization_id))
WITH CHECK (public.is_ops_member(auth.uid(), organization_id));

CREATE POLICY "Ops members can delete internal projects"
ON public.internal_projects FOR DELETE TO authenticated
USING (public.is_ops_member(auth.uid(), organization_id));

-- 3. Employee daily tags: Allow ops members to insert/delete
CREATE POLICY "Ops members can insert employee daily tags"
ON public.employee_daily_tags FOR INSERT TO authenticated
WITH CHECK (public.is_ops_member(auth.uid(), organization_id));

CREATE POLICY "Ops members can delete employee daily tags"
ON public.employee_daily_tags FOR DELETE TO authenticated
USING (public.is_ops_member(auth.uid(), organization_id));

-- 4. Email configurations: Allow ops members to insert/update
CREATE POLICY "Ops members can insert email configurations"
ON public.email_configurations FOR INSERT TO authenticated
WITH CHECK (public.is_ops_member(auth.uid(), organization_id));

CREATE POLICY "Ops members can update email configurations"
ON public.email_configurations FOR UPDATE TO authenticated
USING (public.is_ops_member(auth.uid(), organization_id))
WITH CHECK (public.is_ops_member(auth.uid(), organization_id));

-- 5. Team members: Allow ops members to insert/delete
CREATE POLICY "Ops members can insert team members"
ON public.team_members FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.teams t
    JOIN public.employees e ON e.organization_id = t.organization_id
    WHERE t.id = team_id
    AND e.user_id = auth.uid()
    AND e.department = 'ops'
    AND e.status = 'active'
  )
);

CREATE POLICY "Ops members can delete team members"
ON public.team_members FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.teams t
    JOIN public.employees e ON e.organization_id = t.organization_id
    WHERE t.id = team_id
    AND e.user_id = auth.uid()
    AND e.department = 'ops'
    AND e.status = 'active'
  )
);

-- 6. Project creation requests: Allow ops members to update
CREATE POLICY "Ops members can update project creation requests"
ON public.project_creation_requests FOR UPDATE TO authenticated
USING (public.is_ops_member(auth.uid(), organization_id))
WITH CHECK (public.is_ops_member(auth.uid(), organization_id));

-- 7. Employee monthly feedback: Allow ops members to insert/update
CREATE POLICY "Ops members can insert employee monthly feedback"
ON public.employee_monthly_feedback FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.monthly_feedback_cycles c
    JOIN public.employees e ON e.organization_id = c.organization_id
    WHERE c.id = cycle_id
    AND e.user_id = auth.uid()
    AND e.department = 'ops'
    AND e.status = 'active'
  )
);

CREATE POLICY "Ops members can update employee monthly feedback"
ON public.employee_monthly_feedback FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.monthly_feedback_cycles c
    JOIN public.employees e ON e.organization_id = c.organization_id
    WHERE c.id = cycle_id
    AND e.user_id = auth.uid()
    AND e.department = 'ops'
    AND e.status = 'active'
  )
);

-- 8. Employee feedback KPI ratings: Allow ops members to insert
CREATE POLICY "Ops members can insert feedback kpi ratings"
ON public.employee_feedback_kpi_ratings FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employee_monthly_feedback f
    JOIN public.monthly_feedback_cycles c ON c.id = f.cycle_id
    JOIN public.employees e ON e.organization_id = c.organization_id
    WHERE f.id = feedback_id
    AND e.user_id = auth.uid()
    AND e.department = 'ops'
    AND e.status = 'active'
  )
);
