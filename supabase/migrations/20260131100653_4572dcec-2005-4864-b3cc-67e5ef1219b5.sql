-- Add td_report_enabled column to employees table
ALTER TABLE employees ADD COLUMN IF NOT EXISTS td_report_enabled BOOLEAN DEFAULT true;

-- Create account closing checklist items table
CREATE TABLE IF NOT EXISTS account_closing_checklist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) NOT NULL,
  name TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE account_closing_checklist_items ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for account_closing_checklist_items
CREATE POLICY "Users can view checklist items in their organization"
ON account_closing_checklist_items FOR SELECT
USING (organization_id IN (
  SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
));

CREATE POLICY "Users can create checklist items in their organization"
ON account_closing_checklist_items FOR INSERT
WITH CHECK (organization_id IN (
  SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
));

CREATE POLICY "Users can update checklist items in their organization"
ON account_closing_checklist_items FOR UPDATE
USING (organization_id IN (
  SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
));

CREATE POLICY "Users can delete checklist items in their organization"
ON account_closing_checklist_items FOR DELETE
USING (organization_id IN (
  SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
));

-- Create employee account closing table
CREATE TABLE IF NOT EXISTS employee_account_closing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES employees(id) NOT NULL,
  organization_id UUID REFERENCES organizations(id) NOT NULL,
  approved_by UUID REFERENCES employees(id),
  approved_at TIMESTAMPTZ,
  checklist JSONB DEFAULT '[]'::jsonb,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE employee_account_closing ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for employee_account_closing
CREATE POLICY "Users can view account closings in their organization"
ON employee_account_closing FOR SELECT
USING (organization_id IN (
  SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
));

CREATE POLICY "Users can create account closings in their organization"
ON employee_account_closing FOR INSERT
WITH CHECK (organization_id IN (
  SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
));

CREATE POLICY "Users can update account closings in their organization"
ON employee_account_closing FOR UPDATE
USING (organization_id IN (
  SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
));

-- Add committed_hours and current_hours to project_assignments
ALTER TABLE project_assignments 
  ADD COLUMN IF NOT EXISTS committed_hours NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS current_hours NUMERIC DEFAULT 0;