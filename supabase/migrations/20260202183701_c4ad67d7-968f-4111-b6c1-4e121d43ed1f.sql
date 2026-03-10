-- Phase 1: Add lifecycle columns to team_feedback table
ALTER TABLE public.team_feedback 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'submitted',
ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES public.employees(id),
ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS review_notes TEXT,
ADD COLUMN IF NOT EXISTS panel_type TEXT DEFAULT 'manager';

-- Add check constraints for valid values
ALTER TABLE public.team_feedback 
ADD CONSTRAINT team_feedback_status_check CHECK (status IN ('draft', 'submitted', 'reviewed', 'completed')),
ADD CONSTRAINT team_feedback_panel_type_check CHECK (panel_type IN ('manager', 'ops'));

-- Create index for Ops queue queries
CREATE INDEX IF NOT EXISTS idx_team_feedback_ops_queue 
ON public.team_feedback (organization_id, status, panel_type) 
WHERE status = 'submitted' AND panel_type = 'manager';

-- Phase 2: Add unique constraint for project requests to prevent duplicates
CREATE UNIQUE INDEX IF NOT EXISTS unique_pending_project_request 
ON public.project_creation_requests (organization_id, LOWER(project_name), requested_by) 
WHERE status = 'pending';