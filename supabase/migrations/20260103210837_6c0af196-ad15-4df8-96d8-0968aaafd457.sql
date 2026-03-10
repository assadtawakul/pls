-- Add stage tracking columns to offboarding_requests table
ALTER TABLE public.offboarding_requests
ADD COLUMN IF NOT EXISTS current_stage text DEFAULT 'manager' CHECK (current_stage IN ('manager', 'it_admin', 'accounts', 'hr', 'completed')),
ADD COLUMN IF NOT EXISTS manager_completed_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS manager_completed_by uuid REFERENCES public.employees(id),
ADD COLUMN IF NOT EXISTS manager_notes text,
ADD COLUMN IF NOT EXISTS it_admin_completed_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS it_admin_completed_by uuid REFERENCES public.employees(id),
ADD COLUMN IF NOT EXISTS it_admin_notes text,
ADD COLUMN IF NOT EXISTS accounts_completed_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS accounts_completed_by uuid REFERENCES public.employees(id),
ADD COLUMN IF NOT EXISTS accounts_notes text,
ADD COLUMN IF NOT EXISTS hr_completed_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS hr_completed_by uuid REFERENCES public.employees(id),
ADD COLUMN IF NOT EXISTS hr_notes text;