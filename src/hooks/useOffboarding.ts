import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { toast } from "sonner";

export type OffboardingStage = "manager" | "it_admin" | "accounts" | "hr" | "completed";

export interface OffboardingRequest {
  id: string;
  organization_id: string;
  employee_id: string;
  initiated_by: string | null;
  reason: string | null;
  last_working_day: string | null;
  status: string;
  exit_interview_completed: boolean;
  assets_returned: boolean;
  access_revoked: boolean;
  final_settlement_cleared: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  current_stage?: OffboardingStage;
  manager_completed_at?: string | null;
  manager_completed_by?: string | null;
  manager_notes?: string | null;
  it_admin_completed_at?: string | null;
  it_admin_completed_by?: string | null;
  it_admin_notes?: string | null;
  accounts_completed_at?: string | null;
  accounts_completed_by?: string | null;
  accounts_notes?: string | null;
  hr_completed_at?: string | null;
  hr_completed_by?: string | null;
  hr_notes?: string | null;
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    department: string;
  };
}

export function useOffboarding() {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const { data: offboardingRequests, isLoading, error } = useQuery({
    queryKey: ["offboarding", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("offboarding_requests")
        .select(`
          *,
          employee:employees!offboarding_requests_employee_id_fkey (
            id,
            first_name,
            last_name,
            email,
            department
          )
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as unknown as OffboardingRequest[];
    },
    enabled: !!organization?.id,
  });

  const createOffboardingRequest = useMutation({
    mutationFn: async (data: {
      employee_id: string;
      initiated_by?: string;
      reason?: string;
      last_working_day?: string;
      force?: boolean;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      // Validate employee exists and is active
      const { data: emp, error: empError } = await supabase
        .from("employees")
        .select("id, status, first_name, last_name")
        .eq("id", data.employee_id)
        .single();

      if (empError || !emp) {
        throw new Error("Employee not found");
      }

      if (emp.status !== "active") {
        throw new Error("Employee is not active");
      }

      // Check for active project assignments
      const { data: assignments } = await supabase
        .from("project_assignments")
        .select("id, project:projects(name)")
        .eq("employee_id", data.employee_id);

      if (assignments && assignments.length > 0 && !data.force) {
        const projectNames = assignments
          .map((a: any) => a.project?.name)
          .filter(Boolean)
          .join(", ");
        throw new Error(
          `Employee is assigned to ${assignments.length} project(s): ${projectNames}. Use force option to proceed.`
        );
      }

      const { force, ...insertData } = data;

      const { error } = await supabase.from("offboarding_requests").insert({
        organization_id: organization.id,
        current_stage: "manager",
        ...insertData,
      });

      if (error) throw error;

      return { employeeName: `${emp.first_name} ${emp.last_name}` };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["offboarding"] });
      toast.success(`Offboarding request created for ${result?.employeeName || "employee"}`);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create offboarding request");
    },
  });

  const updateOffboardingRequest = useMutation({
    mutationFn: async ({ id, ...data }: Partial<OffboardingRequest> & { id: string }) => {
      const { error } = await supabase
        .from("offboarding_requests")
        .update(data)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offboarding"] });
      toast.success("Offboarding request updated successfully");
    },
    onError: () => {
      toast.error("Failed to update offboarding request");
    },
  });

  const completeStage = useMutation({
    mutationFn: async ({ 
      requestId, 
      stage, 
      completedBy, 
      notes 
    }: { 
      requestId: string; 
      stage: OffboardingStage; 
      completedBy: string; 
      notes?: string;
    }) => {
      const nextStageMap: Record<OffboardingStage, OffboardingStage> = {
        manager: "it_admin",
        it_admin: "accounts",
        accounts: "hr",
        hr: "completed",
        completed: "completed",
      };

      const updateData: Record<string, unknown> = {
        current_stage: nextStageMap[stage],
        [`${stage}_completed_at`]: new Date().toISOString(),
        [`${stage}_completed_by`]: completedBy,
        updated_at: new Date().toISOString(),
      };

      if (notes) {
        updateData[`${stage}_notes`] = notes;
      }

      // If completing HR stage, mark the overall status as completed
      if (stage === "hr") {
        updateData.status = "completed";
      } else if (stage === "manager") {
        updateData.status = "in_progress";
      }

      const { error } = await supabase
        .from("offboarding_requests")
        .update(updateData)
        .eq("id", requestId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["offboarding"] });
      toast.success("Stage completed successfully");
    },
    onError: () => {
      toast.error("Failed to complete stage");
    },
  });

  // Auto-transition: move on_notice_period employees to former on last day + all stages done
  const checkAndTransitionEmployees = useMutation({
    mutationFn: async () => {
      if (!organization?.id || !offboardingRequests) return;
      const today = new Date().toISOString().split("T")[0];
      
      for (const req of offboardingRequests) {
        if (
          req.status !== "completed" ||
          !req.last_working_day ||
          req.last_working_day > today
        ) continue;
        
        // Check if employee is still on_notice_period
        const { data: emp } = await supabase
          .from("employees")
          .select("id, status, termination_type")
          .eq("id", req.employee_id)
          .maybeSingle();
        
        if (emp && (emp.status as string) === "on_notice_period") {
          const finalStatus = (emp.termination_type === "resigned" ? "resigned" : "terminated") as "resigned" | "terminated";
          await supabase
            .from("employees")
            .update({ status: finalStatus })
            .eq("id", emp.id);
        }
      }
      
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });

  const stats = {
    total: offboardingRequests?.length || 0,
    pending: offboardingRequests?.filter(r => r.status === "pending").length || 0,
    inProgress: offboardingRequests?.filter(r => r.status === "in_progress").length || 0,
    completed: offboardingRequests?.filter(r => r.status === "completed").length || 0,
  };

  return {
    offboardingRequests: offboardingRequests || [],
    isLoading,
    error,
    stats,
    createOffboardingRequest,
    updateOffboardingRequest,
    completeStage,
    checkAndTransitionEmployees,
  };
}
