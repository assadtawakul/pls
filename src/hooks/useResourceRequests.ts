import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { toast } from "sonner";

export interface ResourceRequest {
  id: string;
  organization_id: string;
  client_id: string | null;
  project_id: string | null;
  client_name_manual: string | null;
  project_name_manual: string | null;
  technology_category: string;
  technologies: string[];
  is_replacement: boolean;
  replacement_employee_id: string | null;
  requested_by: string;
  date_required: string;
  duration_weeks: number | null;
  priority: string;
  notes: string | null;
  status: string;
  assigned_employee_id: string | null;
  assigned_at: string | null;
  assigned_by: string | null;
  created_at: string;
  updated_at: string;
}

export function useResourceRequests() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: requests, isLoading, error } = useQuery({
    queryKey: ["resource-requests", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("resource_requests")
        .select("*")
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as ResourceRequest[];
    },
    enabled: !!organization?.id,
  });

  const createRequest = useMutation({
    mutationFn: async (data: Omit<ResourceRequest, "id" | "organization_id" | "created_at" | "updated_at" | "assigned_at" | "assigned_by" | "assigned_employee_id" | "status">) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase.from("resource_requests").insert({
        organization_id: organization.id,
        status: "pending",
        ...data,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resource-requests"] });
      toast.success("Resource request created successfully");
    },
    onError: () => {
      toast.error("Failed to create resource request");
    },
  });

  const updateRequest = useMutation({
    mutationFn: async ({ id, ...data }: Partial<ResourceRequest> & { id: string }) => {
      const { error } = await supabase
        .from("resource_requests")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resource-requests"] });
      toast.success("Resource request updated successfully");
    },
    onError: () => {
      toast.error("Failed to update resource request");
    },
  });

  const assignResource = useMutation({
    mutationFn: async ({ requestId, employeeId, assignedBy }: { requestId: string; employeeId: string; assignedBy: string }) => {
      const { error } = await supabase
        .from("resource_requests")
        .update({
          assigned_employee_id: employeeId,
          assigned_by: assignedBy,
          assigned_at: new Date().toISOString(),
          status: "assigned",
        })
        .eq("id", requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resource-requests"] });
      toast.success("Resource assigned successfully");
    },
    onError: () => {
      toast.error("Failed to assign resource");
    },
  });

  const deleteRequest = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("resource_requests").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resource-requests"] });
      toast.success("Resource request deleted");
    },
    onError: () => {
      toast.error("Failed to delete resource request");
    },
  });

  return {
    requests: requests || [],
    isLoading,
    error,
    createRequest,
    updateRequest,
    assignResource,
    deleteRequest,
  };
}
