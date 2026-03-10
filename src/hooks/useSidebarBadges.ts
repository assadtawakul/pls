import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useCurrentEmployee } from "./useCurrentEmployee";

type SidebarBadgeState = {
  count: number;
  attention: boolean;
};

const EMPTY_BADGE: SidebarBadgeState = { count: 0, attention: false };

const EMPTY_OFFBOARDING = { manager: 0, it_admin: 0, accounts: 0, hr: 0 };
const EMPTY_HELPDESK = {
  total: 0,
  byDepartment: {
    ops: 0,
    hr: 0,
    admin: 0,
    accounts: 0,
    finance: 0,
    front_desk: 0,
  },
  mine: 0,
};

export function useSidebarBadges() {
  const { organization } = useUserOrganization();
  const { employee } = useCurrentEmployee();

  const { data: offboardingCounts = EMPTY_OFFBOARDING } = useQuery({
    queryKey: ["sidebar-offboarding-counts", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return EMPTY_OFFBOARDING;

      const { data, error } = await supabase
        .from("offboarding_requests")
        .select("current_stage")
        .eq("organization_id", organization.id)
        .neq("status", "completed");

      if (error) throw error;

      return {
        manager: data?.filter((r) => r.current_stage === "manager").length || 0,
        it_admin: data?.filter((r) => r.current_stage === "it_admin").length || 0,
        accounts: data?.filter((r) => r.current_stage === "accounts").length || 0,
        hr: data?.filter((r) => r.current_stage === "hr").length || 0,
      };
    },
    enabled: !!organization?.id,
    refetchInterval: 30000,
  });

  const { data: credentialSummary = { pending: 0, actionRequired: 0 } } = useQuery({
    queryKey: ["sidebar-credential-summary", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return { pending: 0, actionRequired: 0 };

      const { data, error } = await supabase
        .from("credential_requests")
        .select("status")
        .eq("organization_id", organization.id)
        .in("status", ["pending", "action_required"]);

      if (error) throw error;

      return {
        pending: data?.filter((request) => request.status === "pending").length || 0,
        actionRequired: data?.filter((request) => request.status === "action_required").length || 0,
      };
    },
    enabled: !!organization?.id,
    refetchInterval: 30000,
  });

  const { data: pendingRequests = [] } = useQuery({
    queryKey: ["sidebar-pending-requests", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("requests")
        .select("id, target_department, target_employee_id, requested_by")
        .eq("organization_id", organization.id)
        .eq("status", "pending");

      if (error) throw error;
      return data ?? [];
    },
    enabled: !!organization?.id,
    refetchInterval: 30000,
  });

  const { data: helpdeskSummary = EMPTY_HELPDESK } = useQuery({
    queryKey: ["sidebar-helpdesk-summary", organization?.id, employee?.id],
    queryFn: async () => {
      if (!organization?.id) return EMPTY_HELPDESK;

      const { data, error } = await supabase
        .from("helpdesk_tickets")
        .select("status, target_department, submitted_by")
        .eq("organization_id", organization.id)
        .neq("status", "closed");

      if (error) throw error;

      const rows = data ?? [];
      return {
        total: rows.length,
        byDepartment: {
          ops: rows.filter((ticket) => ticket.target_department === "ops").length,
          hr: rows.filter((ticket) => ticket.target_department === "hr").length,
          admin: rows.filter((ticket) => ticket.target_department === "admin").length,
          accounts: rows.filter((ticket) => ticket.target_department === "accounts").length,
          finance: rows.filter((ticket) => ticket.target_department === "finance").length,
          front_desk: rows.filter((ticket) => ticket.target_department === "front_desk").length,
        },
        mine: rows.filter((ticket) => ticket.submitted_by === employee?.id).length,
      };
    },
    enabled: !!organization?.id,
    refetchInterval: 30000,
  });

  const { data: projectCreationPending = 0 } = useQuery({
    queryKey: ["sidebar-project-creation-pending", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return 0;

      const { count, error } = await supabase
        .from("project_creation_requests")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organization.id)
        .eq("status", "pending");

      if (error) throw error;
      return count || 0;
    },
    enabled: !!organization?.id,
    refetchInterval: 30000,
  });

  const { data: resourceShiftPending = 0 } = useQuery({
    queryKey: ["sidebar-resource-shift-pending", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return 0;

      const { count, error } = await supabase
        .from("resource_shift_requests")
        .select("id", { count: "exact", head: true })
        .eq("organization_id", organization.id)
        .eq("status", "pending");

      if (error) throw error;
      return count || 0;
    },
    enabled: !!organization?.id,
    refetchInterval: 30000,
  });

  const routeBadges = useMemo<Record<string, SidebarBadgeState>>(() => {
    const personalPendingRequests = pendingRequests.filter((request) => request.requested_by === employee?.id).length;
    const managerPendingRequests = pendingRequests.filter((request) => request.target_employee_id === employee?.id).length;
    const directorTeamRequests = pendingRequests.filter((request) => ["manager", "director"].includes(request.target_department || "")).length;
    const hrPendingRequests = pendingRequests.filter((request) => request.target_department === "hr").length;

    return {
      "/director/team-requests": { count: directorTeamRequests, attention: true },
      "/director/ops/credential-request": { count: credentialSummary.pending, attention: true },
      "/director/ops/resource-shift-requests": { count: resourceShiftPending, attention: true },
      "/director/ops/project-requests": { count: projectCreationPending, attention: true },
      "/director/ops/helpdesk-tickets": { count: helpdeskSummary.byDepartment.ops, attention: true },
      "/director/hr/requests": { count: hrPendingRequests, attention: true },
      "/director/hr/offboarding": { count: offboardingCounts.hr, attention: true },
      "/director/hr/helpdesk-tickets": { count: helpdeskSummary.byDepartment.hr, attention: true },
      "/director/admin/offboarding": { count: offboardingCounts.it_admin, attention: true },
      "/director/admin/helpdesk-tickets": { count: helpdeskSummary.byDepartment.admin, attention: true },
      "/director/accounts/helpdesk-tickets": { count: helpdeskSummary.byDepartment.accounts, attention: true },
      "/director/finance/helpdesk-tickets": { count: helpdeskSummary.byDepartment.finance, attention: true },

      "/leader/requests": { count: personalPendingRequests, attention: true },
      "/leader/helpdesk": { count: helpdeskSummary.mine, attention: true },
      "/leader/ops/credential-request": { count: credentialSummary.pending, attention: true },
      "/leader/ops/project-requests": { count: projectCreationPending, attention: true },
      "/leader/ops/resource-shift-requests": { count: resourceShiftPending, attention: true },
      "/leader/ops/helpdesk-tickets": { count: helpdeskSummary.byDepartment.ops, attention: true },
      "/leader/hr/requests": { count: hrPendingRequests, attention: true },
      "/leader/hr/offboarding": { count: offboardingCounts.hr, attention: true },
      "/leader/hr/helpdesk-tickets": { count: helpdeskSummary.byDepartment.hr, attention: true },
      "/leader/admin/offboarding": { count: offboardingCounts.it_admin, attention: true },
      "/leader/admin/helpdesk-tickets": { count: helpdeskSummary.byDepartment.admin, attention: true },
      "/leader/accounts/helpdesk-tickets": { count: helpdeskSummary.byDepartment.accounts, attention: true },
      "/leader/finance/helpdesk-tickets": { count: helpdeskSummary.byDepartment.finance, attention: true },
      "/leader/front-desk/approvals": { count: managerPendingRequests, attention: true },

      "/manager/offboarding": { count: offboardingCounts.manager, attention: true },
      "/manager/manager-requests": { count: managerPendingRequests, attention: true },

      "/employee/requests": { count: personalPendingRequests, attention: true },
      "/pmo/requests": { count: personalPendingRequests, attention: true },
    };
  }, [credentialSummary.pending, employee?.id, helpdeskSummary, offboardingCounts, pendingRequests, projectCreationPending, resourceShiftPending]);

  const getBadge = (route: string) => routeBadges[route] || EMPTY_BADGE;

  return {
    offboardingCounts,
    credentialCount: credentialSummary.pending,
    hrActionRequiredCount: credentialSummary.actionRequired,
    changeRequestCount: 0,
    helpdeskCount: helpdeskSummary.total,
    routeBadges,
    getBadge,
  };
}
