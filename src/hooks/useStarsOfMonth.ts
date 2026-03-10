import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useCurrentEmployee } from "./useCurrentEmployee";
import { useEffect } from "react";

interface StarOfMonth {
  id: string;
  employee_id: string;
  employee_name: string;
  department: string;
  month: string; // YYYY-MM format
  reason: string;
  awarded_by: string | null;
  awarded_at: string;
}

export function useStarsOfMonth() {
  const { membership } = useUserOrganization();
  const { employee } = useCurrentEmployee();
  const organizationId = membership?.organization_id;
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["stars-of-month", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from("stars_of_month")
        .select(`
          id,
          employee_id,
          month,
          reason,
          awarded_by,
          created_at,
          employee:employees!stars_of_month_employee_id_fkey (
            first_name,
            last_name,
            department
          )
        `)
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      return data.map((item) => ({
        id: item.id,
        employee_id: item.employee_id,
        employee_name: item.employee 
          ? `${item.employee.first_name} ${item.employee.last_name}` 
          : "Unknown Employee",
        department: item.employee?.department || "Unknown",
        month: typeof item.month === 'string' ? item.month.substring(0, 7) : String(item.month).substring(0, 7),
        reason: item.reason,
        awarded_by: item.awarded_by,
        awarded_at: item.created_at,
      })) as StarOfMonth[];
    },
    enabled: !!organizationId,
  });

  // Subscribe to realtime changes
  useEffect(() => {
    if (!organizationId) return;

    const channel = supabase
      .channel("stars-of-month-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "stars_of_month",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["stars-of-month", organizationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, queryClient]);

  const awardStar = useMutation({
    mutationFn: async (data: { 
      employee_id: string; 
      month: string; 
      reason: string 
    }) => {
      if (!organizationId) throw new Error("No organization");
      
      // Get the current auth user ID (awarded_by FK references profiles table, not employees)
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data: newStar, error } = await supabase
        .from("stars_of_month")
        .insert({
          employee_id: data.employee_id,
          month: `${data.month}-01`, // Convert YYYY-MM to date
          reason: data.reason,
          awarded_by: user?.id || null,
          organization_id: organizationId,
        })
        .select()
        .single();

      if (error) throw error;
      return newStar;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stars-of-month"] });
    },
  });

  const removeStar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("stars_of_month")
        .delete()
        .eq("id", id);
        
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stars-of-month"] });
    },
  });

  return {
    stars: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    awardStar,
    removeStar,
  };
}
