import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEmployees } from "./useEmployees";
import { useEffect, useCallback } from "react";

export const LEAVE_DEFAULTS = {
  annual_leaves: 5,
  sick_leaves: 7,
  casual_leaves: 5,
  carry_forward: 0,
};

export interface LeaveQuota {
  id: string;
  organization_id: string;
  employee_id: string;
  year: number;
  annual_leaves: number;
  sick_leaves: number;
  casual_leaves: number;
  used_annual: number;
  used_sick: number;
  used_casual: number;
  carry_forward: number;
  created_at: string;
  updated_at: string;
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    department: string;
  };
}

export function useLeaveQuota(year?: number) {
  const { organization } = useUserOrganization();
  const { employees } = useEmployees();
  const queryClient = useQueryClient();
  const currentYear = year || new Date().getFullYear();

  const { data: leaveQuotas, isLoading, error } = useQuery({
    queryKey: ["leave-quota", organization?.id, currentYear],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("leave_quota")
        .select(`
          *,
          employee:employees (
            id,
            first_name,
            last_name,
            email,
            department
          )
        `)
        .eq("organization_id", organization.id)
        .eq("year", currentYear)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as LeaveQuota[];
    },
    enabled: !!organization?.id,
  });

  const initializeMissing = useCallback(async () => {
    if (!organization?.id || !employees || !leaveQuotas) return;

    const activeEmployees = employees.filter((e) => e.status === "active");
    const existingIds = new Set(leaveQuotas.map((q) => q.employee_id));
    const missing = activeEmployees.filter((e) => !existingIds.has(e.id));

    if (missing.length === 0) return;

    const rows = missing.map((emp) => ({
      organization_id: organization.id,
      employee_id: emp.id,
      year: currentYear,
      ...LEAVE_DEFAULTS,
    }));

    const { error } = await supabase.from("leave_quota").insert(rows);
    if (error) {
      console.error("Auto-init leave quotas failed:", error);
    } else {
      queryClient.invalidateQueries({ queryKey: ["leave-quota"] });
    }
  }, [organization?.id, employees, leaveQuotas, currentYear, queryClient]);

  useEffect(() => {
    initializeMissing();
  }, [initializeMissing]);

  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("leave-quota-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "leave_quota",
          filter: `organization_id=eq.${organization.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["leave-quota"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createLeaveQuota = useMutation({
    mutationFn: async (data: {
      employee_id: string;
      year?: number;
      annual_leaves?: number;
      sick_leaves?: number;
      casual_leaves?: number;
      carry_forward?: number;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase.from("leave_quota").insert({
        organization_id: organization.id,
        employee_id: data.employee_id,
        year: data.year || currentYear,
        annual_leaves: data.annual_leaves ?? LEAVE_DEFAULTS.annual_leaves,
        sick_leaves: data.sick_leaves ?? LEAVE_DEFAULTS.sick_leaves,
        casual_leaves: data.casual_leaves ?? LEAVE_DEFAULTS.casual_leaves,
        carry_forward: data.carry_forward ?? 0,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-quota"] });
    },
  });

  const updateLeaveQuota = useMutation({
    mutationFn: async ({
      id,
      ...data
    }: Partial<LeaveQuota> & { id: string }) => {
      const { error } = await supabase
        .from("leave_quota")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-quota"] });
    },
  });

  const deleteLeaveQuota = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("leave_quota").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-quota"] });
    },
  });

  const stats = {
    totalEmployees: leaveQuotas?.length || 0,
    totalAnnualUsed: leaveQuotas?.reduce((acc, q) => acc + q.used_annual, 0) || 0,
    totalSickUsed: leaveQuotas?.reduce((acc, q) => acc + q.used_sick, 0) || 0,
    totalCasualUsed: leaveQuotas?.reduce((acc, q) => acc + q.used_casual, 0) || 0,
  };

  return {
    leaveQuotas,
    isLoading,
    error,
    stats,
    createLeaveQuota,
    updateLeaveQuota,
    deleteLeaveQuota,
  };
}
