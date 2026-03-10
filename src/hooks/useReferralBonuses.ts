import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEffect } from "react";

export interface ReferralBonus {
  id: string;
  organization_id: string;
  referrer_id: string;
  referred_employee_id: string | null;
  referred_name: string;
  referred_email: string | null;
  bonus_amount: number;
  status: "pending" | "approved" | "paid" | "rejected";
  referral_date: string;
  payment_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  referrer?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    department: string;
  };
  referred_employee?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  } | null;
}

export function useReferralBonuses() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: referralBonuses, isLoading, error } = useQuery({
    queryKey: ["referral-bonuses", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("referral_bonuses")
        .select(`
          *,
          referrer:employees!referrer_id (
            id,
            first_name,
            last_name,
            email,
            department
          ),
          referred_employee:employees!referred_employee_id (
            id,
            first_name,
            last_name,
            email
          )
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as ReferralBonus[];
    },
    enabled: !!organization?.id,
  });

  // Real-time subscription
  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("referral-bonuses-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "referral_bonuses",
          filter: `organization_id=eq.${organization.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["referral-bonuses"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createReferralBonus = useMutation({
    mutationFn: async (data: {
      referrer_id: string;
      referred_name: string;
      referred_email?: string;
      referred_employee_id?: string;
      bonus_amount: number;
      referral_date?: string;
      notes?: string;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase.from("referral_bonuses").insert({
        organization_id: organization.id,
        ...data,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["referral-bonuses"] });
    },
  });

  const updateReferralBonus = useMutation({
    mutationFn: async ({
      id,
      ...data
    }: Partial<ReferralBonus> & { id: string }) => {
      const { error } = await supabase
        .from("referral_bonuses")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["referral-bonuses"] });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({
      id,
      status,
      payment_date,
    }: {
      id: string;
      status: ReferralBonus["status"];
      payment_date?: string;
    }) => {
      const { error } = await supabase
        .from("referral_bonuses")
        .update({
          status,
          payment_date: status === "paid" ? payment_date || new Date().toISOString().split("T")[0] : null,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["referral-bonuses"] });
    },
  });

  const deleteReferralBonus = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("referral_bonuses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["referral-bonuses"] });
    },
  });

  // Calculate stats
  const stats = {
    total: referralBonuses?.length || 0,
    pending: referralBonuses?.filter((r) => r.status === "pending").length || 0,
    approved: referralBonuses?.filter((r) => r.status === "approved").length || 0,
    paid: referralBonuses?.filter((r) => r.status === "paid").length || 0,
    totalAmount: referralBonuses?.reduce((acc, r) => acc + Number(r.bonus_amount), 0) || 0,
    paidAmount: referralBonuses?.filter((r) => r.status === "paid").reduce((acc, r) => acc + Number(r.bonus_amount), 0) || 0,
  };

  return {
    referralBonuses,
    isLoading,
    error,
    stats,
    createReferralBonus,
    updateReferralBonus,
    updateStatus,
    deleteReferralBonus,
  };
}
