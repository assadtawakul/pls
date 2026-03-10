import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { toast } from "sonner";

export interface AssetLocation {
  id: string;
  organization_id: string;
  name: string;
  address: string | null;
  city: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useAssetLocations() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: locations = [], isLoading, error } = useQuery({
    queryKey: ["asset-locations", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];
      const { data, error } = await supabase
        .from("asset_locations")
        .select("*")
        .eq("organization_id", organization.id)
        .order("name");
      
      if (error) throw error;
      return data as AssetLocation[];
    },
    enabled: !!organization?.id,
  });

  const createLocation = useMutation({
    mutationFn: async (locationData: Omit<AssetLocation, "id" | "organization_id" | "created_at" | "updated_at">) => {
      if (!organization?.id) throw new Error("No organization");
      const { error } = await supabase
        .from("asset_locations")
        .insert({ ...locationData, organization_id: organization.id });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-locations"] });
      toast.success("Location created successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to create location: " + error.message);
    },
  });

  const updateLocation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AssetLocation> & { id: string }) => {
      const { error } = await supabase
        .from("asset_locations")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-locations"] });
      toast.success("Location updated successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to update location: " + error.message);
    },
  });

  const deleteLocation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("asset_locations")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-locations"] });
      toast.success("Location deleted successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to delete location: " + error.message);
    },
  });

  return {
    locations,
    isLoading,
    error,
    createLocation,
    updateLocation,
    deleteLocation,
  };
}
