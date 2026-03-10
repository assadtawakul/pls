-- Add 'support' and 'inactive' to project_status enum
ALTER TYPE public.project_status ADD VALUE IF NOT EXISTS 'support';
ALTER TYPE public.project_status ADD VALUE IF NOT EXISTS 'inactive';