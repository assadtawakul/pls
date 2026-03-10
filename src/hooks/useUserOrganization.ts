import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Organization {
  id: string;
  name: string;
  industry: string | null;
  company_size: string | null;
  country: string | null;
  timezone: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  created_at: string;
  updated_at: string;
}

export function useUserOrganization() {
  const { user } = useAuth();

  const { data: membership, isLoading: membershipLoading, error: membershipError, refetch } = useQuery({
    queryKey: ["user-organization-membership", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      const { data, error } = await supabase
        .from("organization_members")
        .select(`
          id,
          organization_id,
          user_id,
          role,
          created_at,
          updated_at,
          organizations (
            id,
            name,
            industry,
            company_size,
            country,
            timezone,
            address,
            created_at,
            updated_at
          )
        `)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const organization = membership?.organizations as Organization | null;
  const role = membership?.role as 'owner' | 'admin' | 'member' | null;

  return {
    organization,
    membership,
    role,
    isLoading: membershipLoading,
    error: membershipError,
    hasOrganization: !!organization,
    isOwner: role === 'owner',
    isAdmin: role === 'owner' || role === 'admin',
    refetch,
  };
}

export async function createOrganization(name: string, userId: string) {
  // Create organization
  const { data: org, error: orgError } = await supabase
    .from("organizations")
    .insert({ name })
    .select()
    .single();

  if (orgError) throw orgError;

  // Add user as owner
  const { error: memberError } = await supabase
    .from("organization_members")
    .insert({
      organization_id: org.id,
      user_id: userId,
      role: 'owner',
    });

  if (memberError) throw memberError;

  return org;
}
