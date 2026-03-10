-- Resource Requests table for tracking resource allocation requests
CREATE TABLE public.resource_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  client_name_manual TEXT,
  project_name_manual TEXT,
  technology_category TEXT NOT NULL,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  is_replacement BOOLEAN NOT NULL DEFAULT false,
  replacement_employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  requested_by UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  date_required DATE NOT NULL,
  duration_weeks INTEGER,
  priority TEXT NOT NULL DEFAULT 'medium',
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  assigned_employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  assigned_at TIMESTAMP WITH TIME ZONE,
  assigned_by UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Employee Tech Stack for tracking employee technical skills by category
CREATE TABLE public.employee_tech_stack (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  technologies TEXT[] NOT NULL DEFAULT '{}',
  proficiency_level TEXT DEFAULT 'intermediate',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(employee_id, category)
);

-- QA Skills for QA-specific skill tracking
CREATE TABLE public.qa_skills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE UNIQUE,
  core_skills TEXT[] NOT NULL DEFAULT '{}',
  additional_skills TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.resource_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_tech_stack ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_skills ENABLE ROW LEVEL SECURITY;

-- RLS policies for resource_requests
CREATE POLICY "Org members can view resource requests"
  ON public.resource_requests
  FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage resource requests"
  ON public.resource_requests
  FOR ALL
  USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can create resource requests"
  ON public.resource_requests
  FOR INSERT
  WITH CHECK (is_org_member(auth.uid(), organization_id));

-- RLS policies for employee_tech_stack
CREATE POLICY "Org members can view tech stack"
  ON public.employee_tech_stack
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM employees e
    WHERE e.id = employee_tech_stack.employee_id
    AND is_org_member(auth.uid(), e.organization_id)
  ));

CREATE POLICY "Org admins can manage tech stack"
  ON public.employee_tech_stack
  FOR ALL
  USING (EXISTS (
    SELECT 1 FROM employees e
    WHERE e.id = employee_tech_stack.employee_id
    AND is_org_admin(auth.uid(), e.organization_id)
  ));

-- RLS policies for qa_skills
CREATE POLICY "Org members can view qa skills"
  ON public.qa_skills
  FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM employees e
    WHERE e.id = qa_skills.employee_id
    AND is_org_member(auth.uid(), e.organization_id)
  ));

CREATE POLICY "Org admins can manage qa skills"
  ON public.qa_skills
  FOR ALL
  USING (EXISTS (
    SELECT 1 FROM employees e
    WHERE e.id = qa_skills.employee_id
    AND is_org_admin(auth.uid(), e.organization_id)
  ));

-- Trigger for updated_at
CREATE TRIGGER update_resource_requests_updated_at
  BEFORE UPDATE ON public.resource_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employee_tech_stack_updated_at
  BEFORE UPDATE ON public.employee_tech_stack
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_qa_skills_updated_at
  BEFORE UPDATE ON public.qa_skills
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();