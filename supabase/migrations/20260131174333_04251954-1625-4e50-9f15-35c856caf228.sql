-- Email notification preferences per employee
CREATE TABLE public.email_notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  notification_type TEXT NOT NULL,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(employee_id, notification_type)
);

-- Email notification logs for tracking
CREATE TABLE public.email_notifications_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  recipient_email TEXT NOT NULL,
  recipient_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  notification_type TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  sent_at TIMESTAMPTZ,
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Secure action tokens for one-click email actions
CREATE TABLE public.email_action_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT UNIQUE NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('approve', 'reject')),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  created_by UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_email_prefs_employee ON public.email_notification_preferences(employee_id);
CREATE INDEX idx_email_prefs_org ON public.email_notification_preferences(organization_id);
CREATE INDEX idx_email_logs_org ON public.email_notifications_log(organization_id);
CREATE INDEX idx_email_logs_recipient ON public.email_notifications_log(recipient_id);
CREATE INDEX idx_email_logs_type ON public.email_notifications_log(notification_type);
CREATE INDEX idx_email_tokens_token ON public.email_action_tokens(token);
CREATE INDEX idx_email_tokens_entity ON public.email_action_tokens(entity_type, entity_id);

-- Enable RLS
ALTER TABLE public.email_notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_notifications_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_action_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policies for email_notification_preferences
CREATE POLICY "Users can view own preferences"
  ON public.email_notification_preferences FOR SELECT
  USING (employee_id IN (
    SELECT id FROM public.employees WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update own preferences"
  ON public.email_notification_preferences FOR UPDATE
  USING (employee_id IN (
    SELECT id FROM public.employees WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own preferences"
  ON public.email_notification_preferences FOR INSERT
  WITH CHECK (employee_id IN (
    SELECT id FROM public.employees WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can delete own preferences"
  ON public.email_notification_preferences FOR DELETE
  USING (employee_id IN (
    SELECT id FROM public.employees WHERE user_id = auth.uid()
  ));

-- RLS Policies for email_notifications_log
CREATE POLICY "Org members can view logs"
  ON public.email_notifications_log FOR SELECT
  USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Service role can insert logs"
  ON public.email_notifications_log FOR INSERT
  WITH CHECK (true);

-- RLS Policies for email_action_tokens (tokens need to be accessible for validation)
CREATE POLICY "Tokens can be read for validation"
  ON public.email_action_tokens FOR SELECT
  USING (true);

CREATE POLICY "Service role can manage tokens"
  ON public.email_action_tokens FOR ALL
  USING (true);

-- Add updated_at trigger for preferences
CREATE TRIGGER update_email_notification_preferences_updated_at
  BEFORE UPDATE ON public.email_notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();