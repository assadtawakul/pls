import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useAuth } from "@/contexts/AuthContext";
import type { Database } from "@/integrations/supabase/types";

type ChangeRequest = Database["public"]["Tables"]["employee_change_requests"]["Row"];
type ChangeRequestInsert = Database["public"]["Tables"]["employee_change_requests"]["Insert"];

export function useChangeRequests(employeeId?: string) {
  const { organization } = useUserOrganization();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Fetch change requests for a specific employee
  const query = useQuery({
    queryKey: ["change-requests", employeeId],
    queryFn: async () => {
      if (!employeeId) return [];

      const { data, error } = await supabase
        .from("employee_change_requests")
        .select("*")
        .eq("employee_id", employeeId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as ChangeRequest[];
    },
    enabled: !!employeeId,
  });

  // Fetch all pending change requests for HR/Ops review
  const pendingQuery = useQuery({
    queryKey: ["change-requests-pending", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("employee_change_requests")
        .select(`
          *,
          employees (
            id,
            first_name,
            last_name,
            email,
            department
          )
        `)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!organization?.id,
  });

  // Create a change request
  const createRequest = useMutation({
    mutationFn: async (data: Omit<ChangeRequestInsert, "requested_by">) => {
      if (!user?.id) throw new Error("Not authenticated");

      const { data: result, error } = await supabase
        .from("employee_change_requests")
        .insert({
          ...data,
          requested_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["change-requests"] });
      queryClient.invalidateQueries({ queryKey: ["change-requests-pending"] });
    },
  });

  // Approve a change request
  const approveRequest = useMutation({
    mutationFn: async ({ id, reviewNotes }: { id: string; reviewNotes?: string }) => {
      if (!user?.id) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("employee_change_requests")
        .update({
          status: "approved",
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          review_notes: reviewNotes,
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["change-requests"] });
      queryClient.invalidateQueries({ queryKey: ["change-requests-pending"] });
    },
  });

  // Reject a change request
  const rejectRequest = useMutation({
    mutationFn: async ({ id, reviewNotes }: { id: string; reviewNotes?: string }) => {
      if (!user?.id) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("employee_change_requests")
        .update({
          status: "rejected",
          reviewed_by: user.id,
          reviewed_at: new Date().toISOString(),
          review_notes: reviewNotes,
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["change-requests"] });
      queryClient.invalidateQueries({ queryKey: ["change-requests-pending"] });
    },
  });

  return {
    requests: query.data || [],
    pendingRequests: pendingQuery.data || [],
    isLoading: query.isLoading,
    isPendingLoading: pendingQuery.isLoading,
    error: query.error,
    createRequest,
    approveRequest,
    rejectRequest,
  };
}
