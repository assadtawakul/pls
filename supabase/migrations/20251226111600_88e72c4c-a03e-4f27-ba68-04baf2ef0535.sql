-- Create employee_role enum for hierarchy
CREATE TYPE public.employee_role AS ENUM (
  'professional',
  'team_lead',
  'project_manager',
  'engagement_manager'
);

-- Create onboarding_status enum
CREATE TYPE public.onboarding_status AS ENUM (
  'pending',
  'in_progress',
  'completed'
);

-- Create time_entry_status enum
CREATE TYPE public.time_entry_status AS ENUM (
  'pending',
  'approved',
  'rejected'
);

-- Create invoice_status enum
CREATE TYPE public.invoice_status AS ENUM (
  'draft',
  'pending_pm_review',
  'approved',
  'sent',
  'paid'
);

-- Extend employees table with new columns
ALTER TABLE public.employees 
ADD COLUMN employee_role public.employee_role DEFAULT 'professional',
ADD COLUMN reports_to UUID REFERENCES public.employees(id),
ADD COLUMN hire_date DATE DEFAULT CURRENT_DATE,
ADD COLUMN onboarding_status public.onboarding_status DEFAULT 'pending';

-- Create onboarding_tasks table
CREATE TABLE public.onboarding_tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  is_required BOOLEAN DEFAULT true,
  department public.department_type,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create employee_onboarding table for tracking progress
CREATE TABLE public.employee_onboarding (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.onboarding_tasks(id) ON DELETE CASCADE,
  is_completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(employee_id, task_id)
);

-- Create employee_documents table
CREATE TABLE public.employee_documents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create project_assignments table
CREATE TABLE public.project_assignments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  role public.employee_role NOT NULL DEFAULT 'professional',
  assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  assigned_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(project_id, employee_id)
);

-- Create time_entries table
CREATE TABLE public.time_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  hours_logged DECIMAL(4,2) NOT NULL CHECK (hours_logged >= 0 AND hours_logged <= 24),
  description TEXT,
  status public.time_entry_status DEFAULT 'pending',
  approved_by UUID REFERENCES public.profiles(id),
  approved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create invoices table
CREATE TABLE public.invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  hours_billed DECIMAL(8,2),
  billing_period_start DATE,
  billing_period_end DATE,
  status public.invoice_status DEFAULT 'draft',
  notes TEXT,
  reviewed_by UUID REFERENCES public.profiles(id),
  sent_at TIMESTAMP WITH TIME ZONE,
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create storage bucket for employee documents
INSERT INTO storage.buckets (id, name, public)
VALUES ('employee-documents', 'employee-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on all new tables
ALTER TABLE public.onboarding_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_onboarding ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

-- RLS Policies for onboarding_tasks
CREATE POLICY "Org admins can manage onboarding tasks"
ON public.onboarding_tasks FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view onboarding tasks"
ON public.onboarding_tasks FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

-- RLS Policies for employee_onboarding
CREATE POLICY "Org admins can manage employee onboarding"
ON public.employee_onboarding FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.employees e 
  WHERE e.id = employee_onboarding.employee_id 
  AND is_org_admin(auth.uid(), e.organization_id)
));

CREATE POLICY "Org members can view employee onboarding"
ON public.employee_onboarding FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.employees e 
  WHERE e.id = employee_onboarding.employee_id 
  AND is_org_member(auth.uid(), e.organization_id)
));

-- RLS Policies for employee_documents
CREATE POLICY "Org admins can manage employee documents"
ON public.employee_documents FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view employee documents"
ON public.employee_documents FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

-- RLS Policies for project_assignments
CREATE POLICY "Org admins can manage project assignments"
ON public.project_assignments FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.projects p 
  WHERE p.id = project_assignments.project_id 
  AND is_org_admin(auth.uid(), p.organization_id)
));

CREATE POLICY "Org members can view project assignments"
ON public.project_assignments FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.projects p 
  WHERE p.id = project_assignments.project_id 
  AND is_org_member(auth.uid(), p.organization_id)
));

-- RLS Policies for time_entries
CREATE POLICY "Org admins can manage time entries"
ON public.time_entries FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view time entries"
ON public.time_entries FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Employees can insert their own time entries"
ON public.time_entries FOR INSERT
WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Employees can update their pending time entries"
ON public.time_entries FOR UPDATE
USING (is_org_member(auth.uid(), organization_id) AND status = 'pending');

-- RLS Policies for invoices
CREATE POLICY "Org admins can manage invoices"
ON public.invoices FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view invoices"
ON public.invoices FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

-- Storage policies for employee-documents bucket
CREATE POLICY "Org members can upload documents"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'employee-documents' AND auth.uid() IS NOT NULL);

CREATE POLICY "Org members can view documents"
ON storage.objects FOR SELECT
USING (bucket_id = 'employee-documents' AND auth.uid() IS NOT NULL);

CREATE POLICY "Org admins can delete documents"
ON storage.objects FOR DELETE
USING (bucket_id = 'employee-documents' AND auth.uid() IS NOT NULL);

-- Add triggers for updated_at
CREATE TRIGGER update_onboarding_tasks_updated_at
BEFORE UPDATE ON public.onboarding_tasks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_time_entries_updated_at
BEFORE UPDATE ON public.time_entries
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at
BEFORE UPDATE ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();