import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { format, startOfMonth } from "date-fns";

export interface MonthlyFeedbackCycle {
  id: string;
  organization_id: string;
  month: string;
  status: "draft" | "collecting" | "completed" | "rolled_out";
  created_at: string;
  rolled_out_at: string | null;
}

export function useMonthlyFeedbackCycles() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["monthly-feedback-cycles", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("monthly_feedback_cycles")
        .select("*")
        .eq("organization_id", organization.id)
        .order("month", { ascending: false });

      if (error) throw error;
      return data as MonthlyFeedbackCycle[];
    },
    enabled: !!organization?.id,
  });

  const currentCycleQuery = useQuery({
    queryKey: ["current-feedback-cycle", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return null;

      const currentMonth = format(startOfMonth(new Date()), "yyyy-MM-dd");

      const { data, error } = await supabase
        .from("monthly_feedback_cycles")
        .select("*")
        .eq("organization_id", organization.id)
        .eq("month", currentMonth)
        .maybeSingle();

      if (error) throw error;
      return data as MonthlyFeedbackCycle | null;
    },
    enabled: !!organization?.id,
  });

  const createCycle = useMutation({
    mutationFn: async (month?: Date) => {
      if (!organization?.id) throw new Error("No organization");

      const monthStr = format(startOfMonth(month || new Date()), "yyyy-MM-dd");

      const { data, error } = await supabase
        .from("monthly_feedback_cycles")
        .insert({
          organization_id: organization.id,
          month: monthStr,
          status: "collecting",
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["monthly-feedback-cycles"] });
      queryClient.invalidateQueries({ queryKey: ["current-feedback-cycle"] });
    },
  });

  const updateCycleStatus = useMutation({
    mutationFn: async ({
      cycleId,
      status,
    }: {
      cycleId: string;
      status: MonthlyFeedbackCycle["status"];
    }) => {
      const updateData: Record<string, unknown> = { status };
      if (status === "rolled_out") {
        updateData.rolled_out_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from("monthly_feedback_cycles")
        .update(updateData)
        .eq("id", cycleId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["monthly-feedback-cycles"] });
      queryClient.invalidateQueries({ queryKey: ["current-feedback-cycle"] });
    },
  });

  return {
    cycles: query.data || [],
    currentCycle: currentCycleQuery.data,
    isLoading: query.isLoading || currentCycleQuery.isLoading,
    error: query.error || currentCycleQuery.error,
    createCycle,
    updateCycleStatus,
  };
}
