import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

interface InternalProject {
  id: string;
  project_id: string;
  organization_id: string;
  auto_assign_new_employees: boolean;
  created_at: string;
  project?: {
    id: string;
    name: string;
    status: string;
  };
}

export function useInternalProjects() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["internal-projects", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("internal_projects")
        .select(`
          *,
          project:projects(id, name, status)
        `)
        .eq("organization_id", organization.id);

      if (error) throw error;
      return data as InternalProject[];
    },
    enabled: !!organization?.id,
  });

  const addInternalProject = useMutation({
    mutationFn: async ({ projectId, autoAssign = true }: { projectId: string; autoAssign?: boolean }) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase
        .from("internal_projects")
        .insert({
          project_id: projectId,
          organization_id: organization.id,
          auto_assign_new_employees: autoAssign,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["internal-projects"] });
    },
  });

  const updateInternalProject = useMutation({
    mutationFn: async ({ id, autoAssign }: { id: string; autoAssign: boolean }) => {
      const { error } = await supabase
        .from("internal_projects")
        .update({ auto_assign_new_employees: autoAssign })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["internal-projects"] });
    },
  });

  const removeInternalProject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("internal_projects")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["internal-projects"] });
    },
  });

  return {
    internalProjects: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    addInternalProject,
    updateInternalProject,
    removeInternalProject,
  };
}
