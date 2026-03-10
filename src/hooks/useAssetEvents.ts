import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type AssetEventType = Database["public"]["Enums"]["asset_event_type"];

export interface AssetEvent {
  id: string;
  asset_id: string;
  event_type: AssetEventType;
  performed_by: string | null;
  previous_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  notes: string | null;
  created_at: string;
  // Joined
  employee?: { id: string; first_name: string; last_name: string } | null;
}

export function useAssetEvents(assetId?: string) {
  const { data: events = [], isLoading, error } = useQuery({
    queryKey: ["asset-events", assetId],
    queryFn: async () => {
      if (!assetId) return [];
      const { data, error } = await supabase
        .from("asset_events")
        .select(`
          *,
          employee:employees(id, first_name, last_name)
        `)
        .eq("asset_id", assetId)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as AssetEvent[];
    },
    enabled: !!assetId,
  });

  const getEventLabel = (eventType: AssetEventType): string => {
    const labels: Record<AssetEventType, string> = {
      check_in: "Checked In",
      check_out: "Checked Out",
      service: "Service Logged",
      field_change: "Field Updated",
      reservation: "Reservation Made",
      created: "Asset Created",
      updated: "Asset Updated",
    };
    return labels[eventType] || eventType;
  };

  const getEventIcon = (eventType: AssetEventType): string => {
    const icons: Record<AssetEventType, string> = {
      check_in: "↩️",
      check_out: "↪️",
      service: "🔧",
      field_change: "✏️",
      reservation: "📅",
      created: "➕",
      updated: "🔄",
    };
    return icons[eventType] || "📝";
  };

  return {
    events,
    isLoading,
    error,
    getEventLabel,
    getEventIcon,
  };
}
