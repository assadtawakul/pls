-- Resource shift requests table
CREATE TABLE resource_shift_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) NOT NULL,
  employee_id UUID REFERENCES employees(id) NOT NULL,
  from_project_id UUID REFERENCES projects(id),
  to_project_id UUID REFERENCES projects(id),
  from_manager_id UUID REFERENCES employees(id),
  to_manager_id UUID REFERENCES employees(id),
  requested_by UUID REFERENCES employees(id) NOT NULL,
  reason TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  approved_by UUID REFERENCES employees(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE resource_shift_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view org shift requests"
  ON resource_shift_requests FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Users can create shift requests"
  ON resource_shift_requests FOR INSERT
  WITH CHECK (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Users can update shift requests"
  ON resource_shift_requests FOR UPDATE
  USING (is_org_member(auth.uid(), organization_id));