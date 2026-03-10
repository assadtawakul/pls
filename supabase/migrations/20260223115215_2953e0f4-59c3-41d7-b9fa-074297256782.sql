
-- Enable pgcrypto for digest() function used in key generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================
-- Table: device_api_keys
-- =============================================
CREATE TABLE public.device_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  key_hash text NOT NULL,
  key_prefix text NOT NULL,
  device_name text NOT NULL,
  device_identifier text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  created_by uuid REFERENCES public.employees(id) ON DELETE SET NULL
);

CREATE INDEX idx_device_api_keys_key_hash ON public.device_api_keys (key_hash);
CREATE INDEX idx_device_api_keys_org ON public.device_api_keys (organization_id);

ALTER TABLE public.device_api_keys ENABLE ROW LEVEL SECURITY;

-- Org admins can do everything
CREATE POLICY "Org admins can manage device api keys"
  ON public.device_api_keys
  FOR ALL
  TO authenticated
  USING (public.is_org_admin(auth.uid(), organization_id))
  WITH CHECK (public.is_org_admin(auth.uid(), organization_id));

-- Ops members can view and create
CREATE POLICY "Ops members can view device api keys"
  ON public.device_api_keys
  FOR SELECT
  TO authenticated
  USING (public.is_ops_member(auth.uid(), organization_id));

CREATE POLICY "Ops members can insert device api keys"
  ON public.device_api_keys
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_ops_member(auth.uid(), organization_id));

CREATE POLICY "Ops members can update device api keys"
  ON public.device_api_keys
  FOR UPDATE
  TO authenticated
  USING (public.is_ops_member(auth.uid(), organization_id))
  WITH CHECK (public.is_ops_member(auth.uid(), organization_id));

-- =============================================
-- Table: device_sync_logs
-- =============================================
CREATE TABLE public.device_sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  api_key_id uuid REFERENCES public.device_api_keys(id) ON DELETE SET NULL,
  device_identifier text,
  request_payload jsonb,
  response_payload jsonb,
  entries_received int NOT NULL DEFAULT 0,
  entries_processed int NOT NULL DEFAULT 0,
  entries_skipped int NOT NULL DEFAULT 0,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_device_sync_logs_org ON public.device_sync_logs (organization_id);
CREATE INDEX idx_device_sync_logs_created ON public.device_sync_logs (created_at DESC);

ALTER TABLE public.device_sync_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org admins can view device sync logs"
  ON public.device_sync_logs
  FOR SELECT
  TO authenticated
  USING (public.is_org_admin(auth.uid(), organization_id));

CREATE POLICY "Ops members can view device sync logs"
  ON public.device_sync_logs
  FOR SELECT
  TO authenticated
  USING (public.is_ops_member(auth.uid(), organization_id));

-- =============================================
-- Function: generate_device_api_key
-- =============================================
CREATE OR REPLACE FUNCTION public.generate_device_api_key(
  _org_id uuid,
  _device_name text,
  _device_identifier text,
  _created_by uuid
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  raw_key text;
  hashed text;
  prefix text;
BEGIN
  raw_key := 'dk_' || encode(gen_random_bytes(32), 'base64');
  hashed := encode(digest(raw_key, 'sha256'), 'hex');
  prefix := substring(raw_key from 1 for 11);
  INSERT INTO public.device_api_keys (organization_id, key_hash, key_prefix, device_name, device_identifier, created_by)
  VALUES (_org_id, hashed, prefix, _device_name, _device_identifier, _created_by);
  RETURN raw_key;
END;
$$;
