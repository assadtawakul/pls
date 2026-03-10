import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

interface HRCredentialRequest {
  id: string;
  organization_id: string;
  employee_name: string;
  designation: string;
  manager_name: string;
  id_card_url: string | null;
  status: "pending" | "action_required" | "completed";
  provided_email: string | null;
  provided_password: string | null;
  requested_by: string | null;
  requested_at: string;
  responded_at: string | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  requester?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

export function useHRCredentialRequests() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["hr-credential-requests", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("hr_credential_requests")
        .select(`
          *,
          requester:employees!hr_credential_requests_requested_by_fkey(id, first_name, last_name)
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as unknown as HRCredentialRequest[];
    },
    enabled: !!organization?.id,
  });

  const createRequest = useMutation({
    mutationFn: async (data: {
      employee_name: string;
      designation: string;
      manager_name: string;
      id_card_url?: string;
      requested_by?: string;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      const { data: result, error } = await supabase
        .from("hr_credential_requests")
        .insert({
          organization_id: organization.id,
          employee_name: data.employee_name,
          designation: data.designation,
          manager_name: data.manager_name,
          id_card_url: data.id_card_url || null,
          requested_by: data.requested_by || null,
          status: "pending",
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-credential-requests"] });
    },
  });

  const respondWithCredentials = useMutation({
    mutationFn: async (data: {
      id: string;
      provided_email: string;
      provided_password: string;
      notes?: string;
    }) => {
      const { data: result, error } = await supabase
        .from("hr_credential_requests")
        .update({
          status: "action_required",
          provided_email: data.provided_email,
          provided_password: data.provided_password,
          notes: data.notes || null,
          responded_at: new Date().toISOString(),
        })
        .eq("id", data.id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-credential-requests"] });
    },
  });

  const markCompleted = useMutation({
    mutationFn: async (id: string) => {
      const { data: result, error } = await supabase
        .from("hr_credential_requests")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hr-credential-requests"] });
    },
  });

  return {
    requests: query.data || [],
    pendingRequests: (query.data || []).filter((r) => r.status === "pending"),
    actionRequiredRequests: (query.data || []).filter((r) => r.status === "action_required"),
    isLoading: query.isLoading,
    error: query.error,
    createRequest,
    respondWithCredentials,
    markCompleted,
  };
}
