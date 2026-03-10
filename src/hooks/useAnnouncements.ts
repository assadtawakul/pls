import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEffect } from "react";

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: "info" | "warning" | "critical";
  organization_id: string;
  created_by: string | null;
  publish_date: string;
  expiry_date: string | null;
  is_active: boolean;
  department: string | null;
  created_at: string;
  updated_at: string;
}

type AnnouncementInsert = Omit<Announcement, "id" | "created_at" | "updated_at" | "organization_id">;
export function useAnnouncements(department?: string) {
  const { membership } = useUserOrganization();
  const organizationId = membership?.organization_id;
  const queryClient = useQueryClient();
  const { data: announcements, isLoading, error } = useQuery({
    queryKey: ["announcements", organizationId, department],
    queryFn: async () => {
      if (!organizationId) return [];
      
      let query = supabase
        .from("announcements")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });

      if (department) {
        query = query.eq("department", department);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Announcement[];
    },
    enabled: !!organizationId,
  });

  useEffect(() => {
    if (!organizationId) return;

    const channel = supabase
      .channel("announcements-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "announcements",
          filter: `organization_id=eq.${organizationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["announcements", organizationId] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId, queryClient]);

  const createAnnouncement = useMutation({
    mutationFn: async (announcement: AnnouncementInsert) => {
      if (!organizationId) throw new Error("No organization");
      
      const { data, error } = await supabase
        .from("announcements")
        .insert({ ...announcement, organization_id: organizationId })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", organizationId] });
    },
  });

  const updateAnnouncement = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Announcement> & { id: string }) => {
      const { error } = await supabase
        .from("announcements")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", organizationId] });
    },
  });

  const deleteAnnouncement = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("announcements").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["announcements", organizationId] });
    },
  });

  return {
    announcements: announcements || [],
    isLoading,
    error,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
  };
}
