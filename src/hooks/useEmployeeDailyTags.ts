import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { format } from "date-fns";

export type DailyTagType = "half_day" | "late" | "early_day" | "forgot_checkout" | "no_report" | "forgot_wrapup" | "incomplete_hours" | "non_working_day" | "manual_break" | "forgot_checkin";

export interface EmployeeDailyTag {
  id: string;
  organization_id: string;
  employee_id: string;
  tag_date: string;
  tag_type: DailyTagType;
  notes: string | null;
  created_by: string | null;
  created_at: string;
}

export const DAILY_TAG_TYPES: { value: DailyTagType; label: string; color: string }[] = [
  { value: "half_day", label: "Half Day", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  { value: "late", label: "Late", color: "bg-orange-500/10 text-orange-600 border-orange-500/20" },
  
  { value: "early_day", label: "Early Day", color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
  { value: "forgot_checkout", label: "Forgot Checkout", color: "bg-red-500/10 text-red-600 border-red-500/20" },
  { value: "no_report", label: "Forgot to Submit Report", color: "bg-red-500/10 text-red-600 border-red-500/20" },
  { value: "forgot_wrapup", label: "Forgot to Wrap-up (500 fine)", color: "bg-red-600/10 text-red-700 border-red-600/20" },
  { value: "incomplete_hours", label: "Incomplete Working Hours", color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  { value: "non_working_day", label: "Non-Working Day", color: "bg-rose-500/10 text-rose-600 border-rose-500/20" },
  { value: "manual_break", label: "Manual Breaks", color: "bg-violet-500/10 text-violet-600 border-violet-500/20" },
  { value: "forgot_checkin", label: "Forgot to Check-in", color: "bg-orange-500/10 text-orange-600 border-orange-500/20" },
];

export function useEmployeeDailyTags(date?: Date) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();
  const dateStr = date ? format(date, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

  const query = useQuery({
    queryKey: ["employee-daily-tags", organization?.id, dateStr],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("employee_daily_tags")
        .select("*")
        .eq("organization_id", organization.id)
        .eq("tag_date", dateStr);

      if (error) throw error;
      return data as EmployeeDailyTag[];
    },
    enabled: !!organization?.id,
  });

  const addTag = useMutation({
    mutationFn: async (data: {
      employee_id: string;
      tag_type: DailyTagType;
      tag_date?: string;
      notes?: string;
      created_by?: string;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      const { data: result, error } = await supabase
        .from("employee_daily_tags")
        .insert({
          organization_id: organization.id,
          employee_id: data.employee_id,
          tag_type: data.tag_type,
          tag_date: data.tag_date || dateStr,
          notes: data.notes,
          created_by: data.created_by,
        })
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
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
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
    },
  });

  const bulkAddTags = useMutation({
    mutationFn: async (data: {
      employee_ids: string[];
      tag_type: DailyTagType;
      tag_date?: string;
      notes?: string;
      created_by?: string;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      const insertData = data.employee_ids.map((employee_id) => ({
        organization_id: organization.id,
        employee_id,
        tag_type: data.tag_type,
        tag_date: data.tag_date || dateStr,
        notes: data.notes,
        created_by: data.created_by,
      }));

      const { data: result, error } = await supabase
        .from("employee_daily_tags")
        .upsert(insertData, { onConflict: "employee_id,tag_date,tag_type" })
        .select();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
    },
  });

  return {
    tags: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    addTag,
    removeTag,
    bulkAddTags,
  };
}
