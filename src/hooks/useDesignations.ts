import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

export interface Designation {
  id: string;
  organization_id: string;
  name: string;
  department: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Default designations to seed for new organizations
export const DEFAULT_DESIGNATIONS = [
  "Software Engineer",
  "QA Engineer",
  "UI/UX Designer",
  "Associate Product Manager (APM)",
  "Product Manager (PM)",
  "Engineering Manager (EM)",
  "Business Analyst",
  "Business Development (Bidding / Fast Sales)",
  "Sales - Account Executive",
  "Sales - LinkedIn Team",
  "SDR",
  "Misc Team",
  "Recruitment Team",
  "Research Team (Data Entry / Research Executive)",
  "Growth Executive",
];

export function useDesignations() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["designations", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("designations")
        .select("*")
        .eq("organization_id", organization.id)
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      return data as Designation[];
    },
    enabled: !!organization?.id,
  });

  const createDesignation = useMutation({
    mutationFn: async (name: string) => {
      if (!organization?.id) throw new Error("No organization");

      const { data, error } = await supabase
        .from("designations")
        .insert({
          organization_id: organization.id,
          name,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["designations"] });
    },
  });

  const seedDefaultDesignations = useMutation({
    mutationFn: async () => {
      if (!organization?.id) throw new Error("No organization");

      const insertData = DEFAULT_DESIGNATIONS.map((name) => ({
        organization_id: organization.id,
        name,
      }));

      const { data, error } = await supabase
        .from("designations")
        .upsert(insertData, { onConflict: "organization_id,name" })
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["designations"] });
    },
  });

  return {
    designations: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createDesignation,
    seedDefaultDesignations,
  };
}
