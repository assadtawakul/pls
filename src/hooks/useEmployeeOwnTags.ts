import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "./useCurrentEmployee";
import { format } from "date-fns";
import type { EmployeeDailyTag } from "./useEmployeeDailyTags";

export function useEmployeeOwnTags(startDate: Date, endDate: Date) {
  const { employee } = useCurrentEmployee();
  const start = format(startDate, "yyyy-MM-dd");
  const end = format(endDate, "yyyy-MM-dd");

  const { data, isLoading, error } = useQuery({
    queryKey: ["employee-own-tags", employee?.id, start, end],
    queryFn: async () => {
      if (!employee?.id) return [];

      const { data, error } = await supabase
        .from("employee_daily_tags")
        .select("*")
        .eq("employee_id", employee.id)
        .gte("tag_date", start)
        .lte("tag_date", end)
        .order("tag_date", { ascending: false });

      if (error) throw error;
      return data as EmployeeDailyTag[];
    },
    enabled: !!employee?.id,
  });

  return { tags: data || [], isLoading, error };
}
