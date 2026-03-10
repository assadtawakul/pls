import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

interface Skill {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  organization_id: string;
  created_at: string;
  updated_at: string;
}

export function useSkills() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["skills", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("skills")
        .select("*")
        .eq("organization_id", organization.id)
        .order("name");

      if (error) throw error;
      return data as Skill[];
    },
    enabled: !!organization?.id,
  });

  const createSkill = useMutation({
    mutationFn: async (data: { name: string; category?: string; description?: string }) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase
        .from("skills")
        .insert({
          name: data.name,
          category: data.category || null,
          description: data.description || null,
          organization_id: organization.id,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
    },
  });

  const updateSkill = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; name?: string; category?: string; description?: string }) => {
      const { error } = await supabase
        .from("skills")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
    },
  });

  const deleteSkill = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("skills")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
    },
  });

  return {
    skills: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createSkill,
    updateSkill,
    deleteSkill,
  };
}
