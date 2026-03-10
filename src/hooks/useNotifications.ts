import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Database, Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "./useCurrentEmployee";

type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];

type NotificationActionPayload = {
  approveUrl?: string;
  rejectUrl?: string;
  openRoute?: string;
};

const parseActionPayload = (payload: Json | null): NotificationActionPayload => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {};
  }

  return {
    approveUrl: typeof payload.approveUrl === "string" ? payload.approveUrl : undefined,
    rejectUrl: typeof payload.rejectUrl === "string" ? payload.rejectUrl : undefined,
    openRoute: typeof payload.openRoute === "string" ? payload.openRoute : undefined,
  };
};

export function useNotifications() {
  const { employee } = useCurrentEmployee();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["notifications", employee?.id],
    queryFn: async () => {
      if (!employee?.id) return [] as NotificationRow[];

      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("recipient_employee_id", employee.id)
        .is("archived_at", null)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      return data ?? [];
    },
    enabled: !!employee?.id,
    refetchInterval: 30000,
  });

  const markAsRead = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", notificationId)
        .is("read_at", null);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", employee?.id] });
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      if (!employee?.id) return;

      const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("recipient_employee_id", employee.id)
        .is("archived_at", null)
        .is("read_at", null);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", employee?.id] });
    },
  });

  const archiveNotification = useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from("notifications")
        .update({
          archived_at: new Date().toISOString(),
          read_at: new Date().toISOString(),
        })
        .eq("id", notificationId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", employee?.id] });
    },
  });

  const notifications = useMemo(
    () =>
      (query.data ?? []).map((notification) => ({
        ...notification,
        parsedActionPayload: parseActionPayload(notification.action_payload),
      })),
    [query.data],
  );

  const unreadCount = notifications.filter((notification) => !notification.read_at).length;
  const actionableUnreadCount = notifications.filter(
    (notification) => !notification.read_at && notification.is_actionable,
  ).length;

  return {
    notifications,
    unreadCount,
    actionableUnreadCount,
    isLoading: query.isLoading,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    refetch: query.refetch,
  };
}
