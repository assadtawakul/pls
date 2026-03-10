import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "./useCurrentEmployee";

export function useOnboardingTour() {
  const { employee, isLoading } = useCurrentEmployee();
  const queryClient = useQueryClient();

  const needsOnboardingTour = !isLoading && employee && !employee.onboarding_tour_completed;

  const completeOnboardingTour = useMutation({
    mutationFn: async () => {
      if (!employee?.id) throw new Error("No employee");
      
      const { error } = await supabase
        .from("employees")
        .update({ onboarding_tour_completed: true })
        .eq("id", employee.id);
      
      if (error) throw error;
    },
    onSuccess: async () => {
      // Force immediate refetch to update UI without waiting for realtime
      await queryClient.invalidateQueries({ queryKey: ["currentEmployee"] });
      await queryClient.refetchQueries({ queryKey: ["currentEmployee"], type: "active" });
    },
  });

  return {
    needsOnboardingTour,
    isLoading,
    completeOnboardingTour,
  };
}
