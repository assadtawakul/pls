import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "./useCurrentEmployee";

export interface EmployeeLeaveQuota {
  id: string;
  year: number;
  annual_leaves: number;
  sick_leaves: number;
  casual_leaves: number;
  used_annual: number;
  used_sick: number;
  used_casual: number;
  carry_forward: number;
}

export function useEmployeeLeaveQuota(year?: number) {
  const { employee } = useCurrentEmployee();
  const currentYear = year || new Date().getFullYear();

  const { data: leaveQuota, isLoading, error } = useQuery({
    queryKey: ["employee-leave-quota", employee?.id, currentYear],
    queryFn: async () => {
      if (!employee?.id) return null;

      const { data, error } = await supabase
        .from("leave_quota")
        .select("*")
        .eq("employee_id", employee.id)
        .eq("year", currentYear)
        .maybeSingle();

      if (error) throw error;
      return data as EmployeeLeaveQuota | null;
    },
    enabled: !!employee?.id,
  });

  // Calculate remaining leaves
  const remaining = leaveQuota ? {
    annual: leaveQuota.annual_leaves + leaveQuota.carry_forward - leaveQuota.used_annual,
    sick: leaveQuota.sick_leaves - leaveQuota.used_sick,
    casual: leaveQuota.casual_leaves - leaveQuota.used_casual,
  } : {
    annual: 0,
    sick: 0,
    casual: 0,
  };

  const total = leaveQuota ? {
    annual: leaveQuota.annual_leaves + leaveQuota.carry_forward,
    sick: leaveQuota.sick_leaves,
    casual: leaveQuota.casual_leaves,
  } : {
    annual: 0,
    sick: 0,
    casual: 0,
  };

  const used = leaveQuota ? {
    annual: leaveQuota.used_annual,
    sick: leaveQuota.used_sick,
    casual: leaveQuota.used_casual,
  } : {
    annual: 0,
    sick: 0,
    casual: 0,
  };

  return {
    leaveQuota,
    remaining,
    total,
    used,
    isLoading,
    error,
  };
}
