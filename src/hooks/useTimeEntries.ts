import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import type { Database } from "@/integrations/supabase/types";

type TimeEntry = Database["public"]["Tables"]["time_entries"]["Row"];
type TimeEntryInsert = Database["public"]["Tables"]["time_entries"]["Insert"];

export function useTimeEntries(employeeId?: string, startDate?: string, endDate?: string) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["time-entries", organization?.id, employeeId, startDate, endDate],
    queryFn: async () => {
      if (!organization?.id) return [];

      let q = supabase
        .from("time_entries")
        .select(`
          *,
          project:projects(id, name, client:clients(id, name)),
          employee:employees(id, first_name, last_name, email)
        `)
        .eq("organization_id", organization.id)
        .order("date", { ascending: false });

      if (employeeId) {
        q = q.eq("employee_id", employeeId);
      }

      if (startDate) {
        q = q.gte("date", startDate);
      }

      if (endDate) {
        q = q.lte("date", endDate);
      }

      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
    enabled: !!organization?.id,
  });

  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel("time-entries-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "time_entries",
          filter: `organization_id=eq.${organization.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["time-entries", organization.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const createTimeEntry = useMutation({
    mutationFn: async (entry: Omit<TimeEntryInsert, "organization_id">) => {
      if (!organization?.id) throw new Error("No organization");
      const { data, error } = await supabase
        .from("time_entries")
        .insert({ ...entry, organization_id: organization.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
    },
  });

  const updateTimeEntry = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<TimeEntry> & { id: string }) => {
      const { data, error } = await supabase
        .from("time_entries")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
    },
  });

  const approveTimeEntry = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("time_entries")
        .update({ status: "approved", approved_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
    },
  });

  const rejectTimeEntry = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("time_entries")
        .update({ status: "rejected" })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
    },
  });

  const deleteTimeEntry = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("time_entries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
    },
  });

  return {
    timeEntries: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createTimeEntry,
    updateTimeEntry,
    approveTimeEntry,
    rejectTimeEntry,
    deleteTimeEntry,
  };
}

export function useTimeEntrySummary(employeeId?: string, month?: string) {
  const { organization } = useUserOrganization();

  const query = useQuery({
    queryKey: ["time-entry-summary", organization?.id, employeeId, month],
    queryFn: async () => {
      if (!organization?.id) return null;

      const currentDate = month ? new Date(month + "-01") : new Date();
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

      let q = supabase
        .from("time_entries")
        .select("hours_logged, status, date")
        .eq("organization_id", organization.id)
        .gte("date", startOfMonth.toISOString().split("T")[0])
        .lte("date", endOfMonth.toISOString().split("T")[0]);

      if (employeeId) {
        q = q.eq("employee_id", employeeId);
      }

      const { data, error } = await q;
      if (error) throw error;

      const totalHours = data?.reduce((sum, e) => sum + Number(e.hours_logged), 0) || 0;
      const approvedHours = data?.filter((e) => e.status === "approved").reduce((sum, e) => sum + Number(e.hours_logged), 0) || 0;
      const pendingHours = data?.filter((e) => e.status === "pending").reduce((sum, e) => sum + Number(e.hours_logged), 0) || 0;
      const daysLogged = new Set(data?.map((e) => e.date)).size;

      return {
        totalHours,
        approvedHours,
        pendingHours,
        daysLogged,
        entries: data?.length || 0,
      };
    },
    enabled: !!organization?.id,
  });

  return {
    summary: query.data,
    isLoading: query.isLoading,
    error: query.error,
  };
}
