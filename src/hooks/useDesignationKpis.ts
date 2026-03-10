import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { getKpisForDesignation } from "@/lib/designations";

export interface DesignationKpi {
  id: string;
  organization_id: string;
  designation_id: string;
  kpi_name: string;
  weight: number;
  display_order: number;
  created_at: string;
}

// Re-export for backward compatibility
export { getKpisForDesignation };

export function useDesignationKpis(designationId?: string) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["designation-kpis", organization?.id, designationId],
    queryFn: async () => {
      if (!organization?.id) return [];

      let queryBuilder = supabase
        .from("designation_kpis")
        .select("*")
        .eq("organization_id", organization.id)
        .order("display_order");

      if (designationId) {
        queryBuilder = queryBuilder.eq("designation_id", designationId);
      }

      const { data, error } = await queryBuilder;

      if (error) throw error;
      return data as DesignationKpi[];
    },
    enabled: !!organization?.id,
  });

  const seedKpisForDesignation = useMutation({
    mutationFn: async ({
      designationId,
      designationName,
    }: {
      designationId: string;
      designationName: string;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      // Use the centralized KPI lookup
      const kpis = getKpisForDesignation(designationName);
      if (!kpis || kpis.length === 0) return [];

      const insertData = kpis.map((kpi, index) => ({
        organization_id: organization.id,
        designation_id: designationId,
        kpi_name: kpi.name,
        weight: kpi.weight,
        display_order: index,
      }));

      const { data, error } = await supabase
        .from("designation_kpis")
        .insert(insertData)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["designation-kpis"] });
    },
  });

  return {
    kpis: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    seedKpisForDesignation,
  };
}
