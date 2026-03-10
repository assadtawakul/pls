-- Guard project creation requests against terminal-state regression
CREATE OR REPLACE FUNCTION public.guard_project_creation_request_terminal_state()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP <> 'UPDATE' THEN
    RETURN NEW;
  END IF;

  IF OLD.status IN ('approved', 'rejected') AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'project_creation_requests in terminal state (%) cannot transition to (%)', OLD.status, NEW.status;
  END IF;

  IF COALESCE(OLD.created_project_id, NEW.created_project_id) IS NOT NULL AND NEW.status = 'rejected' THEN
    RAISE EXCEPTION 'project_creation_requests with a created project cannot be rejected';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_project_creation_request_terminal_state ON public.project_creation_requests;

CREATE TRIGGER trg_guard_project_creation_request_terminal_state
BEFORE UPDATE ON public.project_creation_requests
FOR EACH ROW
EXECUTE FUNCTION public.guard_project_creation_request_terminal_state();

-- Improve token auditability and sibling-token invalidation performance
ALTER TABLE public.email_action_tokens
ADD COLUMN IF NOT EXISTS processed_action text,
ADD COLUMN IF NOT EXISTS processed_at timestamp with time zone;

CREATE INDEX IF NOT EXISTS idx_email_action_tokens_entity_used_at
ON public.email_action_tokens (entity_type, entity_id, used_at);

CREATE INDEX IF NOT EXISTS idx_email_action_tokens_entity_action_used_at
ON public.email_action_tokens (entity_type, entity_id, action_type, used_at);