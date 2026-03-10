import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { toast } from "sonner";

export interface InventoryItem {
  id: string;
  organization_id: string;
  name: string;
  sku: string | null;
  category: string | null;
  description: string | null;
  quantity: number;
  min_quantity: number | null;
  unit_cost: number | null;
  location_id: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  location?: { id: string; name: string } | null;
}

export function useAssetInventory() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: inventory = [], isLoading, error } = useQuery({
    queryKey: ["asset-inventory", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];
      const { data, error } = await supabase
        .from("asset_inventory")
        .select(`
          *,
          location:asset_locations(id, name)
        `)
        .eq("organization_id", organization.id)
        .order("name");
      
      if (error) throw error;
      return data as InventoryItem[];
    },
    enabled: !!organization?.id,
  });

  const lowStockItems = inventory.filter(
    item => item.min_quantity && item.quantity <= item.min_quantity
  );

  const createInventoryItem = useMutation({
    mutationFn: async (itemData: Omit<InventoryItem, "id" | "organization_id" | "created_at" | "updated_at" | "location">) => {
      if (!organization?.id) throw new Error("No organization");
      const { error } = await supabase
        .from("asset_inventory")
        .insert({ ...itemData, organization_id: organization.id });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-inventory"] });
      toast.success("Inventory item created successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to create inventory item: " + error.message);
    },
  });

  const updateInventoryItem = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<InventoryItem> & { id: string }) => {
      const { error } = await supabase
        .from("asset_inventory")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-inventory"] });
      toast.success("Inventory item updated successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to update inventory item: " + error.message);
    },
  });

  const deleteInventoryItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("asset_inventory")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-inventory"] });
      toast.success("Inventory item deleted successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to delete inventory item: " + error.message);
    },
  });

  const adjustQuantity = useMutation({
    mutationFn: async ({ id, adjustment }: { id: string; adjustment: number }) => {
      const item = inventory.find(i => i.id === id);
      if (!item) throw new Error("Item not found");
      
      const newQuantity = item.quantity + adjustment;
      if (newQuantity < 0) throw new Error("Quantity cannot be negative");
      
      const { error } = await supabase
        .from("asset_inventory")
        .update({ quantity: newQuantity })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-inventory"] });
      toast.success("Quantity adjusted successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to adjust quantity: " + error.message);
    },
  });

  return {
    inventory,
    lowStockItems,
    isLoading,
    error,
    createInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    adjustQuantity,
  };
}
