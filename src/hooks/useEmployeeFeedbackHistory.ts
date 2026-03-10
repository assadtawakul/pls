import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

interface FeedbackHistoryEntry {
  id: string;
  cycle_id: string;
  month: string;
  status: string;
  comment: string | null;
  submitted_at: string | null;
  manager_id: string | null;
  manager_name: string;
  designation_snapshot: string | null;
  ratings: {
    kpi_name: string;
    star_rating: number;
    weight: number;
  }[];
  average_rating: number;
}

export function useEmployeeFeedbackHistory(employeeId: string | null) {
  const { organization } = useUserOrganization();

  const query = useQuery({
    queryKey: ["employee-feedback-history", organization?.id, employeeId],
    queryFn: async () => {
      if (!organization?.id || !employeeId) return [];

      // Fetch all feedback entries for this employee
      const { data: feedbackEntries, error: feedbackError } = await supabase
        .from("employee_monthly_feedback")
        .select(`
          id,
          cycle_id,
          status,
          comment,
          submitted_at,
          manager_id,
          designation_snapshot,
          cycle:monthly_feedback_cycles(id, month, status),
          manager:employees!employee_monthly_feedback_manager_id_fkey(first_name, last_name)
        `)
        .eq("employee_id", employeeId)
        .order("submitted_at", { ascending: false });

      if (feedbackError) throw feedbackError;

      // Fetch ratings for each feedback entry
      const feedbackWithRatings: FeedbackHistoryEntry[] = await Promise.all(
        (feedbackEntries || []).map(async (entry) => {
          let ratingsList: { kpi_name: string; star_rating: number; weight: number }[] = [];
          
          // Try employee_feedback_kpi_ratings first (the actual table used by the system)
          try {
            const { data: ratings } = await supabase
              .from("employee_feedback_kpi_ratings")
              .select("id, star_rating, kpi_name")
              .eq("feedback_id", entry.id);

            if (ratings && ratings.length > 0) {
              ratingsList = ratings.map((r: any) => ({
                kpi_name: r.kpi_name || "KPI",
                star_rating: r.star_rating,
                weight: 0,
              }));
            }
          } catch {
            // Table may not exist or different schema
          }

          // Fallback: try feedback_ratings table
          if (ratingsList.length === 0) {
            try {
              const { data: ratings } = await supabase
                .from("feedback_ratings" as any)
                .select("id, star_rating, kpi:designation_kpis(kpi_name, weight)")
                .eq("feedback_id", entry.id);

              ratingsList = (ratings || []).map((r: any) => ({
                kpi_name: r.kpi?.kpi_name || "Unknown KPI",
                star_rating: r.star_rating,
                weight: r.kpi?.weight || 0,
              }));
            } catch {
              // Table may not exist
            }
          }

          const avgRating = ratingsList.length > 0
            ? ratingsList.reduce((sum, r) => sum + r.star_rating, 0) / ratingsList.length
            : 0;

          const cycle = entry.cycle as any;
          const manager = entry.manager as any;

          return {
            id: entry.id,
            cycle_id: entry.cycle_id,
            month: cycle?.month || "",
            status: entry.status,
            comment: entry.comment,
            submitted_at: entry.submitted_at,
            manager_id: entry.manager_id,
            manager_name: manager ? `${manager.first_name} ${manager.last_name}` : "—",
            designation_snapshot: entry.designation_snapshot,
            ratings: ratingsList,
            average_rating: avgRating,
          };
        })
      );

      return feedbackWithRatings.filter(f => f.status === "submitted");
    },
    enabled: !!organization?.id && !!employeeId,
  });

  // Calculate summary stats
  const stats = {
    totalFeedbacks: query.data?.length || 0,
    averageRating: query.data?.length
      ? query.data.reduce((sum, f) => sum + f.average_rating, 0) / query.data.length
      : 0,
    trend: calculateTrend(query.data || []),
  };

  return {
    feedbackHistory: query.data || [],
    stats,
    isLoading: query.isLoading,
    error: query.error,
  };
}

function calculateTrend(entries: FeedbackHistoryEntry[]): "up" | "down" | "stable" {
  if (entries.length < 2) return "stable";
  
  const sorted = [...entries].sort((a, b) => 
    new Date(b.month).getTime() - new Date(a.month).getTime()
  );
  
  const recent = sorted[0]?.average_rating || 0;
  const previous = sorted[1]?.average_rating || 0;
  
  if (recent > previous + 0.2) return "up";
  if (recent < previous - 0.2) return "down";
  return "stable";
}
