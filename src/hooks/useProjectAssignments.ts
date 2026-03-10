import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import type { Database } from "@/integrations/supabase/types";

type ProjectAssignment = Database["public"]["Tables"]["project_assignments"]["Row"];
type ProjectAssignmentInsert = Database["public"]["Tables"]["project_assignments"]["Insert"];

export function useProjectAssignments(projectId?: string) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["project-assignments", organization?.id, projectId],
    queryFn: async () => {
      if (!organization?.id) return [];

      let q = supabase
        .from("project_assignments")
        .select(`
          *,
          employee:employees(id, first_name, last_name, email, department, designation),
          project:projects(id, name, organization_id, status)
        `)
        .order("assigned_at", { ascending: false });

      if (projectId) {
        q = q.eq("project_id", projectId);
      }

      const { data, error } = await q;
      if (error) throw error;

      // Filter by organization through project
      return data?.filter((a) => a.project?.organization_id === organization.id) || [];
    },
    enabled: !!organization?.id,
  });

  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("project-assignments-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "project_assignments",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["project-assignments", organization.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const assignEmployee = useMutation({
    mutationFn: async (assignment: ProjectAssignmentInsert & { role_description?: string }) => {
      const { role_description, ...restAssignment } = assignment;
      const insertData = {
        ...restAssignment,
        ...(role_description && { role_description }),
      };
      
      const { error } = await supabase
        .from("project_assignments")
        .insert(insertData);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-assignments"] });
    },
  });

  const updateAssignment = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ProjectAssignment> & { id: string }) => {
      const { error } = await supabase
        .from("project_assignments")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-assignments"] });
    },
  });

  const removeAssignment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("project_assignments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-assignments"] });
    },
  });

  return {
    assignments: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    assignEmployee,
    updateAssignment,
    removeAssignment,
  };
}

export function useEmployeeProjects(employeeId?: string) {
  const { organization, isLoading: orgLoading } = useUserOrganization();

  const query = useQuery({
    queryKey: ["employee-projects", employeeId],
    queryFn: async () => {
      if (!employeeId) return [];

      const { data, error } = await supabase
        .from("project_assignments")
        .select(`
          *,
          project:projects(
            id, 
            name, 
            status,
            description,
            progress,
            allocated_employees,
            start_date,
            end_date,
            client:clients(id, name)
          )
        `)
        .eq("employee_id", employeeId);

      if (error) throw error;
      return data || [];
    },
    enabled: !!employeeId,
  });

  return {
    projects: query.data || [],
    isLoading: query.isLoading || orgLoading,
    error: query.error,
  };
}
