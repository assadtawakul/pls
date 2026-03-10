import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "./useCurrentEmployee";
import { useUserOrganization } from "./useUserOrganization";

export function useStarAcknowledgments() {
  const { employee } = useCurrentEmployee();
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const queryClient = useQueryClient();

  const { data: acknowledgedIds, isLoading } = useQuery({
    queryKey: ["star-acknowledgments", employee?.id],
    queryFn: async () => {
      if (!employee?.id) return [];
      
      const { data, error } = await supabase
        .from("star_of_month_acknowledgments")
        .select("star_id")
        .eq("employee_id", employee.id);

      if (error) throw error;
      return data.map((item) => item.star_id);
    },
    enabled: !!employee?.id,
  });

  const acknowledgeStar = useMutation({
    mutationFn: async (starId: string) => {
      if (!employee?.id || !organizationId) {
        throw new Error("Employee or organization not found");
      }

      const { data, error } = await supabase
        .from("star_of_month_acknowledgments")
        .insert({
          star_id: starId,
          employee_id: employee.id,
          organization_id: organizationId,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["star-acknowledgments", employee?.id] });
    },
  });

  return {
    acknowledgedIds: acknowledgedIds || [],
    isLoading,
    acknowledgeStar,
  };
}
