-- Create persistent in-app notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  recipient_employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  target_route TEXT,
  entity_type TEXT,
  entity_id UUID,
  action_type TEXT,
  action_label TEXT,
  action_url TEXT,
  action_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_actionable BOOLEAN NOT NULL DEFAULT false,
  priority TEXT NOT NULL DEFAULT 'normal',
  read_at TIMESTAMPTZ,
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_recipient_created_at
  ON public.notifications (recipient_employee_id, created_at DESC);

CREATE INDEX idx_notifications_org_created_at
  ON public.notifications (organization_id, created_at DESC);

CREATE INDEX idx_notifications_unread_recipient
  ON public.notifications (recipient_employee_id, created_at DESC)
  WHERE read_at IS NULL AND archived_at IS NULL;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view their own notifications"
ON public.notifications
FOR SELECT
USING (
  recipient_employee_id IN (
    SELECT e.id
    FROM public.employees e
    WHERE e.user_id = auth.uid()
  )
);

CREATE POLICY "Employees can update their own notifications"
ON public.notifications
FOR UPDATE
USING (
  recipient_employee_id IN (
    SELECT e.id
    FROM public.employees e
    WHERE e.user_id = auth.uid()
  )
)
WITH CHECK (
  recipient_employee_id IN (
    SELECT e.id
    FROM public.employees e
    WHERE e.user_id = auth.uid()
  )
);

CREATE POLICY "Org admins HR and Ops can view organization notifications"
ON public.notifications
FOR SELECT
USING (
  public.is_org_admin(auth.uid(), organization_id)
  OR public.is_hr_member(auth.uid(), organization_id)
  OR public.is_ops_member(auth.uid(), organization_id)
);

CREATE TRIGGER update_notifications_updated_at
BEFORE UPDATE ON public.notifications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();