-- Create announcement_acknowledgments table
CREATE TABLE IF NOT EXISTS public.announcement_acknowledgments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  acknowledged_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  UNIQUE(announcement_id, employee_id)
);

-- Create star_of_month_acknowledgments table
CREATE TABLE IF NOT EXISTS public.star_of_month_acknowledgments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  star_id UUID NOT NULL REFERENCES public.stars_of_month(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  acknowledged_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  UNIQUE(star_id, employee_id)
);

-- Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_announcement_acks_employee ON public.announcement_acknowledgments(employee_id);
CREATE INDEX IF NOT EXISTS idx_announcement_acks_announcement ON public.announcement_acknowledgments(announcement_id);
CREATE INDEX IF NOT EXISTS idx_star_acks_employee ON public.star_of_month_acknowledgments(employee_id);
CREATE INDEX IF NOT EXISTS idx_star_acks_star ON public.star_of_month_acknowledgments(star_id);

-- Enable RLS
ALTER TABLE public.announcement_acknowledgments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.star_of_month_acknowledgments ENABLE ROW LEVEL SECURITY;

-- RLS policies for announcement_acknowledgments
CREATE POLICY "Users can view their own acknowledgments"
  ON public.announcement_acknowledgments FOR SELECT
  USING (
    employee_id IN (
      SELECT id FROM public.employees WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own acknowledgments"
  ON public.announcement_acknowledgments FOR INSERT
  WITH CHECK (
    employee_id IN (
      SELECT id FROM public.employees WHERE user_id = auth.uid()
    )
  );

-- RLS policies for star_of_month_acknowledgments
CREATE POLICY "Users can view their own star acknowledgments"
  ON public.star_of_month_acknowledgments FOR SELECT
  USING (
    employee_id IN (
      SELECT id FROM public.employees WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own star acknowledgments"
  ON public.star_of_month_acknowledgments FOR INSERT
  WITH CHECK (
    employee_id IN (
      SELECT id FROM public.employees WHERE user_id = auth.uid()
    )
  );

-- Enable realtime for these tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.announcement_acknowledgments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.star_of_month_acknowledgments;