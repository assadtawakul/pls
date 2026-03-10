-- Create announcements table
CREATE TABLE public.announcements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'info' CHECK (priority IN ('info', 'warning', 'critical')),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id),
  publish_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expiry_date TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  department TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create public_holidays table
CREATE TABLE public.public_holidays (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  date DATE NOT NULL,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  description TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create teams table
CREATE TABLE public.teams (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  department TEXT,
  lead_id UUID REFERENCES public.employees(id),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create team_members table
CREATE TABLE public.team_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(team_id, employee_id)
);

-- Create requests table for HR requests
CREATE TABLE public.requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('leave', 'wfh', 'equipment', 'training', 'other')),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  requested_by UUID NOT NULL REFERENCES public.employees(id),
  reviewed_by UUID REFERENCES auth.users(id),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;

-- Announcements policies
CREATE POLICY "Org members can view announcements" ON public.announcements
FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage announcements" ON public.announcements
FOR ALL USING (is_org_admin(auth.uid(), organization_id));

-- Public holidays policies
CREATE POLICY "Org members can view holidays" ON public.public_holidays
FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage holidays" ON public.public_holidays
FOR ALL USING (is_org_admin(auth.uid(), organization_id));

-- Teams policies
CREATE POLICY "Org members can view teams" ON public.teams
FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage teams" ON public.teams
FOR ALL USING (is_org_admin(auth.uid(), organization_id));

-- Team members policies
CREATE POLICY "Org members can view team members" ON public.team_members
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.teams t 
    WHERE t.id = team_members.team_id 
    AND is_org_member(auth.uid(), t.organization_id)
  )
);

CREATE POLICY "Org admins can manage team members" ON public.team_members
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.teams t 
    WHERE t.id = team_members.team_id 
    AND is_org_admin(auth.uid(), t.organization_id)
  )
);

-- Requests policies
CREATE POLICY "Org members can view requests" ON public.requests
FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can create requests" ON public.requests
FOR INSERT WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage requests" ON public.requests
FOR UPDATE USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can delete requests" ON public.requests
FOR DELETE USING (is_org_admin(auth.uid(), organization_id));

-- Add triggers for updated_at
CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON public.announcements
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_public_holidays_updated_at BEFORE UPDATE ON public.public_holidays
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON public.teams
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_requests_updated_at BEFORE UPDATE ON public.requests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();