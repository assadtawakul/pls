-- Create upsells table for manager upsell tracking
CREATE TABLE public.upsells (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  created_by UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  engagement_type TEXT NOT NULL CHECK (engagement_type IN ('fixed_scope_extension', 'additional_hours', 'change_request', 'support_maintenance', 'adhoc_work')),
  estimated_hours INTEGER NOT NULL CHECK (estimated_hours > 0),
  comments TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create team_feedback table for monthly feedback
CREATE TABLE public.team_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  from_employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  to_employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  feedback_month DATE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(from_employee_id, to_employee_id, feedback_month)
);

-- Enable RLS
ALTER TABLE public.upsells ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_feedback ENABLE ROW LEVEL SECURITY;

-- Upsells policies
CREATE POLICY "Users can view upsells in their organization"
ON public.upsells FOR SELECT
USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Users can create upsells in their organization"
ON public.upsells FOR INSERT
WITH CHECK (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Users can update their own upsells"
ON public.upsells FOR UPDATE
USING (public.is_org_member(auth.uid(), organization_id));

-- Team feedback policies
CREATE POLICY "Users can view feedback in their organization"
ON public.team_feedback FOR SELECT
USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Users can create feedback in their organization"
ON public.team_feedback FOR INSERT
WITH CHECK (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Users can update their own feedback"
ON public.team_feedback FOR UPDATE
USING (public.is_org_member(auth.uid(), organization_id));

-- Add triggers for updated_at
CREATE TRIGGER update_upsells_updated_at
BEFORE UPDATE ON public.upsells
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_team_feedback_updated_at
BEFORE UPDATE ON public.team_feedback
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();