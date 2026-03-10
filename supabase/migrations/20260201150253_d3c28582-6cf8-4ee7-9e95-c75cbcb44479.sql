-- Add department routing columns to helpdesk_tickets
ALTER TABLE helpdesk_tickets 
ADD COLUMN IF NOT EXISTS target_department TEXT DEFAULT 'ops',
ADD COLUMN IF NOT EXISTS transferred_from_department TEXT,
ADD COLUMN IF NOT EXISTS transferred_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS transferred_by UUID REFERENCES employees(id),
ADD COLUMN IF NOT EXISTS transfer_notes TEXT;

-- Add index for department filtering
CREATE INDEX IF NOT EXISTS idx_helpdesk_tickets_target_department ON helpdesk_tickets(target_department);

-- Add comment for documentation
COMMENT ON COLUMN helpdesk_tickets.target_department IS 'Department responsible for handling this ticket: ops, hr, accounts, finance, admin';