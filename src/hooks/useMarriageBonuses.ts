import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEffect } from "react";

export interface MarriageBonus {
  id: string;
  organization_id: string;
  employee_id: string;
  marriage_date: string;
  bonus_amount: number;
  status: "pending" | "approved" | "paid" | "rejected";
  claim_date: string;
  payment_date: string | null;
  notes: string | null;
  approved_by: string | null;
  created_at: string;
  updated_at: string;
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    department: string;
  };
}

export function useMarriageBonuses() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: marriageBonuses, isLoading, error } = useQuery({
    queryKey: ["marriage-bonuses", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("marriage_bonuses")
        .select(`
          *,
          employee:employees (
            id,
            first_name,
            last_name,
            email,
            department
          )
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as MarriageBonus[];
    },
    enabled: !!organization?.id,
  });

  // Real-time subscription
  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("marriage-bonuses-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "marriage_bonuses",
          filter: `organization_id=eq.${organization.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["marriage-bonuses"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createMarriageBonus = useMutation({
    mutationFn: async (data: {
      employee_id: string;
      marriage_date: string;
      bonus_amount?: number;
      notes?: string;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase.from("marriage_bonuses").insert({
        organization_id: organization.id,
        bonus_amount: data.bonus_amount ?? 10000,
        ...data,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marriage-bonuses"] });
    },
  });

  const updateMarriageBonus = useMutation({
    mutationFn: async ({
      id,
      ...data
    }: Partial<MarriageBonus> & { id: string }) => {
      const { error } = await supabase
        .from("marriage_bonuses")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marriage-bonuses"] });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({
      id,
      status,
      approved_by,
      payment_date,
    }: {
      id: string;
      status: MarriageBonus["status"];
      approved_by?: string;
      payment_date?: string;
    }) => {
      const { error } = await supabase
        .from("marriage_bonuses")
        .update({
          status,
          approved_by: status === "approved" || status === "paid" ? approved_by : null,
          payment_date: status === "paid" ? payment_date || new Date().toISOString().split("T")[0] : null,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marriage-bonuses"] });
    },
  });

  const deleteMarriageBonus = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("marriage_bonuses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marriage-bonuses"] });
    },
  });

  // Calculate stats
  const stats = {
    total: marriageBonuses?.length || 0,
    pending: marriageBonuses?.filter((m) => m.status === "pending").length || 0,
    approved: marriageBonuses?.filter((m) => m.status === "approved").length || 0,
    paid: marriageBonuses?.filter((m) => m.status === "paid").length || 0,
    totalAmount: marriageBonuses?.reduce((acc, m) => acc + Number(m.bonus_amount), 0) || 0,
    paidAmount: marriageBonuses?.filter((m) => m.status === "paid").reduce((acc, m) => acc + Number(m.bonus_amount), 0) || 0,
  };

  return {
    marriageBonuses,
    isLoading,
    error,
    stats,
    createMarriageBonus,
    updateMarriageBonus,
    updateStatus,
    deleteMarriageBonus,
  };
}
