import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface TechStackItem {
  id: string;
  project_id: string;
  technology_name: string;
  category: string | null;
  created_at: string;
}

export function useProjectTechStack(projectId?: string) {
  const queryClient = useQueryClient();

  const { data: techStack, isLoading, error } = useQuery({
    queryKey: ["project-tech-stack", projectId],
    queryFn: async () => {
      if (!projectId) return [];

      const { data, error } = await supabase
        .from("project_tech_stack")
        .select("*")
        .eq("project_id", projectId)
        .order("category", { ascending: true });

      if (error) throw error;
      return data as TechStackItem[];
    },
    enabled: !!projectId,
  });

  const addTechnology = useMutation({
    mutationFn: async (data: { project_id: string; technology_name: string; category?: string }) => {
      const { error } = await supabase.from("project_tech_stack").insert({
        project_id: data.project_id,
        technology_name: data.technology_name,
        category: data.category || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-tech-stack"] });
      toast.success("Technology added to project");
    },
    onError: () => {
      toast.error("Failed to add technology");
    },
  });

  const removeTechnology = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("project_tech_stack").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-tech-stack"] });
      toast.success("Technology removed from project");
    },
    onError: () => {
      toast.error("Failed to remove technology");
    },
  });

  // Get tech stack grouped by category
  const groupedTechStack = techStack?.reduce((acc, item) => {
    const category = item.category || "Other";
    if (!acc[category]) acc[category] = [];
    acc[category].push(item);
    return acc;
  }, {} as Record<string, TechStackItem[]>) || {};

  return {
    techStack: techStack || [],
    groupedTechStack,
    isLoading,
    error,
    addTechnology,
    removeTechnology,
  };
}

// Hook to get all tech stack items across all projects (for reports)
export function useAllProjectsTechStack() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["all-projects-tech-stack"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("project_tech_stack")
        .select(`
          *,
          project:projects (
            id,
            name,
            status
          )
        `)
        .order("technology_name");

      if (error) throw error;
      return data;
    },
  });

  // Count technologies across all projects
  const techCounts = data?.reduce((acc, item) => {
    if (!acc[item.technology_name]) {
      acc[item.technology_name] = { count: 0, category: item.category };
    }
    acc[item.technology_name].count++;
    return acc;
  }, {} as Record<string, { count: number; category: string | null }>) || {};

  return {
    allTechStack: data || [],
    techCounts,
    isLoading,
    error,
  };
}
