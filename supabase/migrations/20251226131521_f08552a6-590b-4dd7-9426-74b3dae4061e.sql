-- Create leave_quota table for tracking employee leave balances
CREATE TABLE public.leave_quota (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
  annual_leaves INTEGER DEFAULT 20,
  sick_leaves INTEGER DEFAULT 10,
  casual_leaves INTEGER DEFAULT 5,
  used_annual INTEGER DEFAULT 0,
  used_sick INTEGER DEFAULT 0,
  used_casual INTEGER DEFAULT 0,
  carry_forward INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(employee_id, year)
);

-- Create referral_bonuses table for tracking employee referrals
CREATE TABLE public.referral_bonuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  referrer_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  referred_employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  referred_name TEXT NOT NULL,
  referred_email TEXT,
  bonus_amount DECIMAL(10,2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'rejected')),
  referral_date DATE DEFAULT CURRENT_DATE,
  payment_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create marriage_bonuses table for tracking marriage bonus claims
CREATE TABLE public.marriage_bonuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  marriage_date DATE NOT NULL,
  bonus_amount DECIMAL(10,2) NOT NULL DEFAULT 10000,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid', 'rejected')),
  claim_date DATE DEFAULT CURRENT_DATE,
  payment_date DATE,
  notes TEXT,
  approved_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create project_billing_terms table for project billing configuration
CREATE TABLE public.project_billing_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE UNIQUE,
  billing_type TEXT DEFAULT 'hourly' CHECK (billing_type IN ('hourly', 'fixed', 'milestone')),
  hourly_rate DECIMAL(10,2),
  fixed_amount DECIMAL(10,2),
  currency TEXT DEFAULT 'USD',
  payment_terms TEXT DEFAULT 'net_30' CHECK (payment_terms IN ('net_15', 'net_30', 'net_45', 'net_60', 'immediate')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all new tables
ALTER TABLE public.leave_quota ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marriage_bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_billing_terms ENABLE ROW LEVEL SECURITY;

-- RLS Policies for leave_quota
CREATE POLICY "Org members can view leave quota"
ON public.leave_quota FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage leave quota"
ON public.leave_quota FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

-- RLS Policies for referral_bonuses
CREATE POLICY "Org members can view referral bonuses"
ON public.referral_bonuses FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage referral bonuses"
ON public.referral_bonuses FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

-- RLS Policies for marriage_bonuses
CREATE POLICY "Org members can view marriage bonuses"
ON public.marriage_bonuses FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage marriage bonuses"
ON public.marriage_bonuses FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

-- RLS Policies for project_billing_terms
CREATE POLICY "Org members can view billing terms"
ON public.project_billing_terms FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.projects p 
  WHERE p.id = project_billing_terms.project_id 
  AND is_org_member(auth.uid(), p.organization_id)
));

CREATE POLICY "Org admins can manage billing terms"
ON public.project_billing_terms FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.projects p 
  WHERE p.id = project_billing_terms.project_id 
  AND is_org_admin(auth.uid(), p.organization_id)
));

-- Add triggers for updated_at
CREATE TRIGGER update_leave_quota_updated_at
BEFORE UPDATE ON public.leave_quota
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_referral_bonuses_updated_at
BEFORE UPDATE ON public.referral_bonuses
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_marriage_bonuses_updated_at
BEFORE UPDATE ON public.marriage_bonuses
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_project_billing_terms_updated_at
BEFORE UPDATE ON public.project_billing_terms
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();