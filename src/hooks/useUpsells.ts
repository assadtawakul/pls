import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useCurrentEmployee } from "./useCurrentEmployee";

export function useUpsells() {
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const { employee } = useCurrentEmployee();
  const queryClient = useQueryClient();

  const { data: upsells = [], isLoading } = useQuery({
    queryKey: ["upsells", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from("upsells")
        .select(`
          *,
          client:clients(id, name),
          project:projects(id, name)
        `)
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: !!organizationId,
  });

  const createUpsell = useMutation({
    mutationFn: async (upsell: { 
      client_id: string; 
      project_id: string; 
      engagement_type: string; 
      estimated_hours: number; 
      comments?: string | null;
    }) => {
      if (!organizationId || !employee) throw new Error("Missing organization or employee");
      
      const { error } = await supabase.from("upsells").insert({
        organization_id: organizationId,
        created_by: employee.id,
        ...upsell,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["upsells"] });
    },
  });

  return { upsells, isLoading, createUpsell };
}
