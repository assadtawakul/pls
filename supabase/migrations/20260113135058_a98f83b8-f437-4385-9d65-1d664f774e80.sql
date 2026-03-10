-- ================================================
-- Phase 1: Fix Client CRUD - Add RLS policies for Ops department
-- ================================================

-- Allow Ops department members to insert clients
CREATE POLICY "Ops members can insert clients"
ON public.clients FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.user_id = auth.uid()
    AND e.department = 'ops'
    AND e.organization_id = clients.organization_id
  )
);

-- Allow Ops department members to update clients
CREATE POLICY "Ops members can update clients"
ON public.clients FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.user_id = auth.uid()
    AND e.department = 'ops'
    AND e.organization_id = clients.organization_id
  )
);

-- Allow Ops department members to delete clients
CREATE POLICY "Ops members can delete clients"
ON public.clients FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.user_id = auth.uid()
    AND e.department = 'ops'
    AND e.organization_id = clients.organization_id
  )
);

-- ================================================
-- Phase 2: Create Employee Feedback Requests table
-- ================================================

CREATE TABLE public.employee_feedback_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  manager_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'not_sent' CHECK (status IN ('pending', 'not_sent', 'received')),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  feedback_text TEXT,
  requested_at TIMESTAMPTZ,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.employee_feedback_requests ENABLE ROW LEVEL SECURITY;

-- RLS policies for feedback requests
CREATE POLICY "Organization members can view feedback requests"
ON public.employee_feedback_requests FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id FROM public.employees WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Ops members can manage feedback requests"
ON public.employee_feedback_requests FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.user_id = auth.uid()
    AND e.department = 'ops'
    AND e.organization_id = employee_feedback_requests.organization_id
  )
);

CREATE POLICY "Managers can update their assigned feedback requests"
ON public.employee_feedback_requests FOR UPDATE
USING (
  manager_id IN (
    SELECT id FROM public.employees WHERE user_id = auth.uid()
  )
);

-- Trigger for updated_at
CREATE TRIGGER update_employee_feedback_requests_updated_at
BEFORE UPDATE ON public.employee_feedback_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- ================================================
-- Phase 3: Create HR Credential Requests table
-- ================================================

CREATE TABLE public.hr_credential_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_name TEXT NOT NULL,
  designation TEXT NOT NULL,
  manager_name TEXT NOT NULL,
  id_card_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'action_required', 'completed')),
  provided_email TEXT,
  provided_password TEXT,
  requested_by UUID REFERENCES public.employees(id),
  requested_at TIMESTAMPTZ DEFAULT now(),
  responded_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.hr_credential_requests ENABLE ROW LEVEL SECURITY;

-- RLS policies for HR credential requests
CREATE POLICY "Organization members can view HR credential requests"
ON public.hr_credential_requests FOR SELECT
USING (
  organization_id IN (
    SELECT organization_id FROM public.employees WHERE user_id = auth.uid()
  )
);

CREATE POLICY "HR members can create credential requests"
ON public.hr_credential_requests FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.user_id = auth.uid()
    AND e.department = 'hr'
    AND e.organization_id = hr_credential_requests.organization_id
  )
);

CREATE POLICY "HR and Ops can update credential requests"
ON public.hr_credential_requests FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.employees e
    WHERE e.user_id = auth.uid()
    AND e.department IN ('hr', 'ops')
    AND e.organization_id = hr_credential_requests.organization_id
  )
);

-- Trigger for updated_at
CREATE TRIGGER update_hr_credential_requests_updated_at
BEFORE UPDATE ON public.hr_credential_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();