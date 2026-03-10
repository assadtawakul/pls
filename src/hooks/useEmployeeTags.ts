import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { DAILY_TAG_TYPES, type DailyTagType } from "./useEmployeeDailyTags";

interface EmployeeTag {
  id: string;
  employee_id: string;
  tag_name: string;
  tag_type: string;
  tag_date: string;
  assigned_at: string;
  assigned_by: string | null;
}

export function useEmployeeTags(employeeId?: string) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["employee-tags", organization?.id, employeeId],
    queryFn: async () => {
      if (!organization?.id) return [];

      let q = supabase
        .from("employee_daily_tags")
        .select("*")
        .eq("organization_id", organization.id);

      if (employeeId) {
        q = q.eq("employee_id", employeeId);
      }

      const { data, error } = await q;
      if (error) throw error;

      // Map DB rows to the EmployeeTag interface for backward compatibility
      return (data || []).map((row: any) => ({
        id: row.id,
        employee_id: row.employee_id,
        tag_name: row.tag_type,
        tag_type: row.tag_type,
        tag_date: row.tag_date,
        assigned_at: row.tag_date,
        assigned_by: row.created_by,
      })) as EmployeeTag[];
    },
    enabled: !!organization?.id,
  });

  const assignTag = useMutation({
    mutationFn: async (data: { employee_id: string; tag_name: string; tag_type?: string }) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase
        .from("employee_daily_tags")
        .insert({
          organization_id: organization.id,
          employee_id: data.employee_id,
          tag_type: (data.tag_type || data.tag_name) as DailyTagType,
          tag_date: new Date().toISOString().split("T")[0],
          notes: null,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-tags"] });
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
    },
  });

  const removeTag = useMutation({
    mutationFn: async (tagId: string) => {
      const { error } = await supabase
        .from("employee_daily_tags")
        .delete()
        .eq("id", tagId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-tags"] });
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
    },
  });

  const updateTag = useMutation({
    mutationFn: async ({ tagId, tagType }: { tagId: string; tagType: string }) => {
      const { error } = await supabase
        .from("employee_daily_tags")
        .update({ tag_type: tagType as DailyTagType })
        .eq("id", tagId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-tags"] });
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
    },
  });

  return {
    tags: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    assignTag,
    removeTag,
    updateTag,
  };
}

// Re-export tag types from the daily tags hook for backward compatibility
export const TAG_TYPES = DAILY_TAG_TYPES;
export const ADHERENCE_TAG_TYPES = DAILY_TAG_TYPES;
