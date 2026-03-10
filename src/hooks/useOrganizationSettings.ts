import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { toast } from "sonner";

export interface OrganizationSettings {
  id: string;
  name: string;
  address?: string | null;
  industry?: string | null;
  company_size?: string | null;
  country?: string | null;
  timezone?: string | null;
  logo_url?: string | null;
  primary_color?: string | null;
  working_hours_start?: string | null;
  working_hours_end?: string | null;
  week_start_day?: string | null;
  break_duration?: number | null;
  overtime_enabled?: boolean | null;
  flexible_hours?: boolean | null;
}

export function useOrganizationSettings() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["organization-settings", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return null;
      
      const { data, error } = await supabase
        .from("organizations")
        .select("*")
        .eq("id", organization.id)
        .single();
      
      if (error) throw error;
      return data as OrganizationSettings;
    },
    enabled: !!organization?.id,
  });

  const updateSettings = useMutation({
    mutationFn: async (updates: Partial<OrganizationSettings>) => {
      if (!organization?.id) throw new Error("No organization");
      
      const { data, error } = await supabase
        .from("organizations")
        .update(updates)
        .eq("id", organization.id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization-settings"] });
      queryClient.invalidateQueries({ queryKey: ["user-organization"] });
      toast.success("Settings saved successfully");
    },
    onError: (error) => {
      toast.error("Failed to save settings: " + error.message);
    },
  });

  const uploadLogo = async (file: File) => {
    if (!organization?.id) throw new Error("No organization");
    
    // Delete old logo if exists
    if (query.data?.logo_url) {
      const oldPath = query.data.logo_url.split("/").slice(-2).join("/");
      await supabase.storage.from("organization-assets").remove([oldPath]);
    }
    
    // Upload new logo
    const fileExt = file.name.split(".").pop();
    const fileName = `${organization.id}/logo-${Date.now()}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from("organization-assets")
      .upload(fileName, file, { upsert: true });
    
    if (uploadError) throw uploadError;
    
    // Get public URL
    const { data: urlData } = supabase.storage
      .from("organization-assets")
      .getPublicUrl(fileName);
    
    // Update organization with new logo URL
    await updateSettings.mutateAsync({ logo_url: urlData.publicUrl });
    
    return urlData.publicUrl;
  };

  return {
    settings: query.data,
    isLoading: query.isLoading,
    error: query.error,
    updateSettings,
    uploadLogo,
  };
}
