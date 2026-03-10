import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import type { Database } from "@/integrations/supabase/types";

type Employee = Database["public"]["Tables"]["employees"]["Row"];
type EmployeeInsert = Database["public"]["Tables"]["employees"]["Insert"];
type EmployeeUpdate = Database["public"]["Tables"]["employees"]["Update"];

export interface EmployeeWithDetails extends Employee {
  personal_info?: {
    primary_mobile?: string;
    date_of_birth?: string;
    cnic_number?: string;
    personal_email?: string;
    current_address?: string;
    city?: string;
    blood_group?: string;
    emergency_contact_name?: string;
    emergency_contact_number?: string;
    father_name?: string;
    marital_status?: string;
    gender?: string;
  };
  professional_info?: {
    office_start_time?: string;
    experience_at_pl?: number;
    experience_before_pl?: number;
    reporting_office?: string;
    employment_status?: string;
    required_working_hours?: number;
    reporting_manager_id?: string;
  };
}

export function useEmployees(department?: "ops" | "hr" | "accounts" | "finance") {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["employees", organization?.id, department],
    queryFn: async () => {
      if (!organization?.id) return [];

      let q = supabase
        .from("employees")
        .select("*")
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (department) {
        q = q.eq("department", department as any);
      }

      const { data, error } = await q;
      if (error) throw error;
      return data as Employee[];
    },
    enabled: !!organization?.id,
  });

  // Real-time subscription
  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("employees-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "employees",
          filter: `organization_id=eq.${organization.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["employees", organization.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createEmployee = useMutation({
    mutationFn: async (employee: Omit<EmployeeInsert, "organization_id">) => {
      if (!organization?.id) throw new Error("No organization");
      const { data, error } = await supabase
        .from("employees")
        .insert({ ...employee, organization_id: organization.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  const updateEmployee = useMutation({
    mutationFn: async ({ id, ...updates }: EmployeeUpdate & { id: string }) => {
      const { error } = await supabase
        .from("employees")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  const deleteEmployee = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("employees").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  const terminateEmployee = useMutation({
    mutationFn: async ({
      id,
      termination_type,
      termination_date,
      termination_reason,
      exit_date,
    }: {
      id: string;
      termination_type: "terminated" | "resigned";
      termination_date: string;
      termination_reason: string;
      exit_date: string;
    }) => {
      const { data, error } = await supabase
        .from("employees")
        .update({
          status: termination_type,
          termination_type,
          termination_date,
          termination_reason,
          exit_date,
        })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  const toggleTDReport = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase
        .from("employees")
        .update({ td_report_enabled: enabled })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  const reinstateEmployee = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("employees")
        .update({
          status: "active",
          termination_type: null,
          termination_date: null,
          termination_reason: null,
          exit_date: null,
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  return {
    employees: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    terminateEmployee,
    reinstateEmployee,
    toggleTDReport,
  };
}

export function useEmployeesWithDetails(department?: "ops" | "hr" | "accounts" | "finance") {
  const { organization } = useUserOrganization();

  const query = useQuery({
    queryKey: ["employees-with-details", organization?.id, department],
    queryFn: async () => {
      if (!organization?.id) return [];

      let q = supabase
        .from("employees")
        .select(`
          *,
          personal_info:employee_personal_info(*),
          professional_info:employee_professional_info(*)
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (department) {
        q = q.eq("department", department as any);
      }

      const { data, error } = await q;
      if (error) throw error;
      return data as EmployeeWithDetails[];
    },
    enabled: !!organization?.id,
  });

  return {
    employees: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
  };
}
