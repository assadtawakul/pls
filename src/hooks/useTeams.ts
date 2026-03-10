import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEffect } from "react";

interface Team {
  id: string;
  name: string;
  description: string | null;
  department: string | null;
  lead_id: string | null;
  organization_id: string;
  created_at: string;
  updated_at: string;
}

interface TeamMember {
  id: string;
  team_id: string;
  employee_id: string;
  joined_at: string;
}

type TeamInsert = Omit<Team, "id" | "created_at" | "updated_at" | "organization_id">;
export function useTeams(department?: string) {
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const queryClient = useQueryClient();
  const { data: teams, isLoading, error } = useQuery({
    queryKey: ["teams", organizationId, department],
    queryFn: async () => {
      if (!organizationId) return [];
      
      let query = supabase
        .from("teams")
        .select("*")
        .eq("organization_id", organizationId)
        .order("name", { ascending: true });

      if (department) {
        query = query.eq("department", department);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Team[];
    },
    enabled: !!organizationId,
  });

  useEffect(() => {
    if (!organizationId) return;

    const channel = supabase
      .channel("teams-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "teams",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["teams", organizationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, queryClient]);

  const createTeam = useMutation({
    mutationFn: async (team: TeamInsert) => {
      if (!organizationId) throw new Error("No organization");
      
      const { error } = await supabase
        .from("teams")
        .insert({ ...team, organization_id: organizationId });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams", organizationId] });
    },
  });

  const updateTeam = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Team> & { id: string }) => {
      const { error } = await supabase
        .from("teams")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams", organizationId] });
    },
  });

  const deleteTeam = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("teams").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams", organizationId] });
    },
  });

  const addTeamMember = useMutation({
    mutationFn: async ({ teamId, employeeId }: { teamId: string; employeeId: string }) => {
      const { error } = await supabase
        .from("team_members")
        .insert({ team_id: teamId, employee_id: employeeId });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team_members"] });
    },
  });

  const removeTeamMember = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("team_members").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["team_members"] });
    },
  });

  return {
    teams: teams || [],
    isLoading,
    error,
    createTeam,
    updateTeam,
    deleteTeam,
    addTeamMember,
    removeTeamMember,
  };
}

export function useTeamMembers(teamId?: string) {
  const { data: members, isLoading } = useQuery({
    queryKey: ["team_members", teamId],
    queryFn: async () => {
      if (!teamId) return [];
      
      const { data, error } = await supabase
        .from("team_members")
        .select("*, employees(*)")
        .eq("team_id", teamId);

      if (error) throw error;
      return data;
    },
    enabled: !!teamId,
  });

  return { members: members || [], isLoading };
}
