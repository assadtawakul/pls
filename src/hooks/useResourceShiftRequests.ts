import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEmailNotifications } from "./useEmailNotifications";

export interface ResourceShiftRequest {
  id: string;
  organization_id: string;
  employee_id: string;
  from_project_id: string | null;
  to_project_id: string | null;
  from_manager_id: string | null;
  to_manager_id: string | null;
  requested_by: string;
  reason: string | null;
  status: "pending" | "approved" | "rejected";
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
    designation: string | null;
    avatar_url: string | null;
  };
  from_project?: {
    id: string;
    name: string;
  };
  to_project?: {
    id: string;
    name: string;
  };
  from_manager?: {
    id: string;
    first_name: string;
    last_name: string;
  };
  to_manager?: {
    id: string;
    first_name: string;
    last_name: string;
  };
  requester?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

export function useResourceShiftRequests() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();
  const { sendResourceShiftRequestNotification } = useEmailNotifications();

  const query = useQuery({
    queryKey: ["resource-shift-requests", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("resource_shift_requests")
        .select(`
          *,
          employee:employees!resource_shift_requests_employee_id_fkey(id, first_name, last_name, designation, avatar_url),
          from_project:projects!resource_shift_requests_from_project_id_fkey(id, name),
          to_project:projects!resource_shift_requests_to_project_id_fkey(id, name),
          from_manager:employees!resource_shift_requests_from_manager_id_fkey(id, first_name, last_name),
          to_manager:employees!resource_shift_requests_to_manager_id_fkey(id, first_name, last_name),
          requester:employees!resource_shift_requests_requested_by_fkey(id, first_name, last_name)
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as ResourceShiftRequest[];
    },
    enabled: !!organization?.id,
  });

  const createRequest = useMutation({
    mutationFn: async (data: {
      employee_id: string;
      from_project_id?: string;
      to_project_id?: string;
      from_manager_id?: string;
      to_manager_id?: string;
      reason?: string;
      committed_hours?: number;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      const { data: session } = await supabase.auth.getSession();
      const userId = session?.session?.user?.id;

      const { data: currentEmployee } = await supabase
        .from("employees")
        .select("id, first_name, last_name")
        .eq("user_id", userId)
        .single();

      const { data: result, error } = await supabase
        .from("resource_shift_requests")
        .insert({
          organization_id: organization.id,
          employee_id: data.employee_id,
          from_project_id: data.from_project_id || null,
          to_project_id: data.to_project_id || null,
          from_manager_id: data.from_manager_id || null,
          to_manager_id: data.to_manager_id || null,
          requested_by: currentEmployee?.id || data.employee_id,
          reason: data.reason || null,
          committed_hours: data.committed_hours || null,
          status: "pending",
        })
        .select()
        .single();

      if (error) throw error;

      sendResourceShiftRequestNotification({
        requestId: result.id,
        employeeId: data.employee_id,
        requestedByEmployeeId: currentEmployee?.id,
        reason: data.reason || "No reason provided",
        committedHours: data.committed_hours,
      }).catch(console.error);

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resource-shift-requests"] });
    },
  });

  const approveRequest = useMutation({
    mutationFn: async (requestId: string) => {
      if (!organization?.id) throw new Error("No organization");

      const { data: session } = await supabase.auth.getSession();
      const userId = session?.session?.user?.id;

      const { data: currentEmployee } = await supabase
        .from("employees")
        .select("id")
        .eq("user_id", userId)
        .single();

      const { error } = await supabase
        .from("resource_shift_requests")
        .update({
          status: "approved",
          approved_by: currentEmployee?.id,
          approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resource-shift-requests"] });
    },
  });

  const rejectRequest = useMutation({
    mutationFn: async (requestId: string) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase
        .from("resource_shift_requests")
        .update({
          status: "rejected",
          updated_at: new Date().toISOString(),
        })
        .eq("id", requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resource-shift-requests"] });
    },
  });

  const pendingRequests = query.data?.filter((request) => request.status === "pending") || [];

  return {
    requests: query.data || [],
    pendingRequests,
    isLoading: query.isLoading,
    error: query.error,
    createRequest,
    approveRequest,
    rejectRequest,
  };
}
