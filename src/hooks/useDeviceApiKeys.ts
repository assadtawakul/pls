import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useCurrentEmployee } from "./useCurrentEmployee";
import { toast } from "sonner";

export interface DeviceApiKey {
  id: string;
  organization_id: string;
  key_prefix: string;
  device_name: string;
  device_identifier: string | null;
  is_active: boolean;
  created_at: string;
  last_used_at: string | null;
  created_by: string | null;
}

export function useDeviceApiKeys() {
  const { organization } = useUserOrganization();
  const { employee } = useCurrentEmployee();
  const organizationId = organization?.id;
  const queryClient = useQueryClient();

  const { data: keys, isLoading } = useQuery({
    queryKey: ["device-api-keys", organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      const { data, error } = await supabase
        .from("device_api_keys" as any)
        .select("id, organization_id, key_prefix, device_name, device_identifier, is_active, created_at, last_used_at, created_by")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as DeviceApiKey[];
    },
    enabled: !!organizationId,
  });

  const generateKey = useMutation({
    mutationFn: async ({ deviceName, deviceIdentifier }: { deviceName: string; deviceIdentifier: string }) => {
      if (!organizationId || !employee?.id) throw new Error("Missing org or employee");
      const { data, error } = await supabase.rpc("generate_device_api_key", {
        _org_id: organizationId,
        _device_name: deviceName,
        _device_identifier: deviceIdentifier || null,
        _created_by: employee.id,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["device-api-keys"] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to generate key: ${error.message}`);
    },
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("device_api_keys" as any)
        .update({ is_active } as any)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["device-api-keys"] });
      toast.success("API key status updated");
    },
    onError: (error: Error) => {
      toast.error(`Failed to update key: ${error.message}`);
    },
  });

  const deleteKey = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("device_api_keys" as any)
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["device-api-keys"] });
      toast.success("API key deleted");
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete key: ${error.message}`);
    },
  });

  return { keys, isLoading, generateKey, toggleActive, deleteKey };
}
