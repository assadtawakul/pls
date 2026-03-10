import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useCurrentEmployee } from "./useCurrentEmployee";

export interface AccountClosing {
  id: string;
  employee_id: string;
  organization_id: string;
  approved_by: string | null;
  approved_at: string | null;
  checklist: { item_id: string; name: string; checked: boolean }[];
  status: "pending" | "completed";
  created_at: string;
  updated_at: string;
}

export function useAccountClosing() {
  const { organization } = useUserOrganization();
  const { employee: currentEmployee } = useCurrentEmployee();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["account-closing", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("employee_account_closing")
        .select("*")
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as AccountClosing[];
    },
    enabled: !!organization?.id,
  });

  const getClosingForEmployee = (employeeId: string) => {
    return query.data?.find((c) => c.employee_id === employeeId);
  };

  const createOrUpdateClosing = useMutation({
    mutationFn: async ({
      employeeId,
      checklist,
    }: {
      employeeId: string;
      checklist: { item_id: string; name: string; checked: boolean }[];
    }) => {
      if (!organization?.id) throw new Error("No organization");

      // Check if closing already exists
      const existing = query.data?.find((c) => c.employee_id === employeeId);

      if (existing) {
        const { data, error } = await supabase
          .from("employee_account_closing")
          .update({
            checklist,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from("employee_account_closing")
          .insert({
            employee_id: employeeId,
            organization_id: organization.id,
            checklist,
            status: "pending",
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-closing"] });
    },
  });

  const approveClosing = useMutation({
    mutationFn: async ({
      employeeId,
      checklist,
    }: {
      employeeId: string;
      checklist: { item_id: string; name: string; checked: boolean }[];
    }) => {
      if (!organization?.id) throw new Error("No organization");
      if (!currentEmployee?.id) throw new Error("No current employee");

      const existing = query.data?.find((c) => c.employee_id === employeeId);

      if (existing) {
        const { data, error } = await supabase
          .from("employee_account_closing")
          .update({
            checklist,
            status: "completed",
            approved_by: currentEmployee.id,
            approved_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .select()
          .single();

        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from("employee_account_closing")
          .insert({
            employee_id: employeeId,
            organization_id: organization.id,
            checklist,
            status: "completed",
            approved_by: currentEmployee.id,
            approved_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-closing"] });
    },
  });

  return {
    closings: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    getClosingForEmployee,
    createOrUpdateClosing,
    approveClosing,
  };
}
