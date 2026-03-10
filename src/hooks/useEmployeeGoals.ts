import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "./useCurrentEmployee";
import { useUserOrganization } from "./useUserOrganization";

export interface DesignationKPI {
  id: string;
  kpi_name: string;
  weight: number;
  display_order: number;
}

export interface FeedbackComment {
  id: string;
  cycle_month: string;
  comments: string;
  rolled_out_at: string | null;
}

export function useEmployeeGoals() {
  const { employee } = useCurrentEmployee();
  const { organization } = useUserOrganization();

  // Get KPIs based on employee's designation
  const { data: kpis, isLoading: kpisLoading } = useQuery({
    queryKey: ["employee-kpis", employee?.id, employee?.designation],
    queryFn: async () => {
      if (!employee?.designation || !organization?.id) return [];

      // First get the designation ID
      const { data: designation, error: desError } = await supabase
        .from("designations")
        .select("id")
        .eq("organization_id", organization.id)
        .eq("name", employee.designation)
        .maybeSingle();

      if (desError || !designation) return [];

      // Then get the KPIs for that designation
      const { data: kpisData, error: kpisError } = await supabase
        .from("designation_kpis")
        .select("id, kpi_name, weight, display_order")
        .eq("designation_id", designation.id)
        .order("display_order", { ascending: true });

      if (kpisError) throw kpisError;
      return kpisData as DesignationKPI[];
    },
    enabled: !!employee?.designation && !!organization?.id,
  });

  // Get rolled out feedback comments for the employee
  const { data: feedbackComments, isLoading: feedbackLoading } = useQuery({
    queryKey: ["employee-feedback-comments", employee?.id],
    queryFn: async () => {
      if (!employee?.id) return [];

      const { data, error } = await supabase
        .from("employee_monthly_feedback")
        .select(`
          id, 
          comment,
          submitted_at,
          cycle:monthly_feedback_cycles(id, cycle_month, status)
        `)
        .eq("employee_id", employee.id)
        .eq("status", "rolled_out")
        .not("submitted_at", "is", null)
        .order("submitted_at", { ascending: false })
        .limit(12);

      if (error) throw error;
      
      // Transform to expected format
      return (data || []).map((item: any) => ({
        id: item.id,
        cycle_month: item.cycle?.cycle_month || "",
        comments: item.comment || "",
        rolled_out_at: item.submitted_at,
      })) as FeedbackComment[];
    },
    enabled: !!employee?.id,
  });

  // Calculate stats
  const totalWeight = kpis?.reduce((sum, kpi) => sum + kpi.weight, 0) || 0;
  const kpiCount = kpis?.length || 0;

  return {
    kpis: kpis || [],
    feedbackComments: feedbackComments || [],
    totalWeight,
    kpiCount,
    isLoading: kpisLoading || feedbackLoading,
  };
}
