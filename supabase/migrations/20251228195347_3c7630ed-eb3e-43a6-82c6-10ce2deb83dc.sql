-- Helpdesk categories for Operations customization
CREATE TABLE public.helpdesk_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT DEFAULT 'HelpCircle',
  is_active BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Helpdesk tickets
CREATE TABLE public.helpdesk_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) NOT NULL,
  ticket_number TEXT NOT NULL,
  category_id UUID REFERENCES public.helpdesk_categories(id),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'open',
  submitted_by UUID REFERENCES public.employees(id) NOT NULL,
  assigned_to UUID REFERENCES public.employees(id),
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Ticket responses/comments
CREATE TABLE public.helpdesk_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID REFERENCES public.helpdesk_tickets(id) ON DELETE CASCADE NOT NULL,
  responder_id UUID REFERENCES public.employees(id),
  message TEXT NOT NULL,
  is_internal BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Employee assets table
CREATE TABLE public.employee_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) NOT NULL,
  employee_id UUID REFERENCES public.employees(id) NOT NULL,
  asset_name TEXT NOT NULL,
  asset_type TEXT NOT NULL,
  serial_number TEXT,
  assigned_date DATE DEFAULT CURRENT_DATE,
  return_date DATE,
  condition TEXT DEFAULT 'good',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all new tables
ALTER TABLE public.helpdesk_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.helpdesk_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.helpdesk_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_assets ENABLE ROW LEVEL SECURITY;

-- RLS policies for helpdesk_categories
CREATE POLICY "Org members can view categories" ON public.helpdesk_categories
  FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage categories" ON public.helpdesk_categories
  FOR ALL USING (is_org_admin(auth.uid(), organization_id));

-- RLS policies for helpdesk_tickets
CREATE POLICY "Org members can view tickets" ON public.helpdesk_tickets
  FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org members can create tickets" ON public.helpdesk_tickets
  FOR INSERT WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage tickets" ON public.helpdesk_tickets
  FOR UPDATE USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org admins can delete tickets" ON public.helpdesk_tickets
  FOR DELETE USING (is_org_admin(auth.uid(), organization_id));

-- RLS policies for helpdesk_responses
CREATE POLICY "Org members can view responses" ON public.helpdesk_responses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.helpdesk_tickets t 
      WHERE t.id = helpdesk_responses.ticket_id 
      AND is_org_member(auth.uid(), t.organization_id)
    )
  );

CREATE POLICY "Org members can add responses" ON public.helpdesk_responses
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.helpdesk_tickets t 
      WHERE t.id = helpdesk_responses.ticket_id 
      AND is_org_member(auth.uid(), t.organization_id)
    )
  );

-- RLS policies for employee_assets
CREATE POLICY "Org members can view assets" ON public.employee_assets
  FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage assets" ON public.employee_assets
  FOR ALL USING (is_org_admin(auth.uid(), organization_id));

-- Add triggers for updated_at
CREATE TRIGGER update_helpdesk_categories_updated_at
  BEFORE UPDATE ON public.helpdesk_categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_helpdesk_tickets_updated_at
  BEFORE UPDATE ON public.helpdesk_tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employee_assets_updated_at
  BEFORE UPDATE ON public.employee_assets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();