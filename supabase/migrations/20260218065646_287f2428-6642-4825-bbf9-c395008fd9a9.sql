-- Add on_notice_period to employee_status enum
ALTER TYPE employee_status ADD VALUE IF NOT EXISTS 'on_notice_period';
