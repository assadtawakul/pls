-- Add PMO as a first-class assignable department/system role
ALTER TYPE public.department_type ADD VALUE IF NOT EXISTS 'pmo';

-- Enable scheduler infrastructure for monthly leave quota emails
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Store sent automated/lifecycle notifications for idempotency and auditability
CREATE TABLE IF NOT EXISTS public.employee_notification_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  target_date DATE NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.employee_notification_log ENABLE ROW LEVEL SECURITY;

-- No client-side access is required initially; service-role/edge functions can bypass RLS.

CREATE INDEX IF NOT EXISTS idx_employee_notification_log_employee_type_date
  ON public.employee_notification_log (employee_id, notification_type, target_date DESC);

CREATE INDEX IF NOT EXISTS idx_employee_notification_log_org_created
  ON public.employee_notification_log (organization_id, created_at DESC);

-- Prevent duplicate monthly leave quota emails for the same employee/month
CREATE UNIQUE INDEX IF NOT EXISTS uq_employee_notification_monthly_leave
  ON public.employee_notification_log (employee_id, notification_type, target_date)
  WHERE notification_type = 'monthly_leave_quota' AND target_date IS NOT NULL;

-- Prevent duplicate lifecycle emails for the same employee/event date
CREATE UNIQUE INDEX IF NOT EXISTS uq_employee_notification_lifecycle
  ON public.employee_notification_log (employee_id, notification_type, target_date)
  WHERE notification_type IN (
    'promotion',
    'termination',
    'probation_completion',
    'internship_completion'
  ) AND target_date IS NOT NULL;