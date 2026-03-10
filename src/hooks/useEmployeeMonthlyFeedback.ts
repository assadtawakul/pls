import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

export interface EmployeeMonthlyFeedback {
  id: string;
  cycle_id: string;
  employee_id: string;
  manager_id: string;
  designation_id: string | null;
  designation_snapshot: string | null;
  status: "pending" | "submitted";
  comment: string | null;
  submitted_at: string | null;
  created_at: string;
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
    employee_code: string;
    designation?: string;
  };
  manager?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

export interface FeedbackKpiRating {
  id: string;
  feedback_id: string;
  kpi_id: string;
  star_rating: number;
  created_at: string;
}

export function useEmployeeMonthlyFeedback(cycleId?: string) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["employee-monthly-feedback", organization?.id, cycleId],
    queryFn: async () => {
      if (!organization?.id || !cycleId) return [];

      const { data, error } = await supabase
        .from("employee_monthly_feedback")
        .select(`
          *,
          employee:employees!employee_monthly_feedback_employee_id_fkey(id, first_name, last_name, employee_code, designation),
          manager:employees!employee_monthly_feedback_manager_id_fkey(id, first_name, last_name)
        `)
        .eq("cycle_id", cycleId);

      if (error) throw error;
      return data as EmployeeMonthlyFeedback[];
    },
    enabled: !!organization?.id && !!cycleId,
  });

  const createFeedbackEntries = useMutation({
    mutationFn: async ({
      cycleId,
      entries,
    }: {
      cycleId: string;
      entries: Array<{
        employee_id: string;
        manager_id: string;
        designation_id?: string;
        designation_snapshot?: string;
      }>;
    }) => {
      const insertData = entries.map((entry) => ({
        cycle_id: cycleId,
        employee_id: entry.employee_id,
        manager_id: entry.manager_id,
        designation_id: entry.designation_id,
        designation_snapshot: entry.designation_snapshot,
        status: "pending",
      }));

      const { data, error } = await supabase
        .from("employee_monthly_feedback")
        .insert(insertData)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-monthly-feedback"] });
    },
  });

  const submitFeedback = useMutation({
    mutationFn: async ({
      feedbackId,
      comment,
      ratings,
    }: {
      feedbackId: string;
      comment: string;
      ratings: Array<{ kpi_id: string; star_rating: number }>;
    }) => {
      // Update feedback with comment and status
      const { error: feedbackError } = await supabase
        .from("employee_monthly_feedback")
        .update({
          comment,
          status: "submitted",
          submitted_at: new Date().toISOString(),
        })
        .eq("id", feedbackId);

      if (feedbackError) throw feedbackError;

      // Insert KPI ratings
      if (ratings.length > 0) {
        const ratingsData = ratings.map((r) => ({
          feedback_id: feedbackId,
          kpi_id: r.kpi_id,
          star_rating: r.star_rating,
        }));

        const { error: ratingsError } = await supabase
          .from("employee_feedback_kpi_ratings")
          .upsert(ratingsData, { onConflict: "feedback_id,kpi_id" });

        if (ratingsError) throw ratingsError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-monthly-feedback"] });
      queryClient.invalidateQueries({ queryKey: ["feedback-kpi-ratings"] });
    },
  });

  return {
    feedbackEntries: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createFeedbackEntries,
    submitFeedback,
  };
}

export function useFeedbackKpiRatings(feedbackId?: string) {
  const query = useQuery({
    queryKey: ["feedback-kpi-ratings", feedbackId],
    queryFn: async () => {
      if (!feedbackId) return [];

      const { data, error } = await supabase
        .from("employee_feedback_kpi_ratings")
        .select("*")
        .eq("feedback_id", feedbackId);

      if (error) throw error;
      return data as FeedbackKpiRating[];
    },
    enabled: !!feedbackId,
  });

  return {
    ratings: query.data || [],
    isLoading: query.isLoading,
  };
}

// Calculate weighted average rating
export function calculateWeightedRating(
  ratings: FeedbackKpiRating[],
  kpis: Array<{ id: string; weight: number }>
): number {
  if (ratings.length === 0 || kpis.length === 0) return 0;

  let totalWeight = 0;
  let weightedSum = 0;

  for (const rating of ratings) {
    const kpi = kpis.find((k) => k.id === rating.kpi_id);
    if (kpi) {
      weightedSum += rating.star_rating * kpi.weight;
      totalWeight += kpi.weight;
    }
  }

  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

// Convert star rating to color class
export function getRatingColor(rating: number): string {
  if (rating <= 2) return "text-red-600 bg-red-500/10";
  if (rating <= 3.4) return "text-amber-600 bg-amber-500/10";
  return "text-green-600 bg-green-500/10";
}
