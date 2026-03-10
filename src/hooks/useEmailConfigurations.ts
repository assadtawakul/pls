import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { EMAIL_NOTIFICATION_TYPES } from "@/lib/email-notification-catalog";

export interface EmailConfiguration {
  id: string;
  organization_id: string;
  notification_type: string;
  name: string;
  description: string | null;
  subject_template: string;
  body_template: string | null;
  is_enabled: boolean;
  has_action_buttons: boolean;
  available_placeholders: string[];
  created_at: string;
  updated_at: string;
}

export const DEFAULT_EMAIL_TYPES = EMAIL_NOTIFICATION_TYPES;

export function useEmailConfigurations() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["email-configurations", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("email_configurations")
        .select("*")
        .eq("organization_id", organization.id)
        .order("name");

      if (error) throw error;

      const configMap = new Map(data.map((config) => [config.notification_type, config]));

      return DEFAULT_EMAIL_TYPES.map((defaultType) => {
        const existing = configMap.get(defaultType.notification_type);
        if (existing) {
          return {
            ...existing,
            name: existing.name || defaultType.name,
            description: existing.description ?? defaultType.description,
            subject_template: existing.subject_template || defaultType.defaultSubject,
            has_action_buttons: defaultType.has_action_buttons,
            available_placeholders: defaultType.available_placeholders,
          } as EmailConfiguration;
        }

        return {
          id: `default-${defaultType.notification_type}`,
          organization_id: organization.id,
          notification_type: defaultType.notification_type,
          name: defaultType.name,
          description: defaultType.description,
          subject_template: defaultType.defaultSubject,
          body_template: null,
          is_enabled: true,
          has_action_buttons: defaultType.has_action_buttons,
          available_placeholders: defaultType.available_placeholders,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        } as EmailConfiguration;
      });
    },
    enabled: !!organization?.id,
  });

  const upsertConfiguration = useMutation({
    mutationFn: async (data: {
      notification_type: string;
      name: string;
      description?: string;
      subject_template: string;
      body_template?: string;
      is_enabled: boolean;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      const defaultType = DEFAULT_EMAIL_TYPES.find((type) => type.notification_type === data.notification_type);

      const { data: result, error } = await supabase
        .from("email_configurations")
        .upsert(
          {
            organization_id: organization.id,
            notification_type: data.notification_type,
            name: data.name,
            description: data.description || null,
            subject_template: data.subject_template,
            body_template: data.body_template || null,
            is_enabled: data.is_enabled,
            has_action_buttons: defaultType?.has_action_buttons || false,
            available_placeholders: defaultType?.available_placeholders || [],
          },
          {
            onConflict: "organization_id,notification_type",
          },
        )
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["email-configurations"] });
    },
  });

  const toggleEnabled = useMutation({
    mutationFn: async ({ notificationType, enabled }: { notificationType: string; enabled: boolean }) => {
      if (!organization?.id) throw new Error("No organization");

      const defaultType = DEFAULT_EMAIL_TYPES.find((type) => type.notification_type === notificationType);

      const { error } = await supabase.from("email_configurations").upsert(
        {
          organization_id: organization.id,
          notification_type: notificationType,
          name: defaultType?.name || notificationType,
          description: defaultType?.description || null,
          subject_template: defaultType?.defaultSubject || defaultType?.name || notificationType,
          is_enabled: enabled,
          has_action_buttons: defaultType?.has_action_buttons || false,
          available_placeholders: defaultType?.available_placeholders || [],
        },
        {
          onConflict: "organization_id,notification_type",
        },
      );

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["email-configurations"] });
    },
  });

  return {
    configurations: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    upsertConfiguration,
    toggleEnabled,
  };
}
