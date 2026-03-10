-- Create biometric device status enum
CREATE TYPE public.biometric_device_status AS ENUM ('connected', 'disconnected', 'error');

-- Create biometric connection mode enum
CREATE TYPE public.biometric_connection_mode AS ENUM ('direct_lan', 'middleware');

-- Create biometric punch type enum
CREATE TYPE public.biometric_punch_type AS ENUM ('check_in', 'check_out', 'break_start', 'break_end');

-- Create biometric sync status enum
CREATE TYPE public.biometric_sync_status AS ENUM ('success', 'partial', 'failed');

-- Create biometric_devices table
CREATE TABLE public.biometric_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    device_name TEXT NOT NULL,
    device_brand TEXT NOT NULL DEFAULT 'ZKTeco',
    ip_address TEXT NOT NULL,
    port INTEGER NOT NULL DEFAULT 4370,
    serial_number TEXT,
    connection_mode public.biometric_connection_mode NOT NULL DEFAULT 'direct_lan',
    status public.biometric_device_status NOT NULL DEFAULT 'disconnected',
    last_connected_at TIMESTAMP WITH TIME ZONE,
    credentials_encrypted TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(organization_id, ip_address, port)
);

-- Create biometric_sync_settings table
CREATE TABLE public.biometric_sync_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE UNIQUE,
    auto_sync_enabled BOOLEAN NOT NULL DEFAULT false,
    sync_frequency_minutes INTEGER NOT NULL DEFAULT 30,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create biometric_raw_logs table (for audit)
CREATE TABLE public.biometric_raw_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    device_id UUID NOT NULL REFERENCES public.biometric_devices(id) ON DELETE CASCADE,
    biometric_id TEXT NOT NULL,
    punch_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    punch_type public.biometric_punch_type,
    raw_data JSONB,
    processed BOOLEAN NOT NULL DEFAULT false,
    employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
    attendance_id UUID REFERENCES public.attendance(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(device_id, biometric_id, punch_timestamp)
);

-- Create biometric_sync_logs table
CREATE TABLE public.biometric_sync_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    device_id UUID REFERENCES public.biometric_devices(id) ON DELETE SET NULL,
    device_name TEXT,
    sync_started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    sync_ended_at TIMESTAMP WITH TIME ZONE,
    status public.biometric_sync_status NOT NULL DEFAULT 'success',
    records_fetched INTEGER DEFAULT 0,
    records_processed INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    error_message TEXT,
    error_details JSONB,
    sync_type TEXT DEFAULT 'manual',
    date_range_start DATE,
    date_range_end DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add biometric_id to employees table
ALTER TABLE public.employees ADD COLUMN biometric_id TEXT;
ALTER TABLE public.employees ADD CONSTRAINT employees_biometric_id_unique UNIQUE(organization_id, biometric_id);

-- Add source column to attendance table to track biometric vs manual
ALTER TABLE public.attendance ADD COLUMN source TEXT DEFAULT 'manual';
ALTER TABLE public.attendance ADD COLUMN is_locked BOOLEAN DEFAULT false;
ALTER TABLE public.attendance ADD COLUMN biometric_raw_log_id UUID REFERENCES public.biometric_raw_logs(id) ON DELETE SET NULL;

-- Enable RLS on all new tables
ALTER TABLE public.biometric_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biometric_sync_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biometric_raw_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biometric_sync_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for biometric_devices
CREATE POLICY "Org admins can manage biometric devices"
ON public.biometric_devices FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view biometric devices"
ON public.biometric_devices FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

-- RLS Policies for biometric_sync_settings
CREATE POLICY "Org admins can manage sync settings"
ON public.biometric_sync_settings FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view sync settings"
ON public.biometric_sync_settings FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

-- RLS Policies for biometric_raw_logs
CREATE POLICY "Org admins can manage raw logs"
ON public.biometric_raw_logs FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view raw logs"
ON public.biometric_raw_logs FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

-- RLS Policies for biometric_sync_logs
CREATE POLICY "Org admins can manage sync logs"
ON public.biometric_sync_logs FOR ALL
USING (is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Org members can view sync logs"
ON public.biometric_sync_logs FOR SELECT
USING (is_org_member(auth.uid(), organization_id));

-- Create triggers for updated_at
CREATE TRIGGER update_biometric_devices_updated_at
BEFORE UPDATE ON public.biometric_devices
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_biometric_sync_settings_updated_at
BEFORE UPDATE ON public.biometric_sync_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_biometric_devices_org ON public.biometric_devices(organization_id);
CREATE INDEX idx_biometric_raw_logs_device ON public.biometric_raw_logs(device_id);
CREATE INDEX idx_biometric_raw_logs_biometric_id ON public.biometric_raw_logs(biometric_id);
CREATE INDEX idx_biometric_raw_logs_timestamp ON public.biometric_raw_logs(punch_timestamp);
CREATE INDEX idx_biometric_sync_logs_org ON public.biometric_sync_logs(organization_id);
CREATE INDEX idx_employees_biometric_id ON public.employees(biometric_id) WHERE biometric_id IS NOT NULL;