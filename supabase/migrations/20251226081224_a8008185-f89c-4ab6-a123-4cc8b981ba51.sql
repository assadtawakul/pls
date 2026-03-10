-- Phase 2: Director Panel Core - Database Schema

-- Create enums
CREATE TYPE public.employee_status AS ENUM ('active', 'inactive', 'on_leave');
CREATE TYPE public.attendance_status AS ENUM ('checked_in', 'on_break', 'late', 'idle', 'checked_out', 'absent');
CREATE TYPE public.department_type AS ENUM ('ops', 'hr', 'accounts', 'finance');
CREATE TYPE public.incident_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE public.incident_status AS ENUM ('open', 'in_progress', 'resolved', 'closed');
CREATE TYPE public.project_status AS ENUM ('planning', 'active', 'on_hold', 'completed', 'cancelled');
CREATE TYPE public.client_status AS ENUM ('active', 'inactive', 'prospect');

-- Employees table
CREATE TABLE public.employees (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_code TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  department department_type NOT NULL,
  designation TEXT,
  status employee_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(organization_id, employee_code)
);

-- Attendance table
CREATE TABLE public.attendance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in TIMESTAMP WITH TIME ZONE,
  check_out TIMESTAMP WITH TIME ZONE,
  status attendance_status NOT NULL DEFAULT 'absent',
  break_duration INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(employee_id, date)
);

-- Clients table
CREATE TABLE public.clients (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  company TEXT,
  industry TEXT,
  status client_status NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Projects table
CREATE TABLE public.projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  status project_status NOT NULL DEFAULT 'planning',
  start_date DATE,
  end_date DATE,
  capacity_required INTEGER DEFAULT 0,
  allocated_employees INTEGER DEFAULT 0,
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Incidents table
CREATE TABLE public.incidents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  reported_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  severity incident_severity NOT NULL DEFAULT 'low',
  status incident_status NOT NULL DEFAULT 'open',
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Activity Feed table
CREATE TABLE public.activity_feed (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL,
  description TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Email Distribution Lists table
CREATE TABLE public.email_distribution_lists (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  department department_type NOT NULL,
  name TEXT NOT NULL,
  emails TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(organization_id, department, name)
);

-- Department Leaders table
CREATE TABLE public.department_leaders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  department department_type NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(organization_id, department)
);

-- Enable RLS on all tables
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_distribution_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.department_leaders ENABLE ROW LEVEL SECURITY;

-- Helper function to check organization membership
CREATE OR REPLACE FUNCTION public.is_org_member(_user_id UUID, _org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE user_id = _user_id AND organization_id = _org_id
  )
$$;

-- Helper function to check if user is org admin/owner
CREATE OR REPLACE FUNCTION public.is_org_admin(_user_id UUID, _org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE user_id = _user_id 
    AND organization_id = _org_id 
    AND role IN ('owner', 'admin')
  )
$$;

-- RLS Policies for employees
CREATE POLICY "Org members can view employees" ON public.employees
  FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can insert employees" ON public.employees
  FOR INSERT WITH CHECK (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can update employees" ON public.employees
  FOR UPDATE USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can delete employees" ON public.employees
  FOR DELETE USING (public.is_org_admin(auth.uid(), organization_id));

-- RLS Policies for attendance
CREATE POLICY "Org members can view attendance" ON public.attendance
  FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage attendance" ON public.attendance
  FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

-- RLS Policies for clients
CREATE POLICY "Org members can view clients" ON public.clients
  FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can insert clients" ON public.clients
  FOR INSERT WITH CHECK (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can update clients" ON public.clients
  FOR UPDATE USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can delete clients" ON public.clients
  FOR DELETE USING (public.is_org_admin(auth.uid(), organization_id));

-- RLS Policies for projects
CREATE POLICY "Org members can view projects" ON public.projects
  FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can insert projects" ON public.projects
  FOR INSERT WITH CHECK (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can update projects" ON public.projects
  FOR UPDATE USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can delete projects" ON public.projects
  FOR DELETE USING (public.is_org_admin(auth.uid(), organization_id));

-- RLS Policies for incidents
CREATE POLICY "Org members can view incidents" ON public.incidents
  FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can insert incidents" ON public.incidents
  FOR INSERT WITH CHECK (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can update incidents" ON public.incidents
  FOR UPDATE USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can delete incidents" ON public.incidents
  FOR DELETE USING (public.is_org_admin(auth.uid(), organization_id));

-- RLS Policies for activity_feed
CREATE POLICY "Org members can view activity feed" ON public.activity_feed
  FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can insert activity" ON public.activity_feed
  FOR INSERT WITH CHECK (public.is_org_member(auth.uid(), organization_id));

-- RLS Policies for email_distribution_lists
CREATE POLICY "Org members can view email lists" ON public.email_distribution_lists
  FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage email lists" ON public.email_distribution_lists
  FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

-- RLS Policies for department_leaders
CREATE POLICY "Org members can view leaders" ON public.department_leaders
  FOR SELECT USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage leaders" ON public.department_leaders
  FOR ALL USING (public.is_org_admin(auth.uid(), organization_id));

-- Triggers for updated_at
CREATE TRIGGER update_employees_updated_at
  BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_clients_updated_at
  BEFORE UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_incidents_updated_at
  BEFORE UPDATE ON public.incidents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_email_distribution_lists_updated_at
  BEFORE UPDATE ON public.email_distribution_lists
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes for better performance
CREATE INDEX idx_employees_org ON public.employees(organization_id);
CREATE INDEX idx_employees_department ON public.employees(department);
CREATE INDEX idx_attendance_org_date ON public.attendance(organization_id, date);
CREATE INDEX idx_attendance_employee ON public.attendance(employee_id);
CREATE INDEX idx_clients_org ON public.clients(organization_id);
CREATE INDEX idx_projects_org ON public.projects(organization_id);
CREATE INDEX idx_projects_client ON public.projects(client_id);
CREATE INDEX idx_incidents_org ON public.incidents(organization_id);
CREATE INDEX idx_incidents_status ON public.incidents(status);
CREATE INDEX idx_activity_feed_org ON public.activity_feed(organization_id);
CREATE INDEX idx_activity_feed_created ON public.activity_feed(created_at DESC);
CREATE INDEX idx_department_leaders_org ON public.department_leaders(organization_id);