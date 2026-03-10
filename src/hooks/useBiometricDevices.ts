import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { toast } from "sonner";

export type BiometricDeviceStatus = 'connected' | 'disconnected' | 'error';
export type BiometricConnectionMode = 'direct_lan' | 'middleware';

export interface BiometricDevice {
  id: string;
  organization_id: string;
  device_name: string;
  device_brand: string;
  ip_address: string;
  port: number;
  serial_number: string | null;
  connection_mode: BiometricConnectionMode;
  status: BiometricDeviceStatus;
  last_connected_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BiometricSyncSettings {
  id: string;
  organization_id: string;
  auto_sync_enabled: boolean;
  sync_frequency_minutes: number;
  last_sync_at: string | null;
}

export interface BiometricSyncLog {
  id: string;
  organization_id: string;
  device_id: string | null;
  device_name: string | null;
  sync_started_at: string;
  sync_ended_at: string | null;
  status: 'success' | 'partial' | 'failed';
  records_fetched: number;
  records_processed: number;
  records_failed: number;
  error_message: string | null;
  sync_type: string;
  date_range_start: string | null;
  date_range_end: string | null;
}

export function useBiometricDevices() {
  const { organization } = useUserOrganization();
  const organizationId = organization?.id;
  const queryClient = useQueryClient();

  const { data: devices, isLoading, error } = useQuery({
    queryKey: ["biometric-devices", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      const { data, error } = await supabase
        .from("biometric_devices")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as BiometricDevice[];
    },
    enabled: !!organizationId,
  });

  const createDevice = useMutation({
    mutationFn: async (device: Omit<BiometricDevice, 'id' | 'created_at' | 'updated_at' | 'status' | 'last_connected_at'>) => {
      const { data, error } = await supabase
        .from("biometric_devices")
        .insert(device)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["biometric-devices"] });
      toast.success("Device added successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to add device: ${error.message}`);
    },
  });

  const updateDevice = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<BiometricDevice> & { id: string }) => {
      const { data, error } = await supabase
        .from("biometric_devices")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["biometric-devices"] });
      toast.success("Device updated successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update device: ${error.message}`);
    },
  });

  const deleteDevice = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("biometric_devices")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["biometric-devices"] });
      toast.success("Device deleted successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete device: ${error.message}`);
    },
  });

  const testConnection = useMutation({
    mutationFn: async (deviceId: string) => {
      const { data, error } = await supabase.functions.invoke("biometric-sync", {
        body: { action: "test_connection", device_id: deviceId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["biometric-devices"] });
      if (data.success) {
        toast.success("Connection successful");
      } else {
        toast.error(`Connection failed: ${data.error}`);
      }
    },
    onError: (error: Error) => {
      toast.error(`Connection test failed: ${error.message}`);
    },
  });

  const syncDevice = useMutation({
    mutationFn: async ({ deviceId, startDate, endDate }: { deviceId: string; startDate?: string; endDate?: string }) => {
      const { data, error } = await supabase.functions.invoke("biometric-sync", {
        body: { action: "sync_device", device_id: deviceId, start_date: startDate, end_date: endDate },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["biometric-devices"] });
      queryClient.invalidateQueries({ queryKey: ["biometric-sync-logs"] });
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      if (data.success) {
        toast.success(`Synced ${data.processed} records`);
      } else {
        toast.error(`Sync failed: ${data.error}`);
      }
    },
    onError: (error: Error) => {
      toast.error(`Sync failed: ${error.message}`);
    },
  });

  const syncAll = useMutation({
    mutationFn: async ({ startDate, endDate }: { startDate?: string; endDate?: string } = {}) => {
      if (!organizationId) throw new Error("No organization");
      const { data, error } = await supabase.functions.invoke("biometric-sync", {
        body: { action: "sync_all", organization_id: organizationId, start_date: startDate, end_date: endDate },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["biometric-devices"] });
      queryClient.invalidateQueries({ queryKey: ["biometric-sync-logs"] });
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
      toast.success("All devices synced");
    },
    onError: (error: Error) => {
      toast.error(`Sync all failed: ${error.message}`);
    },
  });

  return {
    devices,
    isLoading,
    error,
    createDevice,
    updateDevice,
    deleteDevice,
    testConnection,
    syncDevice,
    syncAll,
  };
}

export function useBiometricSyncSettings() {
  const { organization } = useUserOrganization();
  const organizationId = organization?.id;
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ["biometric-sync-settings", organizationId],
    queryFn: async () => {
      if (!organizationId) return null;
      const { data, error } = await supabase
        .from("biometric_sync_settings")
        .select("*")
        .eq("organization_id", organizationId)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return data as BiometricSyncSettings | null;
    },
    enabled: !!organizationId,
  });

  const updateSettings = useMutation({
    mutationFn: async (updates: Partial<BiometricSyncSettings>) => {
      if (!organizationId) throw new Error("No organization");
      const { data, error } = await supabase
        .from("biometric_sync_settings")
        .upsert({ organization_id: organizationId, ...updates }, { onConflict: 'organization_id' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["biometric-sync-settings"] });
      toast.success("Settings updated");
    },
  });

  return { settings, isLoading, updateSettings };
}

export function useBiometricSyncLogs() {
  const { organization } = useUserOrganization();
  const organizationId = organization?.id;

  const { data: logs, isLoading } = useQuery({
    queryKey: ["biometric-sync-logs", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      const { data, error } = await supabase
        .from("biometric_sync_logs")
        .select("*")
        .eq("organization_id", organizationId)
        .order("sync_started_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as BiometricSyncLog[];
    },
    enabled: !!organizationId,
  });

  return { logs, isLoading };
}
