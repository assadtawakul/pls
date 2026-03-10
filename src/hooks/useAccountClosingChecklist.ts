import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

export interface ChecklistItem {
  id: string;
  organization_id: string;
  name: string;
  is_active: boolean;
  order_index: number;
  created_at: string;
}

export function useAccountClosingChecklist() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["account-closing-checklist", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("account_closing_checklist_items")
        .select("*")
        .eq("organization_id", organization.id)
        .eq("is_active", true)
        .order("order_index", { ascending: true });

      if (error) throw error;
      return data as ChecklistItem[];
    },
    enabled: !!organization?.id,
  });

  const createItem = useMutation({
    mutationFn: async (name: string) => {
      if (!organization?.id) throw new Error("No organization");

      const { data: existing } = await supabase
        .from("account_closing_checklist_items")
        .select("order_index")
        .eq("organization_id", organization.id)
        .order("order_index", { ascending: false })
        .limit(1);

      const nextOrder = existing && existing.length > 0 ? existing[0].order_index + 1 : 0;

      const { data, error } = await supabase
        .from("account_closing_checklist_items")
        .insert({
          organization_id: organization.id,
          name,
          order_index: nextOrder,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-closing-checklist"] });
    },
  });

  const updateItem = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; is_active?: boolean; order_index?: number }) => {
      const { data, error } = await supabase
        .from("account_closing_checklist_items")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-closing-checklist"] });
    },
  });

  const deleteItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("account_closing_checklist_items")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-closing-checklist"] });
    },
  });

  // Seed default items if none exist
  const seedDefaultItems = useMutation({
    mutationFn: async () => {
      if (!organization?.id) throw new Error("No organization");

      const { data: existing } = await supabase
        .from("account_closing_checklist_items")
        .select("id")
        .eq("organization_id", organization.id)
        .limit(1);

      if (existing && existing.length > 0) {
        return; // Already has items
      }

      const defaultItems = [
        { name: "Discord account closed", order_index: 0 },
        { name: "Google Workspace account closed", order_index: 1 },
        { name: "TimeDoctor account closed", order_index: 2 },
      ];

      const { error } = await supabase
        .from("account_closing_checklist_items")
        .insert(
          defaultItems.map((item) => ({
            ...item,
            organization_id: organization.id,
          }))
        );

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account-closing-checklist"] });
    },
  });

  return {
    items: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    createItem,
    updateItem,
    deleteItem,
    seedDefaultItems,
  };
}
