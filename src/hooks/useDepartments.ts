import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { toast } from "sonner";

export interface Department {
  id: string;
  organization_id: string;
  name: string;
  code: string;
  description: string | null;
  parent_department_id: string | null;
  head_employee_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useDepartments() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: departments, isLoading, error } = useQuery({
    queryKey: ["departments", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("departments")
        .select("*")
        .eq("organization_id", organization.id)
        .order("name");

      if (error) throw error;
      return data as Department[];
    },
    enabled: !!organization?.id,
  });

  const createDepartment = useMutation({
    mutationFn: async (data: Omit<Department, "id" | "organization_id" | "created_at" | "updated_at">) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase.from("departments").insert({
        organization_id: organization.id,
        name: data.name,
        code: data.code,
        description: data.description || null,
        parent_department_id: data.parent_department_id || null,
        head_employee_id: data.head_employee_id || null,
        is_active: data.is_active,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department created successfully");
    },
    onError: (error) => {
      console.error("Create department error:", error);
      toast.error("Failed to create department");
    },
  });

  const updateDepartment = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Department> & { id: string }) => {
      const updateData: Record<string, unknown> = {};
      if (data.name !== undefined) updateData.name = data.name;
      if (data.code !== undefined) updateData.code = data.code;
      if (data.description !== undefined) updateData.description = data.description || null;
      if (data.parent_department_id !== undefined) updateData.parent_department_id = data.parent_department_id || null;
      if (data.head_employee_id !== undefined) updateData.head_employee_id = data.head_employee_id || null;
      if (data.is_active !== undefined) updateData.is_active = data.is_active;

      const { error } = await supabase
        .from("departments")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department updated successfully");
    },
    onError: (error) => {
      console.error("Update department error:", error);
      toast.error("Failed to update department");
    },
  });

  const deleteDepartment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("departments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      toast.success("Department deleted successfully");
    },
    onError: () => {
      toast.error("Failed to delete department");
    },
  });

  return {
    departments: departments || [],
    isLoading,
    error,
    createDepartment,
    updateDepartment,
    deleteDepartment,
  };
}
