-- Create designations table
CREATE TABLE public.designations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  department TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(organization_id, name)
);

-- Enable RLS
ALTER TABLE public.designations ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view designations in their organization"
  ON public.designations FOR SELECT
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admins can manage designations"
  ON public.designations FOR ALL
  USING (public.is_org_admin(auth.uid(), organization_id));

-- Create designation_kpis table
CREATE TABLE public.designation_kpis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  designation_id UUID NOT NULL REFERENCES public.designations(id) ON DELETE CASCADE,
  kpi_name TEXT NOT NULL,
  weight INTEGER NOT NULL CHECK (weight >= 1 AND weight <= 100),
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.designation_kpis ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view KPIs in their organization"
  ON public.designation_kpis FOR SELECT
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admins can manage KPIs"
  ON public.designation_kpis FOR ALL
  USING (public.is_org_admin(auth.uid(), organization_id));

-- Create monthly_feedback_cycles table
CREATE TABLE public.monthly_feedback_cycles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  month DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'collecting' CHECK (status IN ('draft', 'collecting', 'completed', 'rolled_out')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  rolled_out_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(organization_id, month)
);

-- Enable RLS
ALTER TABLE public.monthly_feedback_cycles ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view cycles in their organization"
  ON public.monthly_feedback_cycles FOR SELECT
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admins can manage cycles"
  ON public.monthly_feedback_cycles FOR ALL
  USING (public.is_org_admin(auth.uid(), organization_id));

-- Create employee_monthly_feedback table
CREATE TABLE public.employee_monthly_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cycle_id UUID NOT NULL REFERENCES public.monthly_feedback_cycles(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  manager_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  designation_id UUID REFERENCES public.designations(id),
  designation_snapshot TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted')),
  comment TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(cycle_id, employee_id)
);

-- Enable RLS
ALTER TABLE public.employee_monthly_feedback ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view feedback in their organization"
  ON public.employee_monthly_feedback FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.monthly_feedback_cycles c
    WHERE c.id = cycle_id AND public.is_org_member(auth.uid(), c.organization_id)
  ));

CREATE POLICY "Managers can submit feedback for their reports"
  ON public.employee_monthly_feedback FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.id = manager_id AND e.user_id = auth.uid()
  ));

CREATE POLICY "Admins can manage all feedback"
  ON public.employee_monthly_feedback FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.monthly_feedback_cycles c
    WHERE c.id = cycle_id AND public.is_org_admin(auth.uid(), c.organization_id)
  ));

-- Create employee_feedback_kpi_ratings table
CREATE TABLE public.employee_feedback_kpi_ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  feedback_id UUID NOT NULL REFERENCES public.employee_monthly_feedback(id) ON DELETE CASCADE,
  kpi_id UUID NOT NULL REFERENCES public.designation_kpis(id) ON DELETE CASCADE,
  star_rating INTEGER NOT NULL CHECK (star_rating >= 1 AND star_rating <= 5),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(feedback_id, kpi_id)
);

-- Enable RLS
ALTER TABLE public.employee_feedback_kpi_ratings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view ratings in their organization"
  ON public.employee_feedback_kpi_ratings FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.employee_monthly_feedback f
    JOIN public.monthly_feedback_cycles c ON c.id = f.cycle_id
    WHERE f.id = feedback_id AND public.is_org_member(auth.uid(), c.organization_id)
  ));

CREATE POLICY "Managers can insert ratings for their feedback"
  ON public.employee_feedback_kpi_ratings FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.employee_monthly_feedback f
    JOIN public.employees e ON e.id = f.manager_id
    WHERE f.id = feedback_id AND e.user_id = auth.uid()
  ));

CREATE POLICY "Admins can manage all ratings"
  ON public.employee_feedback_kpi_ratings FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.employee_monthly_feedback f
    JOIN public.monthly_feedback_cycles c ON c.id = f.cycle_id
    WHERE f.id = feedback_id AND public.is_org_admin(auth.uid(), c.organization_id)
  ));

-- Create employee_daily_tags table
CREATE TABLE public.employee_daily_tags (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  tag_date DATE NOT NULL,
  tag_type TEXT NOT NULL CHECK (tag_type IN ('half_day', 'holiday', 'absent', 'late', 'early_leave', 'wfh')),
  notes TEXT,
  created_by UUID REFERENCES public.employees(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(employee_id, tag_date, tag_type)
);

-- Enable RLS
ALTER TABLE public.employee_daily_tags ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view tags in their organization"
  ON public.employee_daily_tags FOR SELECT
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admins can manage tags"
  ON public.employee_daily_tags FOR ALL
  USING (public.is_org_admin(auth.uid(), organization_id));

-- Add designation_id column to employees table
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS designation_id UUID REFERENCES public.designations(id);

-- Create triggers for updated_at
CREATE TRIGGER update_designations_updated_at
  BEFORE UPDATE ON public.designations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();