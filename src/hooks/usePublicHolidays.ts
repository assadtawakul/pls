import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEffect } from "react";

interface PublicHoliday {
  id: string;
  name: string;
  date: string;
  organization_id: string;
  is_recurring: boolean;
  description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

type PublicHolidayInsert = Omit<PublicHoliday, "id" | "created_at" | "updated_at" | "organization_id">;
export function usePublicHolidays() {
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const queryClient = useQueryClient();
  const { data: holidays, isLoading, error } = useQuery({
    queryKey: ["public_holidays", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from("public_holidays")
        .select("*")
        .eq("organization_id", organizationId)
        .order("date", { ascending: true });

      if (error) throw error;
      return data as PublicHoliday[];
    },
    enabled: !!organizationId,
  });

  useEffect(() => {
    if (!organizationId) return;

    const channel = supabase
      .channel("public-holidays-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "public_holidays",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["public_holidays", organizationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, queryClient]);

  const createHoliday = useMutation({
    mutationFn: async (holiday: PublicHolidayInsert) => {
      if (!organizationId) throw new Error("No organization");
      
      const { data, error } = await supabase
        .from("public_holidays")
        .insert({ ...holiday, organization_id: organizationId })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public_holidays", organizationId] });
    },
  });

  const updateHoliday = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<PublicHoliday> & { id: string }) => {
      const { error } = await supabase
        .from("public_holidays")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public_holidays", organizationId] });
    },
  });

  const deleteHoliday = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("public_holidays").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public_holidays", organizationId] });
    },
  });

  return {
    holidays: holidays || [],
    isLoading,
    error,
    createHoliday,
    updateHoliday,
    deleteHoliday,
  };
}
