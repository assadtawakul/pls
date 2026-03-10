import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type AssetServiceType = Database["public"]["Enums"]["asset_service_type"];

export interface AssetService {
  id: string;
  asset_id: string;
  service_type: AssetServiceType;
  description: string | null;
  cost: number | null;
  performed_by: string | null;
  performed_by_employee_id: string | null;
  service_date: string;
  next_service_date: string | null;
  notes: string | null;
  created_at: string;
  // Joined
  employee?: { id: string; first_name: string; last_name: string } | null;
}

export function useAssetServices(assetId?: string) {
  const queryClient = useQueryClient();

  const { data: services = [], isLoading, error } = useQuery({
    queryKey: ["asset-services", assetId],
    queryFn: async () => {
      if (!assetId) return [];
      const { data, error } = await supabase
        .from("asset_services")
        .select(`
          *,
          employee:employees(id, first_name, last_name)
        `)
        .eq("asset_id", assetId)
        .order("service_date", { ascending: false });
      
      if (error) throw error;
      return data as AssetService[];
    },
    enabled: !!assetId,
  });

  const createService = useMutation({
    mutationFn: async (serviceData: Omit<AssetService, "id" | "created_at" | "employee">) => {
      const { error } = await supabase
        .from("asset_services")
        .insert(serviceData);
      if (error) throw error;
      
      // Log event
      await supabase.from("asset_events").insert({
        asset_id: serviceData.asset_id,
        event_type: "service",
        new_value: serviceData,
      });
      
      // Update asset's last service date
      await supabase
        .from("assets")
        .update({ 
          last_service_date: serviceData.service_date,
          upcoming_service_date: serviceData.next_service_date,
        })
        .eq("id", serviceData.asset_id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-services"] });
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      queryClient.invalidateQueries({ queryKey: ["asset-events"] });
      toast.success("Service logged successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to log service: " + error.message);
    },
  });

  const getServiceTypeLabel = (type: AssetServiceType): string => {
    const labels: Record<AssetServiceType, string> = {
      repair: "Repair",
      maintenance: "Maintenance",
      upgrade: "Upgrade",
      inspection: "Inspection",
    };
    return labels[type] || type;
  };

  return {
    services,
    isLoading,
    error,
    createService,
    getServiceTypeLabel,
  };
}
