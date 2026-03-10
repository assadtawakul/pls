-- Leave Types table for custom leave types
CREATE TABLE public.leave_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  default_days INTEGER DEFAULT 0,
  is_paid BOOLEAN DEFAULT true,
  requires_approval BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.leave_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org admins can manage leave types" ON public.leave_types
FOR ALL USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view leave types" ON public.leave_types
FOR SELECT USING (is_org_member(auth.uid(), organization_id));

-- Credential Requests table
CREATE TABLE public.credential_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  requested_by UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE SET NULL,
  credential_type TEXT NOT NULL,
  reason TEXT,
  status TEXT DEFAULT 'pending',
  assigned_credentials JSONB,
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES employees(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.credential_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org admins can manage credential requests" ON public.credential_requests
FOR ALL USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view credential requests" ON public.credential_requests
FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can create credential requests" ON public.credential_requests
FOR INSERT WITH CHECK (is_org_member(auth.uid(), organization_id));

-- Offboarding Requests table
CREATE TABLE public.offboarding_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  initiated_by UUID REFERENCES employees(id),
  reason TEXT,
  last_working_day DATE,
  status TEXT DEFAULT 'pending',
  exit_interview_completed BOOLEAN DEFAULT false,
  assets_returned BOOLEAN DEFAULT false,
  access_revoked BOOLEAN DEFAULT false,
  final_settlement_cleared BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.offboarding_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org admins can manage offboarding" ON public.offboarding_requests
FOR ALL USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view offboarding" ON public.offboarding_requests
FOR SELECT USING (is_org_member(auth.uid(), organization_id));

-- Project Tech Stack table
CREATE TABLE public.project_tech_stack (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  technology_name TEXT NOT NULL,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.project_tech_stack ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org admins can manage tech stack" ON public.project_tech_stack
FOR ALL USING (EXISTS (
  SELECT 1 FROM projects p WHERE p.id = project_tech_stack.project_id AND is_org_admin(auth.uid(), p.organization_id)
));

CREATE POLICY "Org members can view tech stack" ON public.project_tech_stack
FOR SELECT USING (EXISTS (
  SELECT 1 FROM projects p WHERE p.id = project_tech_stack.project_id AND is_org_member(auth.uid(), p.organization_id)
));

-- Departments table for dynamic department management
CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  description TEXT,
  parent_department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
  head_employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(organization_id, code)
);

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org admins can manage departments" ON public.departments
FOR ALL USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view departments" ON public.departments
FOR SELECT USING (is_org_member(auth.uid(), organization_id));

-- Add updated_at triggers
CREATE TRIGGER update_leave_types_updated_at BEFORE UPDATE ON public.leave_types
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_credential_requests_updated_at BEFORE UPDATE ON public.credential_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_offboarding_requests_updated_at BEFORE UPDATE ON public.offboarding_requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_departments_updated_at BEFORE UPDATE ON public.departments
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();