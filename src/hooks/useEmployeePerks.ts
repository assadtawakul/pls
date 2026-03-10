import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

export interface EmployeePerk {
  id: string;
  employee_id: string;
  insurance_eligible: boolean;
  star_of_month_eligible: boolean;
  weekend_compensation_eligible: boolean;
  leave_encashment_eligible: boolean;
  provident_fund_eligible: boolean;
  late_sitting_compensation_eligible: boolean;
  marriage_bonus_eligible: boolean;
  created_at: string;
  updated_at: string;
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    department: string;
    designation: string | null;
  };
}

export function useEmployeePerks() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: employeePerks, isLoading, error } = useQuery({
    queryKey: ["employee-perks", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      // Get employees first, then join with perks
      const { data: employees, error: empError } = await supabase
        .from("employees")
        .select(`
          id,
          first_name,
          last_name,
          email,
          department,
          designation,
          employee_perks (*)
        `)
        .eq("organization_id", organization.id)
        .eq("status", "active");

      if (empError) throw empError;

      // Map to a structure with perks data
      return employees.map((emp) => ({
        employee_id: emp.id,
        employee: {
          id: emp.id,
          first_name: emp.first_name,
          last_name: emp.last_name,
          email: emp.email,
          department: emp.department,
          designation: emp.designation,
        },
        ...((emp.employee_perks as EmployeePerk | null) || {
          id: null,
          insurance_eligible: false,
          star_of_month_eligible: true,
          weekend_compensation_eligible: false,
          leave_encashment_eligible: false,
          provident_fund_eligible: false,
          late_sitting_compensation_eligible: false,
          marriage_bonus_eligible: false,
        }),
      }));
    },
    enabled: !!organization?.id,
  });

  const updateEmployeePerk = useMutation({
    mutationFn: async ({
      employee_id,
      ...data
    }: {
      employee_id: string;
      insurance_eligible?: boolean;
      star_of_month_eligible?: boolean;
      weekend_compensation_eligible?: boolean;
      leave_encashment_eligible?: boolean;
      provident_fund_eligible?: boolean;
      late_sitting_compensation_eligible?: boolean;
      marriage_bonus_eligible?: boolean;
    }) => {
      // Check if record exists
      const { data: existing } = await supabase
        .from("employee_perks")
        .select("id")
        .eq("employee_id", employee_id)
        .single();

      if (existing) {
        const { error } = await supabase
          .from("employee_perks")
          .update(data)
          .eq("employee_id", employee_id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("employee_perks").insert({
          employee_id,
          ...data,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-perks"] });
    },
  });

  return {
    employeePerks,
    isLoading,
    error,
    updateEmployeePerk,
  };
}
