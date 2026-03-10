-- Create enum types for assets module
CREATE TYPE public.asset_status AS ENUM ('available', 'checked_out', 'maintenance', 'retired', 'reserved');
CREATE TYPE public.asset_condition AS ENUM ('excellent', 'good', 'fair', 'poor');
CREATE TYPE public.asset_event_type AS ENUM ('check_in', 'check_out', 'service', 'field_change', 'reservation', 'created', 'updated');
CREATE TYPE public.asset_service_type AS ENUM ('repair', 'maintenance', 'upgrade', 'inspection');

-- Asset Locations table
CREATE TABLE public.asset_locations (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    address TEXT,
    city TEXT,
    country TEXT,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enhanced Assets table
CREATE TABLE public.assets (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    asset_number TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    product_model TEXT,
    serial_number TEXT,
    group_name TEXT, -- Category group (e.g., IT Equipment, Furniture)
    subgroup TEXT, -- Subcategory (e.g., Laptops, Monitors)
    status public.asset_status NOT NULL DEFAULT 'available',
    condition public.asset_condition DEFAULT 'good',
    location_id UUID REFERENCES public.asset_locations(id),
    assigned_to UUID REFERENCES public.employees(id),
    purchase_date DATE,
    purchase_price DECIMAL(12, 2),
    warranty_expiry DATE,
    -- IT-specific fields
    ram TEXT,
    storage TEXT,
    hard_disk TEXT,
    device_generation TEXT,
    imei_1 TEXT,
    imei_2 TEXT,
    assigned_mobile_number TEXT,
    wifi_mac_address TEXT,
    install_os TEXT,
    -- Tracking fields
    known_issues TEXT,
    last_service_date DATE,
    upcoming_service_date DATE,
    checkin_due_date DATE,
    checkout_date TIMESTAMP WITH TIME ZONE,
    -- Extensibility
    custom_fields JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(organization_id, asset_number)
);

-- Asset Inventory (Consumables) table
CREATE TABLE public.asset_inventory (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    sku TEXT,
    category TEXT,
    description TEXT,
    quantity INTEGER NOT NULL DEFAULT 0,
    min_quantity INTEGER DEFAULT 0, -- Reorder threshold
    unit_cost DECIMAL(12, 2),
    location_id UUID REFERENCES public.asset_locations(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Asset Events (Audit Log) table
CREATE TABLE public.asset_events (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    event_type public.asset_event_type NOT NULL,
    performed_by UUID REFERENCES public.employees(id),
    previous_value JSONB,
    new_value JSONB,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Asset Reservations table
CREATE TABLE public.asset_reservations (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    reserved_by UUID NOT NULL REFERENCES public.employees(id),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', -- pending, confirmed, cancelled, completed
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Asset Services table
CREATE TABLE public.asset_services (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    asset_id UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
    service_type public.asset_service_type NOT NULL,
    description TEXT,
    cost DECIMAL(12, 2),
    performed_by TEXT, -- External vendor or internal team member
    performed_by_employee_id UUID REFERENCES public.employees(id),
    service_date DATE NOT NULL,
    next_service_date DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.asset_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_services ENABLE ROW LEVEL SECURITY;

-- RLS Policies for asset_locations
CREATE POLICY "Users can view asset locations in their organization"
ON public.asset_locations FOR SELECT
USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admins can manage asset locations"
ON public.asset_locations FOR ALL
USING (public.is_org_admin(auth.uid(), organization_id));

-- RLS Policies for assets
CREATE POLICY "Users can view assets in their organization"
ON public.assets FOR SELECT
USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admins can manage assets"
ON public.assets FOR ALL
USING (public.is_org_admin(auth.uid(), organization_id));

-- RLS Policies for asset_inventory
CREATE POLICY "Users can view inventory in their organization"
ON public.asset_inventory FOR SELECT
USING (public.is_org_member(auth.uid(), organization_id));

CREATE POLICY "Admins can manage inventory"
ON public.asset_inventory FOR ALL
USING (public.is_org_admin(auth.uid(), organization_id));

-- RLS Policies for asset_events
CREATE POLICY "Users can view asset events for assets in their organization"
ON public.asset_events FOR SELECT
USING (EXISTS (
    SELECT 1 FROM public.assets a 
    WHERE a.id = asset_events.asset_id 
    AND public.is_org_member(auth.uid(), a.organization_id)
));

CREATE POLICY "Admins can create asset events"
ON public.asset_events FOR INSERT
WITH CHECK (EXISTS (
    SELECT 1 FROM public.assets a 
    WHERE a.id = asset_events.asset_id 
    AND public.is_org_admin(auth.uid(), a.organization_id)
));

-- RLS Policies for asset_reservations
CREATE POLICY "Users can view reservations in their organization"
ON public.asset_reservations FOR SELECT
USING (EXISTS (
    SELECT 1 FROM public.assets a 
    WHERE a.id = asset_reservations.asset_id 
    AND public.is_org_member(auth.uid(), a.organization_id)
));

CREATE POLICY "Admins can manage reservations"
ON public.asset_reservations FOR ALL
USING (EXISTS (
    SELECT 1 FROM public.assets a 
    WHERE a.id = asset_reservations.asset_id 
    AND public.is_org_admin(auth.uid(), a.organization_id)
));

-- RLS Policies for asset_services
CREATE POLICY "Users can view services for assets in their organization"
ON public.asset_services FOR SELECT
USING (EXISTS (
    SELECT 1 FROM public.assets a 
    WHERE a.id = asset_services.asset_id 
    AND public.is_org_member(auth.uid(), a.organization_id)
));

CREATE POLICY "Admins can manage asset services"
ON public.asset_services FOR ALL
USING (EXISTS (
    SELECT 1 FROM public.assets a 
    WHERE a.id = asset_services.asset_id 
    AND public.is_org_admin(auth.uid(), a.organization_id)
));

-- Create triggers for updated_at
CREATE TRIGGER update_asset_locations_updated_at
BEFORE UPDATE ON public.asset_locations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_assets_updated_at
BEFORE UPDATE ON public.assets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_asset_inventory_updated_at
BEFORE UPDATE ON public.asset_inventory
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_asset_reservations_updated_at
BEFORE UPDATE ON public.asset_reservations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for better performance
CREATE INDEX idx_assets_organization_id ON public.assets(organization_id);
CREATE INDEX idx_assets_status ON public.assets(status);
CREATE INDEX idx_assets_assigned_to ON public.assets(assigned_to);
CREATE INDEX idx_assets_location_id ON public.assets(location_id);
CREATE INDEX idx_asset_events_asset_id ON public.asset_events(asset_id);
CREATE INDEX idx_asset_reservations_asset_id ON public.asset_reservations(asset_id);
CREATE INDEX idx_asset_services_asset_id ON public.asset_services(asset_id);
CREATE INDEX idx_asset_inventory_organization_id ON public.asset_inventory(organization_id);
CREATE INDEX idx_asset_locations_organization_id ON public.asset_locations(organization_id);