import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEmailNotifications } from "./useEmailNotifications";

interface ProjectCreationRequest {
  id: string;
  organization_id: string;
  requested_by: string;
  project_name: string;
  project_description: string | null;
  client_id: string | null;
  start_date: string | null;
  end_date: string | null;
  status: "pending" | "approved" | "rejected";
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_project_id: string | null;
  created_at: string;
  updated_at: string;
  requester?: {
    first_name: string;
    last_name: string;
    email: string;
  };
  client?: {
    id: string;
    name: string;
    company: string | null;
  };
}

interface CreateProjectRequest {
  project_name: string;
  project_description?: string;
  client_id?: string;
  start_date?: string;
  end_date?: string;
}

export function useProjectCreationRequests(status?: string) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();
  const { sendProjectCreationRequestNotification } = useEmailNotifications();

  const query = useQuery({
    queryKey: ["project-creation-requests", organization?.id, status],
    queryFn: async () => {
      if (!organization?.id) return [];

      let q = supabase
        .from("project_creation_requests")
        .select(`
          *,
          requester:employees!requested_by(first_name, last_name, email),
          client:clients(id, name, company)
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (status) {
        q = q.eq("status", status);
      }

      const { data, error } = await q;
      if (error) throw error;
      return data as ProjectCreationRequest[];
    },
    enabled: !!organization?.id,
  });

  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("project-creation-requests-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "project_creation_requests",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["project-creation-requests", organization.id] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createRequest = useMutation({
    mutationFn: async (request: CreateProjectRequest & { requested_by: string }) => {
      if (!organization?.id) throw new Error("No organization");

      const { data: result, error } = await supabase
        .from("project_creation_requests")
        .insert({
          organization_id: organization.id,
          requested_by: request.requested_by,
          project_name: request.project_name,
          project_description: request.project_description || null,
          client_id: request.client_id || null,
          start_date: request.start_date || null,
          end_date: request.end_date || null,
        })
        .select()
        .single();

      if (error) throw error;

      sendProjectCreationRequestNotification({
        requestId: result.id,
        requestedByEmployeeId: request.requested_by,
        projectName: request.project_name,
        projectDescription: request.project_description,
        clientId: request.client_id,
        startDate: request.start_date,
        endDate: request.end_date,
      }).catch(console.error);

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-creation-requests"] });
    },
  });

  const approveRequest = useMutation({
    mutationFn: async ({ requestId, reviewerId }: { requestId: string; reviewerId: string }) => {
      const { data, error } = await supabase.functions.invoke("approve-project-request", {
        body: { requestId, reviewerId },
      });

      if (error) {
        console.error("Approve request error:", error);
        throw new Error(error.message || "Failed to approve request");
      }

      if (!data?.success) {
        throw new Error(data?.error || "Failed to approve request");
      }

      return data.project;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-creation-requests"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const rejectRequest = useMutation({
    mutationFn: async ({ requestId, reviewerId, reason }: { requestId: string; reviewerId: string; reason?: string }) => {
      const { data, error } = await supabase
        .from("project_creation_requests")
        .update({
          status: "rejected",
          reviewed_by: reviewerId,
          reviewed_at: new Date().toISOString(),
          rejection_reason: reason || null,
        })
        .eq("id", requestId)
        .eq("status", "pending")
        .select("id");

      if (error) throw error;
      if (!data?.length) {
        throw new Error("This request has already been processed.");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-creation-requests"] });
    },
  });

  return {
    requests: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createRequest,
    approveRequest,
    rejectRequest,
  };
}
