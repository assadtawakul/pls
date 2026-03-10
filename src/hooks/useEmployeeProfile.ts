import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import type { Database } from "@/integrations/supabase/types";

type Employee = Database["public"]["Tables"]["employees"]["Row"];
type PersonalInfo = Database["public"]["Tables"]["employee_personal_info"]["Row"];
type ProfessionalInfo = Database["public"]["Tables"]["employee_professional_info"]["Row"];
type Education = Database["public"]["Tables"]["employee_education"]["Row"];
type Perks = Database["public"]["Tables"]["employee_perks"]["Row"];
type CareerHistory = Database["public"]["Tables"]["employee_career_history"]["Row"];

export interface EmployeeProfileData {
  employee: Employee | null;
  personalInfo: PersonalInfo | null;
  professionalInfo: ProfessionalInfo | null;
  education: Education[];
  perks: Perks | null;
  careerHistory: CareerHistory[];
}

export function useEmployeeProfile(employeeId?: string) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["employee-profile", employeeId],
    queryFn: async (): Promise<EmployeeProfileData> => {
      if (!employeeId) {
        return {
          employee: null,
          personalInfo: null,
          professionalInfo: null,
          education: [],
          perks: null,
          careerHistory: [],
        };
      }

      // Fetch all profile data in parallel
      const [
        employeeResult,
        personalResult,
        professionalResult,
        educationResult,
        perksResult,
        careerResult,
      ] = await Promise.all([
        supabase.from("employees").select("*").eq("id", employeeId).maybeSingle(),
        supabase.from("employee_personal_info").select("*").eq("employee_id", employeeId).maybeSingle(),
        supabase.from("employee_professional_info").select("*").eq("employee_id", employeeId).maybeSingle(),
        supabase.from("employee_education").select("*").eq("employee_id", employeeId).order("completion_year", { ascending: false }),
        supabase.from("employee_perks").select("*").eq("employee_id", employeeId).maybeSingle(),
        supabase.from("employee_career_history").select("*").eq("employee_id", employeeId).order("start_date", { ascending: false }),
      ]);

      return {
        employee: employeeResult.data,
        personalInfo: personalResult.data,
        professionalInfo: professionalResult.data,
        education: educationResult.data || [],
        perks: perksResult.data,
        careerHistory: careerResult.data || [],
      };
    },
    enabled: !!employeeId,
  });

  // Update personal info
  const updatePersonalInfo = useMutation({
    mutationFn: async (data: Partial<PersonalInfo>) => {
      if (!employeeId) throw new Error("No employee ID");
      
      const { data: existing } = await supabase
        .from("employee_personal_info")
        .select("id")
        .eq("employee_id", employeeId)
        .maybeSingle();

      if (existing) {
        const { data: result, error } = await supabase
          .from("employee_personal_info")
          .update(data)
          .eq("employee_id", employeeId)
          .select()
          .single();
        if (error) throw error;
        return result;
      } else {
        const { data: result, error } = await supabase
          .from("employee_personal_info")
          .insert({ ...data, employee_id: employeeId })
          .select()
          .single();
        if (error) throw error;
        return result;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-profile", employeeId] });
    },
  });

  // Update professional info
  const updateProfessionalInfo = useMutation({
    mutationFn: async (data: Partial<ProfessionalInfo>) => {
      if (!employeeId) throw new Error("No employee ID");
      
      const { data: existing } = await supabase
        .from("employee_professional_info")
        .select("id")
        .eq("employee_id", employeeId)
        .maybeSingle();

      if (existing) {
        const { data: result, error } = await supabase
          .from("employee_professional_info")
          .update(data)
          .eq("employee_id", employeeId)
          .select()
          .single();
        if (error) throw error;
        return result;
      } else {
        const { data: result, error } = await supabase
          .from("employee_professional_info")
          .insert({ ...data, employee_id: employeeId })
          .select()
          .single();
        if (error) throw error;
        return result;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-profile", employeeId] });
    },
  });

  // Update perks
  const updatePerks = useMutation({
    mutationFn: async (data: Partial<Perks>) => {
      if (!employeeId) throw new Error("No employee ID");
      
      const { data: existing } = await supabase
        .from("employee_perks")
        .select("id")
        .eq("employee_id", employeeId)
        .maybeSingle();

      if (existing) {
        const { data: result, error } = await supabase
          .from("employee_perks")
          .update(data)
          .eq("employee_id", employeeId)
          .select()
          .single();
        if (error) throw error;
        return result;
      } else {
        const { data: result, error } = await supabase
          .from("employee_perks")
          .insert({ ...data, employee_id: employeeId })
          .select()
          .single();
        if (error) throw error;
        return result;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-profile", employeeId] });
    },
  });

  // Add education
  const addEducation = useMutation({
    mutationFn: async (data: Omit<Education, "id" | "employee_id" | "created_at" | "updated_at">) => {
      if (!employeeId) throw new Error("No employee ID");
      const { data: result, error } = await supabase
        .from("employee_education")
        .insert({ ...data, employee_id: employeeId })
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-profile", employeeId] });
    },
  });

  // Update education
  const updateEducation = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Education> & { id: string }) => {
      const { data: result, error } = await supabase
        .from("employee_education")
        .update(data)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-profile", employeeId] });
    },
  });

  // Delete education
  const deleteEducation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("employee_education").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-profile", employeeId] });
    },
  });

  // Add career history
  const addCareerHistory = useMutation({
    mutationFn: async (data: Omit<CareerHistory, "id" | "employee_id" | "created_at" | "updated_at">) => {
      if (!employeeId) throw new Error("No employee ID");
      const { data: result, error } = await supabase
        .from("employee_career_history")
        .insert({ ...data, employee_id: employeeId })
        .select()
        .single();
      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-profile", employeeId] });
    },
  });

  return {
    ...query.data,
    isLoading: query.isLoading,
    error: query.error,
    updatePersonalInfo,
    updateProfessionalInfo,
    updatePerks,
    addEducation,
    updateEducation,
    deleteEducation,
    addCareerHistory,
  };
}

// Hook to get current employee based on logged-in user
export function useCurrentEmployee() {
  const { organization } = useUserOrganization();

  return useQuery({
    queryKey: ["current-employee", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return null;
      
      // For now, just return null as employees don't have user_id linked yet
      return null;
    },
    enabled: false, // Disabled - employees don't have user_id linked yet
  });
}
