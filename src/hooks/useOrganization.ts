import { supabase } from "@/integrations/supabase/client";

interface CreateOrganizationData {
  name: string;
  industry?: string;
  companySize?: string;
  country?: string;
  timezone?: string;
  address?: string;
}

export async function createOrganization(data: CreateOrganizationData, userId: string) {
  // Create the organization
  const { data: organization, error: orgError } = await supabase
    .from("organizations")
    .insert({
      name: data.name,
      industry: data.industry,
      company_size: data.companySize,
      country: data.country,
      timezone: data.timezone,
      address: data.address,
    })
    .select()
    .single();

  if (orgError) throw orgError;

  // Add the user as owner of the organization
  const { error: memberError } = await supabase
    .from("organization_members")
    .insert({
      organization_id: organization.id,
      user_id: userId,
      role: "owner",
    });

  if (memberError) throw memberError;

  return organization;
}

export async function getUserOrganizations(userId: string) {
  const { data, error } = await supabase
    .from("organization_members")
    .select(`
      role,
      organization:organizations(*)
    `)
    .eq("user_id", userId);

  if (error) throw error;
  return data;
}
