import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useCurrentEmployee } from "./useCurrentEmployee";
import type { Database } from "@/integrations/supabase/types";

type CredentialRequest = Database["public"]["Tables"]["credential_requests"]["Row"] & {
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
  } | null;
  requested_by_employee?: {
    id: string;
    first_name: string;
    last_name: string;
  } | null;
};

export function useCredentialRequests() {
  const { organization } = useUserOrganization();
  const { employee: currentEmployee } = useCurrentEmployee();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["credential-requests", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("credential_requests")
        .select(`
          *,
          employee:employees!credential_requests_employee_id_fkey(id, first_name, last_name),
          requested_by_employee:employees!credential_requests_requested_by_fkey(id, first_name, last_name)
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as CredentialRequest[];
    },
    enabled: !!organization?.id,
  });

  const createRequest = useMutation({
    mutationFn: async (data: {
      employee_id: string;
      credential_type: string;
      reason: string;
      project_id?: string;
    }) => {
      if (!organization?.id) throw new Error("No organization");
      if (!currentEmployee?.id) throw new Error("No current employee");

      const { error } = await supabase
        .from("credential_requests")
        .insert({
          organization_id: organization.id,
          employee_id: data.employee_id,
          credential_type: data.credential_type,
          reason: data.reason,
          project_id: data.project_id || null,
          requested_by: currentEmployee.id,
          status: "pending",
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["credential-requests"] });
    },
  });

  const approveRequest = useMutation({
    mutationFn: async ({
      id,
      assigned_credentials,
    }: {
      id: string;
      assigned_credentials?: Record<string, string>;
    }) => {
      if (!currentEmployee?.id) throw new Error("No current employee");

      const { error } = await supabase
        .from("credential_requests")
        .update({
          status: "approved",
          reviewed_at: new Date().toISOString(),
          reviewed_by: currentEmployee.id,
          assigned_credentials: assigned_credentials || null,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["credential-requests"] });
    },
  });

  const rejectRequest = useMutation({
    mutationFn: async ({ id, rejection_reason }: { id: string; rejection_reason?: string }) => {
      if (!currentEmployee?.id) throw new Error("No current employee");

      const { error } = await supabase
        .from("credential_requests")
        .update({
          status: "rejected",
          reviewed_at: new Date().toISOString(),
          reviewed_by: currentEmployee.id,
          rejection_reason: rejection_reason || null,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["credential-requests"] });
    },
  });

  return {
    requests: query.data || [],
    pendingRequests: (query.data || []).filter((r) => r.status === "pending"),
    isLoading: query.isLoading,
    error: query.error,
    createRequest,
    approveRequest,
    rejectRequest,
  };
}

export const CREDENTIAL_TYPES = [
  { value: "email_access", label: "Email Access" },
  { value: "vpn", label: "VPN Access" },
  { value: "github", label: "GitHub Access" },
  { value: "jira", label: "Jira Access" },
  { value: "slack", label: "Slack Access" },
  { value: "aws", label: "AWS Access" },
  { value: "database", label: "Database Access" },
  { value: "admin_panel", label: "Admin Panel Access" },
  { value: "google_workspace", label: "Google Workspace" },
  { value: "discord", label: "Discord" },
  { value: "bitbucket", label: "Bitbucket" },
  { value: "other", label: "Other" },
];
