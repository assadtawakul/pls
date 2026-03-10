import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useCurrentEmployee } from "./useCurrentEmployee";

export type FeedbackStatus = "draft" | "submitted" | "reviewed" | "completed";
export type FeedbackPanelType = "manager" | "ops";

export interface TeamFeedback {
  id: string;
  organization_id: string;
  from_employee_id: string;
  to_employee_id: string;
  feedback_month: string;
  content: string;
  created_at: string;
  status: FeedbackStatus;
  panel_type: FeedbackPanelType;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  ratings: string | Array<{ kpi_name: string; star_rating: number }> | null;
  to_employee?: {
    id: string;
    first_name: string;
    last_name: string;
    designation?: string;
  };
  from_employee?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

interface UseTeamFeedbackOptions {
  forOpsReview?: boolean;
}

export function useTeamFeedback(options?: UseTeamFeedbackOptions) {
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const { employee } = useCurrentEmployee();
  const queryClient = useQueryClient();

  // Query for manager's own feedback submissions
  const { data: feedbacks = [], isLoading } = useQuery({
    queryKey: ["team-feedback", organizationId, employee?.id, options?.forOpsReview],
    queryFn: async () => {
      if (!organizationId) return [];
      
      let query = supabase
        .from("team_feedback")
        .select(`
          *,
          to_employee:employees!team_feedback_to_employee_id_fkey(id, first_name, last_name),
          from_employee:employees!team_feedback_from_employee_id_fkey(id, first_name, last_name)
        `)
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (options?.forOpsReview) {
        // Ops view: Get all submitted feedback from managers
        query = query
          .eq("status", "submitted")
          .eq("panel_type", "manager");
      } else if (employee) {
        // Manager view: Get feedback submitted by current employee
        query = query.eq("from_employee_id", employee.id);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as TeamFeedback[];
    },
    enabled: !!organizationId && (options?.forOpsReview || !!employee),
  });

  // Query for Ops: Get all PM feedback for review
  const { data: pmFeedbackQueue = [], isLoading: isPmQueueLoading } = useQuery({
    queryKey: ["pm-feedback-queue", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from("team_feedback")
        .select(`
          *,
          to_employee:employees!team_feedback_to_employee_id_fkey(id, first_name, last_name, designation),
          from_employee:employees!team_feedback_from_employee_id_fkey(id, first_name, last_name)
        `)
        .eq("organization_id", organizationId)
        .eq("panel_type", "manager")
        .in("status", ["submitted", "reviewed"])
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as TeamFeedback[];
    },
    enabled: !!organizationId && options?.forOpsReview,
  });

  const createFeedback = useMutation({
    mutationFn: async (feedback: { 
      to_employee_id: string; 
      feedback_month: string; 
      content: string;
      ratings?: Array<{ kpi_name: string; star_rating: number }>;
    }) => {
      if (!organizationId || !employee) throw new Error("Missing organization or employee");
      
      const { ratings, ...rest } = feedback;
      
      const { error } = await supabase.from("team_feedback").insert({
        organization_id: organizationId,
        from_employee_id: employee.id,
        status: "submitted",
        panel_type: "manager",
        ratings: ratings ? JSON.stringify(ratings) : null,
        ...rest,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-feedback"] });
      queryClient.invalidateQueries({ queryKey: ["pm-feedback-queue"] });
    },
  });

  const reviewFeedback = useMutation({
    mutationFn: async ({ 
      feedbackId, 
      reviewNotes, 
      markCompleted 
    }: { 
      feedbackId: string; 
      reviewNotes?: string; 
      markCompleted?: boolean;
    }) => {
      if (!employee) throw new Error("No employee found");

      const { error } = await supabase
        .from("team_feedback")
        .update({
          status: markCompleted ? "completed" : "reviewed",
          reviewed_by: employee.id,
          reviewed_at: new Date().toISOString(),
          review_notes: reviewNotes || null,
        })
        .eq("id", feedbackId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team-feedback"] });
      queryClient.invalidateQueries({ queryKey: ["pm-feedback-queue"] });
    },
  });

  return { 
    feedbacks, 
    isLoading, 
    createFeedback, 
    pmFeedbackQueue,
    isPmQueueLoading,
    reviewFeedback,
  };
}
