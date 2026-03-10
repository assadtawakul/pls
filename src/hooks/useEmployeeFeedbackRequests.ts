import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

interface FeedbackRequest {
  id: string;
  organization_id: string;
  employee_id: string;
  manager_id: string;
  status: "pending" | "not_sent" | "received";
  rating: number | null;
  feedback_text: string | null;
  requested_at: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
    designation: string | null;
    avatar_url: string | null;
  };
  manager?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

export function useEmployeeFeedbackRequests() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["employee-feedback-requests", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("employee_feedback_requests")
        .select(`
          *,
          employee:employees!employee_feedback_requests_employee_id_fkey(id, first_name, last_name, designation, avatar_url),
          manager:employees!employee_feedback_requests_manager_id_fkey(id, first_name, last_name)
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as unknown as FeedbackRequest[];
    },
    enabled: !!organization?.id,
  });

  const createFeedbackRequest = useMutation({
    mutationFn: async (data: { employee_id: string; manager_id: string }) => {
      if (!organization?.id) throw new Error("No organization");

      const { data: result, error } = await supabase
        .from("employee_feedback_requests")
        .insert({
          organization_id: organization.id,
          employee_id: data.employee_id,
          manager_id: data.manager_id,
          status: "not_sent",
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-feedback-requests"] });
    },
  });

  const sendFeedbackRequest = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("employee_feedback_requests")
        .update({
          status: "pending",
          requested_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-feedback-requests"] });
    },
  });

  const submitFeedback = useMutation({
    mutationFn: async (data: { id: string; rating: number; feedback_text: string }) => {
      const { data: result, error } = await supabase
        .from("employee_feedback_requests")
        .update({
          status: "received",
          rating: data.rating,
          feedback_text: data.feedback_text,
          responded_at: new Date().toISOString(),
        })
        .eq("id", data.id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-feedback-requests"] });
    },
  });

  const deleteFeedbackRequest = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("employee_feedback_requests")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-feedback-requests"] });
    },
  });

  return {
    feedbackRequests: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createFeedbackRequest,
    sendFeedbackRequest,
    submitFeedback,
    deleteFeedbackRequest,
  };
}
