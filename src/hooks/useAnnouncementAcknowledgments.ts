import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "./useCurrentEmployee";
import { useUserOrganization } from "./useUserOrganization";

export function useAnnouncementAcknowledgments() {
  const { employee } = useCurrentEmployee();
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const queryClient = useQueryClient();

  const { data: acknowledgedIds, isLoading } = useQuery({
    queryKey: ["announcement-acknowledgments", employee?.id],
    queryFn: async () => {
      if (!employee?.id) return [];
      
      const { data, error } = await supabase
        .from("announcement_acknowledgments")
        .select("announcement_id")
        .eq("employee_id", employee.id);

      if (error) throw error;
      return data.map((item) => item.announcement_id);
    },
    enabled: !!employee?.id,
  });

  const acknowledgeAnnouncement = useMutation({
    mutationFn: async (announcementId: string) => {
      if (!employee?.id || !organizationId) {
        throw new Error("Employee or organization not found");
      }

      const { data, error } = await supabase
        .from("announcement_acknowledgments")
        .insert({
          announcement_id: announcementId,
          employee_id: employee.id,
          organization_id: organizationId,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcement-acknowledgments", employee?.id] });
    },
  });

  return {
    acknowledgedIds: acknowledgedIds || [],
    isLoading,
    acknowledgeAnnouncement,
  };
}
