-- Create skills table
CREATE TABLE public.skills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create employee_skills junction table
CREATE TABLE public.employee_skills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  proficiency TEXT DEFAULT 'intermediate' CHECK (proficiency IN ('beginner', 'intermediate', 'advanced', 'expert')),
  years_experience NUMERIC DEFAULT 0,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(employee_id, skill_id)
);

-- Create stars_of_month table
CREATE TABLE public.stars_of_month (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  month DATE NOT NULL,
  reason TEXT,
  awarded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(organization_id, employee_id, month)
);

-- Create playbooks table for company policies
CREATE TABLE public.playbooks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  category TEXT DEFAULT 'general',
  is_published BOOLEAN DEFAULT false,
  created_by UUID REFERENCES public.profiles(id),
  updated_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stars_of_month ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbooks ENABLE ROW LEVEL SECURITY;

-- RLS policies for skills
CREATE POLICY "Org members can view skills" ON public.skills
  FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage skills" ON public.skills
  FOR ALL USING (is_org_admin(auth.uid(), organization_id));

-- RLS policies for employee_skills
CREATE POLICY "Org members can view employee skills" ON public.employee_skills
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM employees e 
      WHERE e.id = employee_skills.employee_id 
      AND is_org_member(auth.uid(), e.organization_id)
    )
  );

CREATE POLICY "Org admins can manage employee skills" ON public.employee_skills
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM employees e 
      WHERE e.id = employee_skills.employee_id 
      AND is_org_admin(auth.uid(), e.organization_id)
    )
  );

-- RLS policies for stars_of_month
CREATE POLICY "Org members can view stars" ON public.stars_of_month
  FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage stars" ON public.stars_of_month
  FOR ALL USING (is_org_admin(auth.uid(), organization_id));

-- RLS policies for playbooks
CREATE POLICY "Org members can view published playbooks" ON public.playbooks
  FOR SELECT USING (
    is_org_member(auth.uid(), organization_id) AND (is_published = true OR is_org_admin(auth.uid(), organization_id))
  );

CREATE POLICY "Org admins can manage playbooks" ON public.playbooks
  FOR ALL USING (is_org_admin(auth.uid(), organization_id));

-- Add updated_at triggers
CREATE TRIGGER update_skills_updated_at
  BEFORE UPDATE ON public.skills
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_playbooks_updated_at
  BEFORE UPDATE ON public.playbooks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();