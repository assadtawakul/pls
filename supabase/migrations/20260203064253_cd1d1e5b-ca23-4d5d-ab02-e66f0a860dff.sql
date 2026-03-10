-- 1. Add role_description to project_assignments for custom role text
ALTER TABLE project_assignments ADD COLUMN IF NOT EXISTS role_description text;

-- 2. Add ratings column to team_feedback for storing star ratings as JSON
ALTER TABLE team_feedback ADD COLUMN IF NOT EXISTS ratings jsonb;

-- 3. Create general_feedback table for HR feedback collection
CREATE TABLE IF NOT EXISTS general_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) NOT NULL,
  employee_id uuid REFERENCES employees(id) NOT NULL,
  type text NOT NULL CHECK (type IN ('suggestion', 'complaint', 'appreciation', 'other')),
  message text NOT NULL,
  status text DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'archived')),
  created_at timestamptz DEFAULT now(),
  reviewed_by uuid REFERENCES employees(id),
  reviewed_at timestamptz,
  review_notes text
);

-- Enable RLS on general_feedback
ALTER TABLE general_feedback ENABLE ROW LEVEL SECURITY;

-- RLS policies for general_feedback
CREATE POLICY "Org members can view feedback" ON general_feedback
  FOR SELECT USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Employees can create own feedback" ON general_feedback
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM employees WHERE id = employee_id AND user_id = auth.uid())
  );

CREATE POLICY "HR/Ops can update feedback" ON general_feedback
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE user_id = auth.uid() 
      AND organization_id = general_feedback.organization_id 
      AND department IN ('hr', 'ops')
      AND status = 'active'
    )
  );