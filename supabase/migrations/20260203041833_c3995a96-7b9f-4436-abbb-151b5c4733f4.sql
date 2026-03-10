-- Add target_department column to requests table for routing
ALTER TABLE public.requests 
ADD COLUMN IF NOT EXISTS target_department text;

-- Add target_employee_id column (for line manager routing)
ALTER TABLE public.requests 
ADD COLUMN IF NOT EXISTS target_employee_id uuid REFERENCES public.employees(id);

-- Create an index for faster filtering
CREATE INDEX IF NOT EXISTS idx_requests_target_department ON public.requests(target_department);

-- Create function to auto-set target_department based on request type
CREATE OR REPLACE FUNCTION public.set_request_routing()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  employee_dept text;
  employee_manager_id uuid;
BEGIN
  -- Get the requesting employee's department and manager
  SELECT department, reports_to INTO employee_dept, employee_manager_id
  FROM public.employees
  WHERE id = NEW.requested_by;

  -- Set target department based on request type
  CASE NEW.type
    -- HR routed requests
    WHEN 'insurance_update', 'insurance_cancel', 'profile_change', 'engagement_change' THEN
      NEW.target_department := 'hr';
    -- Operations routed requests
    WHEN 'add_hours' THEN
      NEW.target_department := 'ops';
    -- Default: Line Manager routed requests
    ELSE
      -- If employee is in non-project department, route to director
      IF employee_dept IN ('ops', 'hr', 'finance', 'accounts', 'admin') THEN
        NEW.target_department := 'director';
      ELSE
        NEW.target_department := 'manager';
        NEW.target_employee_id := employee_manager_id;
      END IF;
  END CASE;

  RETURN NEW;
END;
$$;

-- Create trigger to auto-route requests
DROP TRIGGER IF EXISTS trigger_set_request_routing ON public.requests;
CREATE TRIGGER trigger_set_request_routing
  BEFORE INSERT ON public.requests
  FOR EACH ROW
  EXECUTE FUNCTION public.set_request_routing();