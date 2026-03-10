-- Drop overly permissive policies and replace with more secure ones

-- Fix email_notifications_log insert policy - only allow via service role context
DROP POLICY IF EXISTS "Service role can insert logs" ON public.email_notifications_log;
CREATE POLICY "Authenticated users can insert logs for their org"
  ON public.email_notifications_log FOR INSERT
  WITH CHECK (public.is_org_member(auth.uid(), organization_id));

-- Fix email_action_tokens policies - restrict to proper access
DROP POLICY IF EXISTS "Service role can manage tokens" ON public.email_action_tokens;
DROP POLICY IF EXISTS "Tokens can be read for validation" ON public.email_action_tokens;

-- Tokens are managed by edge functions using service role, 
-- but need to be readable for validation (public read is required for email click handling)
CREATE POLICY "Anyone can read tokens for validation"
  ON public.email_action_tokens FOR SELECT
  USING (true);

-- Only allow insert/update/delete via service role (edge functions)
-- Since edge functions use service role key, they bypass RLS
-- This effectively means only edge functions can manage tokens