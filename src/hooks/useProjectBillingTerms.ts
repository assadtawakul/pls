import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEffect } from "react";

export interface ProjectBillingTerm {
  id: string;
  project_id: string;
  billing_type: "hourly" | "fixed" | "milestone";
  hourly_rate: number | null;
  fixed_amount: number | null;
  currency: string;
  payment_terms: "net_15" | "net_30" | "net_45" | "net_60" | "immediate";
  created_at: string;
  updated_at: string;
  project?: {
    id: string;
    name: string;
    status: string;
    client?: {
      id: string;
      name: string;
    } | null;
  };
}

export function useProjectBillingTerms() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: billingTerms, isLoading, error } = useQuery({
    queryKey: ["project-billing-terms", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("project_billing_terms")
        .select(`
          *,
          project:projects (
            id,
            name,
            status,
            client:clients (
              id,
              name
            )
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Filter by organization
      const filtered = (data as ProjectBillingTerm[]).filter(
        (bt) => bt.project !== null
      );
      
      return filtered;
    },
    enabled: !!organization?.id,
  });

  // Real-time subscription
  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("billing-terms-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "project_billing_terms",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["project-billing-terms"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createBillingTerms = useMutation({
    mutationFn: async (data: {
      project_id: string;
      billing_type?: "hourly" | "fixed" | "milestone";
      hourly_rate?: number;
      fixed_amount?: number;
      currency?: string;
      payment_terms?: "net_15" | "net_30" | "net_45" | "net_60" | "immediate";
    }) => {
      const { error } = await supabase.from("project_billing_terms").insert({
        billing_type: "hourly",
        currency: "USD",
        payment_terms: "net_30",
        ...data,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-billing-terms"] });
    },
  });

  const updateBillingTerms = useMutation({
    mutationFn: async ({
      id,
      ...data
    }: Partial<ProjectBillingTerm> & { id: string }) => {
      const { error } = await supabase
        .from("project_billing_terms")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-billing-terms"] });
    },
  });

  const deleteBillingTerms = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("project_billing_terms").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-billing-terms"] });
    },
  });

  return {
    billingTerms,
    isLoading,
    error,
    createBillingTerms,
    updateBillingTerms,
    deleteBillingTerms,
  };
}
