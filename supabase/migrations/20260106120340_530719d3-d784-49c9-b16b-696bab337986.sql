-- Create daily_reports table for employee daily report submissions
CREATE TABLE public.daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) NOT NULL,
  employee_id UUID REFERENCES public.employees(id) NOT NULL,
  title TEXT NOT NULL,
  report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  total_work_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
  break_minutes INTEGER DEFAULT 0,
  net_work_hours DECIMAL(5,2) NOT NULL DEFAULT 0,
  status TEXT DEFAULT 'submitted',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(employee_id, report_date)
);

-- Create daily_report_items table for project hour allocations
CREATE TABLE public.daily_report_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES public.daily_reports(id) ON DELETE CASCADE NOT NULL,
  project_id UUID REFERENCES public.projects(id),
  project_name TEXT NOT NULL,
  hours DECIMAL(5,2) NOT NULL,
  is_productive BOOLEAN DEFAULT true,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.daily_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_report_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for daily_reports
CREATE POLICY "Users can view their own reports"
  ON public.daily_reports FOR SELECT
  USING (employee_id IN (
    SELECT id FROM public.employees WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can create their own reports"
  ON public.daily_reports FOR INSERT
  WITH CHECK (employee_id IN (
    SELECT id FROM public.employees WHERE user_id = auth.uid()
  ));

CREATE POLICY "Org members can view org reports"
  ON public.daily_reports FOR SELECT
  USING (public.is_org_member(auth.uid(), organization_id));

-- RLS Policies for daily_report_items
CREATE POLICY "Users can view items of their reports"
  ON public.daily_report_items FOR SELECT
  USING (report_id IN (
    SELECT dr.id FROM public.daily_reports dr
    JOIN public.employees e ON dr.employee_id = e.id
    WHERE e.user_id = auth.uid()
  ));

CREATE POLICY "Users can create items for their reports"
  ON public.daily_report_items FOR INSERT
  WITH CHECK (report_id IN (
    SELECT dr.id FROM public.daily_reports dr
    JOIN public.employees e ON dr.employee_id = e.id
    WHERE e.user_id = auth.uid()
  ));

CREATE POLICY "Org members can view org report items"
  ON public.daily_report_items FOR SELECT
  USING (report_id IN (
    SELECT dr.id FROM public.daily_reports dr
    WHERE public.is_org_member(auth.uid(), dr.organization_id)
  ));

-- Trigger for updated_at
CREATE TRIGGER update_daily_reports_updated_at
  BEFORE UPDATE ON public.daily_reports
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();