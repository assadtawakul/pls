-- Add credentials JSONB column to hr_credential_requests for multiple credential types
ALTER TABLE hr_credential_requests 
ADD COLUMN IF NOT EXISTS credentials JSONB DEFAULT '[]';

-- Add estimated_hours and utilized_hours to team_members for hour tracking
ALTER TABLE team_members 
ADD COLUMN IF NOT EXISTS estimated_hours DECIMAL(5,2) DEFAULT 0;

ALTER TABLE team_members 
ADD COLUMN IF NOT EXISTS utilized_hours DECIMAL(5,2) DEFAULT 0;

-- Add team_lead_id to teams table
ALTER TABLE teams 
ADD COLUMN IF NOT EXISTS team_lead_id UUID REFERENCES employees(id) ON DELETE SET NULL;