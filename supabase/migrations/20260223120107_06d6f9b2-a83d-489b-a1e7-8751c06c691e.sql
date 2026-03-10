CREATE OR REPLACE FUNCTION public.generate_device_api_key(
  _org_id uuid, _device_name text, _device_identifier text, _created_by uuid
) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  raw_key text;
  hashed text;
  prefix text;
BEGIN
  raw_key := 'dk_' || encode(extensions.gen_random_bytes(32), 'base64');
  hashed := encode(extensions.digest(raw_key, 'sha256'), 'hex');
  prefix := substring(raw_key from 1 for 11);
  INSERT INTO public.device_api_keys (organization_id, key_hash, key_prefix, device_name, device_identifier, created_by)
  VALUES (_org_id, hashed, prefix, _device_name, _device_identifier, _created_by);
  RETURN raw_key;
END;
$$;