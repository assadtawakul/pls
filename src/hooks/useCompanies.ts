import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

interface Company {
  id: string;
  organization_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  industry: string | null;
  country: string | null;
  city: string | null;
  address: string | null;
  description: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

type CompanyInsert = {
  name: string;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  industry?: string | null;
  country?: string | null;
  city?: string | null;
  address?: string | null;
  description?: string | null;
  status?: string;
};
type CompanyUpdate = Partial<CompanyInsert> & { id: string };

export function useCompanies() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["companies", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("companies")
        .select("*")
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Company[];
    },
    enabled: !!organization?.id,
  });

  // Real-time subscription
  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("companies-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "companies",
          filter: `organization_id=eq.${organization.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["companies", organization.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createCompany = useMutation({
    mutationFn: async (company: CompanyInsert) => {
      if (!organization?.id) throw new Error("No organization");
      const { data, error } = await supabase
        .from("companies")
        .insert({ ...company, organization_id: organization.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
  });

  const updateCompany = useMutation({
    mutationFn: async ({ id, ...updates }: CompanyUpdate) => {
      const { data, error } = await supabase
        .from("companies")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
  });

  const deleteCompany = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("companies").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
  });

  // Analytics helpers
  const stats = {
    total: query.data?.length || 0,
    active: query.data?.filter((c) => c.status === "active").length || 0,
    inactive: query.data?.filter((c) => c.status === "inactive").length || 0,
    byIndustry: query.data?.reduce((acc, company) => {
      const industry = company.industry || "Other";
      acc[industry] = (acc[industry] || 0) + 1;
      return acc;
    }, {} as Record<string, number>) || {},
  };

  return {
    companies: query.data || [],
    stats,
    isLoading: query.isLoading,
    error: query.error,
    createCompany,
    updateCompany,
    deleteCompany,
  };
}
