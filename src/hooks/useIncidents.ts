import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEffect } from "react";
import type { Database } from "@/integrations/supabase/types";

type Incident = Database["public"]["Tables"]["incidents"]["Row"];
type IncidentInsert = Database["public"]["Tables"]["incidents"]["Insert"];
type IncidentUpdate = Database["public"]["Tables"]["incidents"]["Update"];
export function useIncidents() {
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const queryClient = useQueryClient();
  const { data: incidents, isLoading, error } = useQuery({
    queryKey: ["incidents", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from("incidents")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Incident[];
    },
    enabled: !!organizationId,
  });

  useEffect(() => {
    if (!organizationId) return;

    const channel = supabase
      .channel("incidents-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "incidents",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["incidents", organizationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, queryClient]);

  const createIncident = useMutation({
    mutationFn: async (incident: Omit<IncidentInsert, "organization_id">) => {
      if (!organizationId) throw new Error("No organization");
      
      const { error } = await supabase
        .from("incidents")
        .insert({ ...incident, organization_id: organizationId });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["incidents", organizationId] });
    },
  });

  const updateIncident = useMutation({
    mutationFn: async ({ id, ...updates }: IncidentUpdate & { id: string }) => {
      const { error } = await supabase
        .from("incidents")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["incidents", organizationId] });
    },
  });

  const deleteIncident = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("incidents").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["incidents", organizationId] });
    },
  });

  return {
    incidents: incidents || [],
    isLoading,
    error,
    createIncident,
    updateIncident,
    deleteIncident,
  };
}
