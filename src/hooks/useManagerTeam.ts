import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "./useCurrentEmployee";
import { useUserOrganization } from "./useUserOrganization";

interface TeamMember {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  designation: string | null;
  department: string;
  employee_role: string | null;
  avatar_url: string | null;
  status: string;
  employee_code: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

async function fetchManagerTeam(employeeId: string, organizationId: string): Promise<TeamMember[]> {
  const { data: projectsData } = await db
    .from("projects")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("manager_id", employeeId);

  const projectIdList = (projectsData || []).map((p: any) => p.id);

  let projectAssignedIds: string[] = [];
  if (projectIdList.length > 0) {
    const { data: assignData } = await db
      .from("project_assignments")
      .select("employee_id")
      .in("project_id", projectIdList);
    projectAssignedIds = (assignData || []).map((a: any) => a.employee_id);
  }

  const { data: reportsData } = await db
    .from("employees")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("reports_to", employeeId)
    .eq("status", "active");

  const directReportIds = (reportsData || []).map((e: any) => e.id);
  const allIds = [...new Set([...projectAssignedIds, ...directReportIds])].filter((id) => id !== employeeId);
  if (allIds.length === 0) return [];

  const { data: teamData } = await db
    .from("employees")
    .select("id, first_name, last_name, email, designation, department, employee_role, avatar_url, status, employee_code")
    .in("id", allIds)
    .eq("status", "active")
    .order("first_name");

  // Exclude higher-ups who shouldn't be managed by PMs
  const excludedRoles = ['director', 'engagement_manager'];
  
  return ((teamData || []) as TeamMember[]).filter((m) => {
    // Always exclude directors and EMs - they are above PMs in hierarchy
    if (m.employee_role && excludedRoles.includes(m.employee_role)) return false;
    
    // Include if they're assigned to manager's projects OR are direct reports
    // This already handles the proper filtering via projectAssignedIds
    return !m.employee_role || 
           m.employee_role === "professional" || 
           m.employee_role === "team_lead" || 
           m.employee_role === "trainee_project_manager" ||
           projectAssignedIds.includes(m.id);
  });
}

export function useManagerTeam() {
  const { employee } = useCurrentEmployee();
  const { organization } = useUserOrganization();
  const employeeId = employee?.id;
  const organizationId = organization?.id;

  const query = useQuery({
    queryKey: ["manager-team", employeeId, organizationId],
    queryFn: () => fetchManagerTeam(employeeId!, organizationId!),
    enabled: !!employeeId && !!organizationId,
  });

  return {
    teamMembers: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
  };
}
