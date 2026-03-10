import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { toast } from "sonner";

export interface EmployeeTechStack {
  id: string;
  employee_id: string;
  category: string;
  technologies: string[];
  proficiency_level: string | null;
  created_at: string;
  updated_at: string;
}

export interface QASkills {
  id: string;
  employee_id: string;
  core_skills: string[];
  additional_skills: string[];
  created_at: string;
  updated_at: string;
}

export function useEmployeeTechStack(employeeId?: string) {
  const queryClient = useQueryClient();

  const { data: techStack, isLoading, error } = useQuery({
    queryKey: ["employee-tech-stack", employeeId],
    queryFn: async () => {
      if (!employeeId) return [];

      const { data, error } = await supabase
        .from("employee_tech_stack")
        .select("*")
        .eq("employee_id", employeeId)
        .order("category");

      if (error) throw error;
      return data as EmployeeTechStack[];
    },
    enabled: !!employeeId,
  });

  const upsertTechStack = useMutation({
    mutationFn: async (data: Omit<EmployeeTechStack, "id" | "created_at" | "updated_at">) => {
      const { error } = await supabase
        .from("employee_tech_stack")
        .upsert(data, { onConflict: "employee_id,category" });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-tech-stack"] });
      toast.success("Tech stack updated");
    },
    onError: () => {
      toast.error("Failed to update tech stack");
    },
  });

  const deleteTechStack = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("employee_tech_stack").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-tech-stack"] });
      toast.success("Tech stack entry deleted");
    },
    onError: () => {
      toast.error("Failed to delete tech stack entry");
    },
  });

  return {
    techStack: techStack || [],
    isLoading,
    error,
    upsertTechStack,
    deleteTechStack,
  };
}

export function useQASkills(employeeId?: string) {
  const queryClient = useQueryClient();

  const { data: qaSkills, isLoading, error } = useQuery({
    queryKey: ["qa-skills", employeeId],
    queryFn: async () => {
      if (!employeeId) return null;

      const { data, error } = await supabase
        .from("qa_skills")
        .select("*")
        .eq("employee_id", employeeId)
        .maybeSingle();

      if (error) throw error;
      return data as QASkills | null;
    },
    enabled: !!employeeId,
  });

  const upsertQASkills = useMutation({
    mutationFn: async (data: Omit<QASkills, "id" | "created_at" | "updated_at">) => {
      const { error } = await supabase
        .from("qa_skills")
        .upsert(data, { onConflict: "employee_id" });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["qa-skills"] });
      toast.success("QA skills updated");
    },
    onError: () => {
      toast.error("Failed to update QA skills");
    },
  });

  return {
    qaSkills,
    isLoading,
    error,
    upsertQASkills,
  };
}

export function useSearchEmployeesByTech() {
  const { organization } = useUserOrganization();

  const searchByTechnology = async (technologies: string[], category?: string) => {
    if (!organization?.id) return [];

    let query = supabase
      .from("employee_tech_stack")
      .select(`
        employee_id,
        category,
        technologies,
        proficiency_level
      `)
      .overlaps("technologies", technologies);

    if (category) {
      query = query.eq("category", category);
    }

    const { data, error } = await query;
    if (error) throw error;

    // Get unique employee IDs
    const employeeIds = [...new Set(data.map(d => d.employee_id))];
    
    if (employeeIds.length === 0) return [];

    // Fetch employee details
    const { data: employees, error: empError } = await supabase
      .from("employees")
      .select("*")
      .in("id", employeeIds)
      .eq("organization_id", organization.id)
      .eq("status", "active");

    if (empError) throw empError;
    return employees;
  };

  const searchQABySkills = async (skills: string[]) => {
    if (!organization?.id) return [];

    const { data, error } = await supabase
      .from("qa_skills")
      .select("employee_id")
      .or(`core_skills.ov.{${skills.join(",")}},additional_skills.ov.{${skills.join(",")}}`);

    if (error) throw error;

    const employeeIds = data.map(d => d.employee_id);
    
    if (employeeIds.length === 0) return [];

    const { data: employees, error: empError } = await supabase
      .from("employees")
      .select("*")
      .in("id", employeeIds)
      .eq("organization_id", organization.id)
      .eq("status", "active");

    if (empError) throw empError;
    return employees;
  };

  return { searchByTechnology, searchQABySkills };
}
