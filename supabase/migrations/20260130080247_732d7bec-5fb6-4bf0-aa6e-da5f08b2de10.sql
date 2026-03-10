-- Add onboarding_completed flag to employees for tracking first-time login tour
ALTER TABLE public.employees 
ADD COLUMN IF NOT EXISTS onboarding_tour_completed boolean DEFAULT false;

-- Create project_creation_requests table for manager → ops workflow
CREATE TABLE IF NOT EXISTS public.project_creation_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES public.employees(id),
  project_name text NOT NULL,
  project_description text,
  client_id uuid REFERENCES public.clients(id),
  start_date date,
  end_date date,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES public.employees(id),
  reviewed_at timestamptz,
  rejection_reason text,
  created_project_id uuid REFERENCES public.projects(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on project_creation_requests
ALTER TABLE public.project_creation_requests ENABLE ROW LEVEL SECURITY;

-- RLS policies for project_creation_requests
CREATE POLICY "Users can view project requests in their organization"
  ON public.project_creation_requests
  FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Employees can create project requests"
  ON public.project_creation_requests
  FOR INSERT
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Admins can update project requests"
  ON public.project_creation_requests
  FOR UPDATE
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members 
    WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
  ));

-- Create internal_projects table to track which projects are "common internal"
CREATE TABLE IF NOT EXISTS public.internal_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  auto_assign_new_employees boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(project_id)
);

-- Enable RLS on internal_projects
ALTER TABLE public.internal_projects ENABLE ROW LEVEL SECURITY;

-- RLS policies for internal_projects
CREATE POLICY "Users can view internal projects in their organization"
  ON public.internal_projects
  FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Admins can manage internal projects"
  ON public.internal_projects
  FOR ALL
  USING (organization_id IN (
    SELECT organization_id FROM public.organization_members 
    WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
  ));

-- Function to auto-assign internal projects to new employees
CREATE OR REPLACE FUNCTION public.auto_assign_internal_projects()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert project assignments for all auto-assign internal projects
  INSERT INTO public.project_assignments (project_id, employee_id, role, assigned_at)
  SELECT 
    ip.project_id,
    NEW.id,
    'professional',
    now()
  FROM public.internal_projects ip
  WHERE ip.organization_id = NEW.organization_id
    AND ip.auto_assign_new_employees = true;
  
  RETURN NEW;
END;
$$;

-- Create trigger to auto-assign projects when employee is created
DROP TRIGGER IF EXISTS auto_assign_internal_projects_trigger ON public.employees;
CREATE TRIGGER auto_assign_internal_projects_trigger
  AFTER INSERT ON public.employees
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_assign_internal_projects();

-- Add encryption for sensitive client fields using pgcrypto
-- First, enable pgcrypto extension
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Add encrypted columns for sensitive client data
ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS email_encrypted bytea,
ADD COLUMN IF NOT EXISTS phone_encrypted bytea,
ADD COLUMN IF NOT EXISTS address1_encrypted bytea,
ADD COLUMN IF NOT EXISTS notes_encrypted bytea;

-- Create updated_at trigger for project_creation_requests
CREATE TRIGGER update_project_creation_requests_updated_at
  BEFORE UPDATE ON public.project_creation_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();