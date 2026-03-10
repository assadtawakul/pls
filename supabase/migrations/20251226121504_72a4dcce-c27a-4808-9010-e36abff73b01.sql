-- Create organization for existing user
INSERT INTO public.organizations (id, name, industry, company_size, country)
VALUES (
  gen_random_uuid(),
  'PureLogics',
  'Technology',
  '50-200',
  'Pakistan'
);

-- Add user as owner of the organization
INSERT INTO public.organization_members (user_id, organization_id, role)
SELECT 
  '239c58c6-cb95-47d7-aa59-dedc2bf7aecc'::uuid,
  id,
  'owner'
FROM public.organizations
WHERE name = 'PureLogics';