import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useToast } from "./use-toast";

export interface Playbook {
  id: string;
  organization_id: string;
  title: string;
  content: string;
  category: string;
  is_published: boolean;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export function usePlaybooks() {
  const { organization, isLoading: orgLoading } = useUserOrganization();
  const organizationId = organization?.id;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: playbooks, isLoading, error, refetch } = useQuery({
    queryKey: ["playbooks", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];

      const { data, error } = await supabase
        .from("playbooks")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Playbook[];
    },
    enabled: !!organizationId && !orgLoading,
  });

  const createPlaybook = useMutation({
    mutationFn: async (data: { title: string; content: string; category: string }) => {
      if (!organizationId) throw new Error("No organization");

      const { data: user } = await supabase.auth.getUser();

      const { data: playbook, error } = await supabase
        .from("playbooks")
        .insert({
          organization_id: organizationId,
          title: data.title,
          content: data.content,
          category: data.category,
          created_by: user.user?.id,
          updated_by: user.user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return playbook;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playbooks"] });
      toast({ title: "Playbook created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error creating playbook", description: error.message, variant: "destructive" });
    },
  });

  const updatePlaybook = useMutation({
    mutationFn: async (data: { id: string; title: string; content: string; category: string; is_published?: boolean }) => {
      const { data: user } = await supabase.auth.getUser();

      const { data: playbook, error } = await supabase
        .from("playbooks")
        .update({
          title: data.title,
          content: data.content,
          category: data.category,
          is_published: data.is_published,
          updated_by: user.user?.id,
        })
        .eq("id", data.id)
        .select()
        .single();

      if (error) throw error;
      return playbook;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playbooks"] });
      toast({ title: "Playbook updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error updating playbook", description: error.message, variant: "destructive" });
    },
  });

  const deletePlaybook = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("playbooks")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playbooks"] });
      toast({ title: "Playbook deleted successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error deleting playbook", description: error.message, variant: "destructive" });
    },
  });

  return {
    playbooks: playbooks || [],
    isLoading: isLoading || orgLoading,
    error,
    refetch,
    createPlaybook,
    updatePlaybook,
    deletePlaybook,
  };
}
