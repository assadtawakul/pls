import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface AssetReservation {
  id: string;
  asset_id: string;
  reserved_by: string;
  start_date: string;
  end_date: string;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  employee?: { id: string; first_name: string; last_name: string } | null;
  asset?: { id: string; name: string; asset_number: string } | null;
}

export function useAssetReservations(assetId?: string) {
  const queryClient = useQueryClient();

  const { data: reservations = [], isLoading, error } = useQuery({
    queryKey: ["asset-reservations", assetId],
    queryFn: async () => {
      if (!assetId) return [];
      const { data, error } = await supabase
        .from("asset_reservations")
        .select(`
          *,
          employee:employees(id, first_name, last_name),
          asset:assets(id, name, asset_number)
        `)
        .eq("asset_id", assetId)
        .order("start_date", { ascending: false });
      
      if (error) throw error;
      return data as AssetReservation[];
    },
    enabled: !!assetId,
  });

  const createReservation = useMutation({
    mutationFn: async (reservationData: Omit<AssetReservation, "id" | "created_at" | "updated_at" | "employee" | "asset">) => {
      const { data, error } = await supabase
        .from("asset_reservations")
        .insert(reservationData)
        .select()
        .single();
      if (error) throw error;
      
      // Log event
      await supabase.from("asset_events").insert({
        asset_id: reservationData.asset_id,
        event_type: "reservation",
        new_value: reservationData,
      });
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-reservations"] });
      queryClient.invalidateQueries({ queryKey: ["asset-events"] });
      toast.success("Reservation created successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to create reservation: " + error.message);
    },
  });

  const updateReservation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AssetReservation> & { id: string }) => {
      const { data, error } = await supabase
        .from("asset_reservations")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-reservations"] });
      toast.success("Reservation updated successfully");
    },
    onError: (error: Error) => {
      toast.error("Failed to update reservation: " + error.message);
    },
  });

  const cancelReservation = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("asset_reservations")
        .update({ status: "cancelled" })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["asset-reservations"] });
      toast.success("Reservation cancelled");
    },
    onError: (error: Error) => {
      toast.error("Failed to cancel reservation: " + error.message);
    },
  });

  return {
    reservations,
    isLoading,
    error,
    createReservation,
    updateReservation,
    cancelReservation,
  };
}
