import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

export interface DeviceSyncLog {
  id: string;
  organization_id: string;
  api_key_id: string | null;
  device_identifier: string | null;
  request_payload: any;
  response_payload: any;
  entries_received: number;
  entries_processed: number;
  entries_skipped: number;
  ip_address: string | null;
  created_at: string;
}

export function useDeviceSyncLogs(dateFrom?: string, dateTo?: string) {
  const { organization } = useUserOrganization();
  const organizationId = organization?.id;

  const { data: logs, isLoading, refetch } = useQuery({
    queryKey: ["device-sync-logs", organizationId, dateFrom, dateTo],
    queryFn: async () => {
      if (!organizationId) return [];
      let query = supabase
        .from("device_sync_logs" as any)
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false })
        .limit(200);

      if (dateFrom) {
        query = query.gte("created_at", dateFrom);
      }
      if (dateTo) {
        query = query.lte("created_at", dateTo + "T23:59:59.999Z");
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as unknown as DeviceSyncLog[];
    },
    enabled: !!organizationId,
  });

  return { logs, isLoading, refetch };
}
