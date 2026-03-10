import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import type { Database } from "@/integrations/supabase/types";

type Project = Database["public"]["Tables"]["projects"]["Row"];
type ProjectInsert = Database["public"]["Tables"]["projects"]["Insert"];
type ProjectUpdate = Database["public"]["Tables"]["projects"]["Update"];

export function useProjects() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["projects", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("projects")
        .select(`
          *,
          clients (
            id,
            name,
            company
          )
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!organization?.id,
  });

  // Real-time subscription
  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("projects-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "projects",
          filter: `organization_id=eq.${organization.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["projects", organization.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createProject = useMutation({
    mutationFn: async (project: Omit<ProjectInsert, "organization_id">) => {
      if (!organization?.id) throw new Error("No organization");
      const { error } = await supabase
        .from("projects")
        .insert({ ...project, organization_id: organization.id });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const updateProject = useMutation({
    mutationFn: async ({ id, ...updates }: ProjectUpdate & { id: string }) => {
      const { error } = await supabase
        .from("projects")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const deleteProject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const stats = {
    total: query.data?.length || 0,
    active: query.data?.filter((p) => p.status === "active").length || 0,
    planning: query.data?.filter((p) => p.status === "planning").length || 0,
    onHold: query.data?.filter((p) => p.status === "on_hold").length || 0,
    completed: query.data?.filter((p) => p.status === "completed").length || 0,
  };

  return {
    projects: query.data || [],
    stats,
    isLoading: query.isLoading,
    error: query.error,
    createProject,
    updateProject,
    deleteProject,
  };
}
