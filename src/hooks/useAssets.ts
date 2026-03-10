import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { toast } from "sonner";

export interface Asset {
  id: string;
  organization_id: string;
  asset_number: string;
  name: string;
  description: string | null;
  product_model: string | null;
  serial_number: string | null;
  group_name: string | null;
  subgroup: string | null;
  status: string;
  condition: string | null;
  location_id: string | null;
  assigned_to: string | null;
  purchase_date: string | null;
  purchase_price: number | null;
  warranty_expiry: string | null;
  asset_type: string | null;
  brand: string | null;
  ram: string | null;
  storage: string | null;
  hard_disk: string | null;
  device_generation: string | null;
  imei_1: string | null;
  imei_2: string | null;
  assigned_mobile_number: string | null;
  wifi_mac_address: string | null;
  install_os: string | null;
  known_issues: string | null;
  last_service_date: string | null;
  upcoming_service_date: string | null;
  checkin_due_date: string | null;
  checkout_date: string | null;
  created_at: string;
  updated_at: string;
  location?: { id: string; name: string } | null;
  employee?: { id: string; first_name: string; last_name: string; employee_code: string } | null;
}

export interface AssetStats {
  total: number;
  checkedOut: number;
  available: number;
  maintenance: number;
  reservationsToday: number;
  totalValue: number;
}

export function useAssets() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: assets = [], isLoading, error } = useQuery({
    queryKey: ["assets", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];
      const { data, error } = await supabase
        .from("assets")
        .select(`
          *,
          location:asset_locations(id, name),
          employee:employees(id, first_name, last_name, employee_code)
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as Asset[];
    },
    enabled: !!organization?.id,
  });

  const stats: AssetStats = {
    total: assets.length,
    checkedOut: assets.filter(a => a.status === "checked_out").length,
    available: assets.filter(a => a.status === "available").length,
    maintenance: assets.filter(a => a.status === "maintenance").length,
    reservationsToday: 0,
    totalValue: assets.reduce((sum, a) => sum + (a.purchase_price || 0), 0),
  };

  const createAsset = useMutation({
    mutationFn: async (assetData: Partial<Asset>) => {
      if (!organization?.id) throw new Error("No organization");
      
      const { count } = await supabase
        .from("assets")
        .select("*", { count: "exact", head: true })
        .eq("organization_id", organization.id);
      
      const assetNumber = `AST-${String((count || 0) + 1).padStart(5, "0")}`;
      
      const { error } = await supabase
        .from("assets")
        .insert({ 
          organization_id: organization.id,
          asset_number: assetNumber,
          name: assetData.name || "Untitled Asset",
          description: assetData.description,
          product_model: assetData.product_model,
          serial_number: assetData.serial_number,
          group_name: assetData.group_name,
          subgroup: assetData.subgroup,
          status: (assetData.status || "available") as "available",
          condition: assetData.condition as "good" | undefined,
          location_id: assetData.location_id,
          purchase_date: assetData.purchase_date,
          purchase_price: assetData.purchase_price,
           asset_type: assetData.asset_type,
           brand: assetData.brand,
           ram: assetData.ram,
           storage: assetData.storage,
           install_os: assetData.install_os,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Asset created successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to create asset: " + error.message);
    },
  });

  const updateAsset = useMutation({
    mutationFn: async (updates: Partial<Asset> & { id: string }) => {
      const { id, organization_id, created_at, updated_at, location, employee, ...fields } = updates;
      
      // Cast status and condition for type safety
      const updatePayload: Record<string, unknown> = { ...fields };
      if (fields.status) updatePayload.status = fields.status as "available";
      if (fields.condition) updatePayload.condition = fields.condition as "good";

      const { error } = await supabase
        .from("assets")
        .update(updatePayload)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Asset updated successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to update asset: " + error.message);
    },
  });

  const deleteAsset = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("assets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Asset deleted successfully");
    },
  });

  const checkoutAsset = useMutation({
    mutationFn: async ({ assetId, employeeId, dueDate }: { assetId: string; employeeId: string; dueDate?: string }) => {
      const { error } = await supabase
        .from("assets")
        .update({
          status: "checked_out" as const,
          assigned_to: employeeId,
          checkout_date: new Date().toISOString(),
          checkin_due_date: dueDate || null,
        })
        .eq("id", assetId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Asset checked out successfully");
    },
  });

  const checkinAsset = useMutation({
    mutationFn: async ({ assetId, condition }: { assetId: string; condition?: string }) => {
      const { error } = await supabase
        .from("assets")
        .update({
          status: "available" as const,
          assigned_to: null,
          checkout_date: null,
          checkin_due_date: null,
          condition: condition as "good" | undefined,
        })
        .eq("id", assetId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assets"] });
      toast.success("Asset checked in successfully");
    },
  });

  return {
    assets,
    stats,
    isLoading,
    error,
    createAsset,
    updateAsset,
    deleteAsset,
    checkoutAsset,
    checkinAsset,
  };
}
