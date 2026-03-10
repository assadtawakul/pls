import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import type { Database } from "@/integrations/supabase/types";

type OnboardingTask = Database["public"]["Tables"]["onboarding_tasks"]["Row"];
type OnboardingTaskInsert = Database["public"]["Tables"]["onboarding_tasks"]["Insert"];
type EmployeeOnboarding = Database["public"]["Tables"]["employee_onboarding"]["Row"];

export function useOnboardingTasks() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["onboarding-tasks", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("onboarding_tasks")
        .select("*")
        .eq("organization_id", organization.id)
        .order("order_index", { ascending: true });

      if (error) throw error;
      return data as OnboardingTask[];
    },
    enabled: !!organization?.id,
  });

  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("onboarding-tasks-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "onboarding_tasks",
          filter: `organization_id=eq.${organization.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["onboarding-tasks", organization.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createTask = useMutation({
    mutationFn: async (task: Omit<OnboardingTaskInsert, "organization_id">) => {
      if (!organization?.id) throw new Error("No organization");
      const { data, error } = await supabase
        .from("onboarding_tasks")
        .insert({ ...task, organization_id: organization.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["onboarding-tasks"] });
    },
  });

  const updateTask = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<OnboardingTask> & { id: string }) => {
      const { data, error } = await supabase
        .from("onboarding_tasks")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["onboarding-tasks"] });
    },
  });

  const deleteTask = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("onboarding_tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["onboarding-tasks"] });
    },
  });

  return {
    tasks: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createTask,
    updateTask,
    deleteTask,
  };
}

export function useEmployeeOnboarding(employeeId?: string) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["employee-onboarding", employeeId],
    queryFn: async () => {
      if (!employeeId) return [];

      const { data, error } = await supabase
        .from("employee_onboarding")
        .select(`
          *,
          task:onboarding_tasks(*)
        `)
        .eq("employee_id", employeeId);

      if (error) throw error;
      return data;
    },
    enabled: !!employeeId,
  });

  const completeTask = useMutation({
    mutationFn: async ({ employeeId, taskId }: { employeeId: string; taskId: string }) => {
      const { data, error } = await supabase
        .from("employee_onboarding")
        .upsert({
          employee_id: employeeId,
          task_id: taskId,
          is_completed: true,
          completed_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-onboarding"] });
    },
  });

  const uncompleteTask = useMutation({
    mutationFn: async ({ employeeId, taskId }: { employeeId: string; taskId: string }) => {
      const { data, error } = await supabase
        .from("employee_onboarding")
        .update({
          is_completed: false,
          completed_at: null,
        })
        .eq("employee_id", employeeId)
        .eq("task_id", taskId)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-onboarding"] });
    },
  });

  return {
    onboarding: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    completeTask,
    uncompleteTask,
  };
}

export function useOnboardingProgress() {
  const { organization } = useUserOrganization();

  const query = useQuery({
    queryKey: ["onboarding-progress", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      // Get employees with pending/in_progress onboarding
      const { data: employees, error: empError } = await supabase
        .from("employees")
        .select("*")
        .eq("organization_id", organization.id)
        .in("onboarding_status", ["pending", "in_progress"]);

      if (empError) throw empError;

      // Get all tasks
      const { data: tasks, error: taskError } = await supabase
        .from("onboarding_tasks")
        .select("*")
        .eq("organization_id", organization.id);

      if (taskError) throw taskError;

      // Get progress for each employee
      const progressData = await Promise.all(
        (employees || []).map(async (emp) => {
          const { data: completed } = await supabase
            .from("employee_onboarding")
            .select("*")
            .eq("employee_id", emp.id)
            .eq("is_completed", true);

          return {
            employee: emp,
            totalTasks: tasks?.length || 0,
            completedTasks: completed?.length || 0,
            progress: tasks?.length ? Math.round(((completed?.length || 0) / tasks.length) * 100) : 0,
          };
        })
      );

      return progressData;
    },
    enabled: !!organization?.id,
  });

  return {
    progress: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
  };
}
