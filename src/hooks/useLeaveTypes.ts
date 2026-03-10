import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { toast } from "sonner";

export interface LeaveType {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  default_days: number;
  is_paid: boolean;
  requires_approval: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useLeaveTypes() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: leaveTypes, isLoading, error } = useQuery({
    queryKey: ["leave-types", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("leave_types")
        .select("*")
        .eq("organization_id", organization.id)
        .order("name");

      if (error) throw error;
      return data as LeaveType[];
    },
    enabled: !!organization?.id,
  });

  const createLeaveType = useMutation({
    mutationFn: async (data: Omit<LeaveType, "id" | "organization_id" | "created_at" | "updated_at">) => {
      if (!organization?.id) throw new Error("No organization");

      const { error } = await supabase.from("leave_types").insert({
        organization_id: organization.id,
        ...data,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-types"] });
      toast.success("Leave type created successfully");
    },
    onError: () => {
      toast.error("Failed to create leave type");
    },
  });

  const updateLeaveType = useMutation({
    mutationFn: async ({ id, ...data }: Partial<LeaveType> & { id: string }) => {
      const { error } = await supabase
        .from("leave_types")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-types"] });
      toast.success("Leave type updated successfully");
    },
    onError: () => {
      toast.error("Failed to update leave type");
    },
  });

  const deleteLeaveType = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("leave_types").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leave-types"] });
      toast.success("Leave type deleted successfully");
    },
    onError: () => {
      toast.error("Failed to delete leave type");
    },
  });

  return {
    leaveTypes: leaveTypes || [],
    isLoading,
    error,
    createLeaveType,
    updateLeaveType,
    deleteLeaveType,
  };
}
