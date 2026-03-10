import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface CurrentEmployee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  department: "ops" | "hr" | "accounts" | "finance" | "admin" | "front_desk" | "pmo";
  employee_role:
    | "professional"
    | "team_lead"
    | "project_manager"
    | "engagement_manager"
    | "trainee_project_manager"
    | null;
  designation: string | null;
  organization_id: string;
  employee_code: string | null;
  onboarding_tour_completed: boolean;
  personal_phone: string | null;
  emergency_contact: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  blood_group: string | null;
}

interface LeaderInfo {
  isLeader: boolean;
  department: "ops" | "hr" | "accounts" | "finance" | "admin" | "front_desk" | "pmo" | null;
}

export function useCurrentEmployee() {
  const { user } = useAuth();

  const { data: employee, isLoading: employeeLoading } = useQuery({
    queryKey: ["currentEmployee", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;

      const { data, error } = await supabase
        .from("employees")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data as unknown as CurrentEmployee | null;
    },
    enabled: !!user?.id,
  });

  const { data: leaderInfo, isLoading: leaderLoading } = useQuery({
    queryKey: ["departmentLeader", user?.id],
    queryFn: async () => {
      if (!user?.id) return { isLeader: false, department: null } as LeaderInfo;

      const { data, error } = await supabase
        .from("department_leaders")
        .select("department")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error && error.code !== "PGRST116") throw error;

      return {
        isLeader: !!data,
        department: data?.department || null,
      } as LeaderInfo;
    },
    enabled: !!user?.id,
  });

  return {
    employee,
    isLeader: leaderInfo?.isLeader ?? false,
    leaderDepartment: leaderInfo?.department ?? null,
    isLoading: employeeLoading || leaderLoading,
  };
}
