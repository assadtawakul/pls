import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";

interface Request {
  id: string;
  type: "leave" | "wfh" | "equipment" | "training" | "other";
  title: string;
  description: string | null;
  status: "pending" | "approved" | "rejected";
  requested_by: string;
  reviewed_by: string | null;
  organization_id: string;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

type RequestInsert = Omit<Request, "id" | "created_at" | "updated_at" | "organization_id" | "status" | "reviewed_by">;

interface UseRequestsOptions {
  status?: string;
  employeeId?: string;
  targetDepartment?: string;
}

export function useRequests(options?: UseRequestsOptions) {
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  const { data: requests, isLoading, error } = useQuery({
    queryKey: ["requests", organizationId, options?.status, options?.employeeId, options?.targetDepartment],
    queryFn: async () => {
      if (!organizationId) return [];
      
      let query = supabase
        .from("requests")
        .select("*, employees!requested_by(first_name, last_name, email)")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      // Filter by employee if provided (for professional view)
      if (options?.employeeId) {
        query = query.eq("requested_by", options.employeeId);
      }

      if (options?.status) {
        query = query.eq("status", options.status);
      }

      // Filter by target department (for department-specific views)
      if (options?.targetDepartment) {
        query = query.eq("target_department", options.targetDepartment);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!organizationId,
  });

  useEffect(() => {
    if (!organizationId) return;

    const channel = supabase
      .channel("requests-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "requests",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["requests", organizationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, queryClient]);

  const createRequest = useMutation({
    mutationFn: async (request: RequestInsert & { requested_by: string }) => {
      if (!organizationId) throw new Error("No organization");
      
      const { data, error } = await supabase
        .from("requests")
        .insert({ 
          ...request, 
          organization_id: organizationId,
          requested_by: request.requested_by,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests", organizationId] });
    },
  });

  const updateRequest = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Request> & { id: string }) => {
      const { error } = await supabase
        .from("requests")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests", organizationId] });
    },
  });

  const approveRequest = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.id) {
        throw new Error("You must be signed in to approve requests");
      }

      const { error } = await supabase
        .from("requests")
        .update({ status: "approved", reviewed_by: user.id })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests", organizationId] });
    },
  });

  const rejectRequest = useMutation({
    mutationFn: async (id: string) => {
      if (!user?.id) {
        throw new Error("You must be signed in to reject requests");
      }

      const { error } = await supabase
        .from("requests")
        .update({ status: "rejected", reviewed_by: user.id })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests", organizationId] });
    },
  });

  const deleteRequest = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("requests").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests", organizationId] });
    },
  });

  return {
    requests: requests || [],
    isLoading,
    error,
    createRequest,
    updateRequest,
    approveRequest,
    rejectRequest,
    deleteRequest,
  };
}

