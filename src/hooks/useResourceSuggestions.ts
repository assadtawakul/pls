import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

export interface SuggestedEmployee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  designation: string | null;
  employee_role: string | null;
  department: string;
  status: string;
  avatar_url: string | null;
  matching_technologies: string[];
  proficiency_level: string | null;
  is_available: boolean;
  current_project?: string | null;
  project_manager?: string | null;
}

export function useResourceSuggestions(
  technologies: string[],
  category?: string,
  enabled = false
) {
  const { organization } = useUserOrganization();

  return useQuery({
    queryKey: ["resource-suggestions", organization?.id, technologies, category],
    queryFn: async (): Promise<SuggestedEmployee[]> => {
      if (!organization?.id || technologies.length === 0) return [];

      // Get employees with matching tech stack
      let techQuery = supabase
        .from("employee_tech_stack")
        .select("employee_id, technologies, proficiency_level, category")
        .overlaps("technologies", technologies);

      if (category) {
        techQuery = techQuery.eq("category", category);
      }

      const { data: techData, error: techError } = await techQuery;
      if (techError) throw techError;

      if (!techData || techData.length === 0) return [];

      // Get unique employee IDs with their matching info
      const employeeMatches = new Map<string, { technologies: string[]; proficiency: string | null }>();
      techData.forEach(item => {
        const matchingTechs = item.technologies.filter((t: string) => 
          technologies.map(tech => tech.toLowerCase()).includes(t.toLowerCase())
        );
        const existing = employeeMatches.get(item.employee_id);
        if (!existing || matchingTechs.length > existing.technologies.length) {
          employeeMatches.set(item.employee_id, {
            technologies: matchingTechs,
            proficiency: item.proficiency_level,
          });
        }
      });

      const employeeIds = Array.from(employeeMatches.keys());

      // Fetch employee details
      const { data: employees, error: empError } = await supabase
        .from("employees")
        .select(`
          id,
          first_name,
          last_name,
          email,
          designation,
          employee_role,
          department,
          status,
          avatar_url
        `)
        .in("id", employeeIds)
        .eq("organization_id", organization.id)
        .eq("status", "active");

      if (empError) throw empError;
      if (!employees) return [];

      // Get current project assignments
      const { data: assignments } = await supabase
        .from("project_assignments")
        .select(`
          employee_id,
          project_id,
          projects(name)
        `)
        .in("employee_id", employeeIds);

      const assignmentMap = new Map<string, { project: string | null }>();
      if (assignments) {
        assignments.forEach((a: any) => {
          if (!assignmentMap.has(a.employee_id)) {
            assignmentMap.set(a.employee_id, {
              project: a.projects?.name || null,
            });
          }
        });
      }

      // Build suggestions
      return employees.map(emp => {
        const match = employeeMatches.get(emp.id);
        const assignment = assignmentMap.get(emp.id);
        
        return {
          ...emp,
          matching_technologies: match?.technologies || [],
          proficiency_level: match?.proficiency || null,
          is_available: !assignment,
          current_project: assignment?.project || null,
          project_manager: null,
        };
      }).sort((a, b) => {
        // Sort by: availability first, then by number of matching technologies
        if (a.is_available !== b.is_available) {
          return a.is_available ? -1 : 1;
        }
        return b.matching_technologies.length - a.matching_technologies.length;
      });
    },
    enabled: enabled && !!organization?.id && technologies.length > 0,
  });
}
