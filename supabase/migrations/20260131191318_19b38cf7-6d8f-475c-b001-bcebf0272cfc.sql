-- Email configurations table for managing notification templates
CREATE TABLE email_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) NOT NULL,
  notification_type TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  subject_template TEXT NOT NULL,
  body_template TEXT,
  is_enabled BOOLEAN DEFAULT true,
  has_action_buttons BOOLEAN DEFAULT false,
  available_placeholders JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(organization_id, notification_type)
);

-- Add committed_hours to resource_shift_requests
ALTER TABLE resource_shift_requests ADD COLUMN IF NOT EXISTS committed_hours INTEGER;

-- Enable RLS
ALTER TABLE email_configurations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for email_configurations
CREATE POLICY "Org members can view email configurations"
  ON email_configurations FOR SELECT
  USING (is_org_member(auth.uid(), organization_id));

CREATE POLICY "Org admins can manage email configurations"
  ON email_configurations FOR ALL
  USING (is_org_admin(auth.uid(), organization_id));

-- Trigger for updated_at
CREATE TRIGGER update_email_configurations_updated_at
  BEFORE UPDATE ON email_configurations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();