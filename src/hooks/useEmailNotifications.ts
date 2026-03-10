import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";

export type NotificationType =
  | "check_in"
  | "check_out"
  | "report_submitted"
  | "leave_request"
  | "wfh_request"
  | "half_day_request"
  | "time_change_request"
  | "profile_change_request"
  | "resource_shift_request"
  | "project_creation_request"
  | "credential_request"
  | "allocate_project_request"
  | "deallocate_project_request"
  | "shift_project_to_me_request"
  | "request_approved"
  | "request_rejected"
  | "ticket_created"
  | "ticket_resolved"
  | "birthday"
  | "work_anniversary"
  | "announcement"
  | "offboarding_started"
  | "feedback_submitted"
  | "employee_credentials"
  | "monthly_leave_quota"
  | "promotion"
  | "termination"
  | "probation_completion"
  | "internship_completion";

interface SendNotificationParams {
  type: NotificationType;
  data: Record<string, unknown>;
}

export function useEmailNotifications() {
  const { organization } = useUserOrganization();

  const sendNotification = async ({ type, data }: SendNotificationParams) => {
    if (!organization?.id) {
      console.warn("No organization ID available for email notification");
      return { success: false, error: "No organization" };
    }

    try {
      const { data: responseData, error } = await supabase.functions.invoke("send-notification", {
        body: {
          type,
          organizationId: organization.id,
          data,
        },
      });

      if (error) {
        console.error("Email notification error:", error);
        return { success: false, error: error.message };
      }

      return { success: true, data: responseData };
    } catch (err) {
      console.error("Email notification exception:", err);
      return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
    }
  };

  const sendCheckInNotification = async (params: {
    employeeId: string;
    employeeName: string;
    employeeEmail: string;
    checkInTime: string;
    date: string;
    location?: string;
    browserName?: string;
    browserVersion?: string;
  }) => sendNotification({ type: "check_in", data: params });

  const sendCheckOutNotification = async (params: {
    employeeId: string;
    employeeName: string;
    employeeEmail: string;
    checkInTime: string;
    checkOutTime: string;
    date: string;
    totalHours: string;
    breakMinutes?: number;
    netHours?: string;
    browserName?: string;
    browserVersion?: string;
  }) => sendNotification({ type: "check_out", data: params });

  const sendReportSubmittedNotification = async (params: {
    employeeId?: string;
    employeeName: string;
    employeeEmail: string;
    date: string;
    title: string;
    totalHours: number;
    projects: { name: string; hours: number; description?: string }[];
  }) => sendNotification({ type: "report_submitted", data: params });

  const sendLeaveRequestNotification = async (params: {
    requestId: string;
    employeeName: string;
    employeeId?: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    reason: string;
  }) => sendNotification({ type: "leave_request", data: params });

  const sendWfhRequestNotification = async (params: {
    requestId: string;
    employeeName: string;
    employeeId?: string;
    date: string;
    reason: string;
  }) => sendNotification({ type: "wfh_request", data: params });

  const sendHalfDayRequestNotification = async (params: {
    requestId: string;
    employeeName: string;
    employeeId?: string;
    date: string;
    halfType: "first" | "second";
    reason: string;
  }) => sendNotification({ type: "half_day_request", data: params });

  const sendProfileChangeRequestNotification = async (params: {
    requestId: string;
    employeeName: string;
    fieldName: string;
    oldValue: string;
    newValue: string;
  }) => sendNotification({ type: "profile_change_request", data: params });

  const sendResourceShiftRequestNotification = async (params: {
    requestId: string;
    employeeId: string;
    requestedByEmployeeId?: string;
    employeeName?: string;
    fromProject?: string;
    toProject?: string;
    requestedBy?: string;
    reason: string;
    shiftDate?: string;
    committedHours?: number;
  }) => sendNotification({ type: "resource_shift_request", data: params });

  const sendProjectCreationRequestNotification = async (params: {
    requestId: string;
    requestedByEmployeeId?: string;
    projectName?: string;
    projectDescription?: string;
    clientId?: string;
    clientName?: string;
    startDate?: string;
    endDate?: string;
  }) => sendNotification({ type: "project_creation_request", data: params });

  const sendCredentialRequestNotification = async (params: {
    requestId: string;
    employeeName: string;
    credentialType: string;
    projectName?: string;
    reason: string;
    requestedBy: string;
  }) => sendNotification({ type: "credential_request", data: params });

  const sendAllocateProjectRequestNotification = async (params: {
    requestId: string;
    employeeName: string;
    projectName: string;
    committedHours?: number;
    requestedBy: string;
    reason: string;
  }) => sendNotification({ type: "allocate_project_request", data: params });

  const sendDeallocateProjectRequestNotification = async (params: {
    requestId: string;
    employeeName: string;
    projectName: string;
    requestedBy: string;
    reason: string;
  }) => sendNotification({ type: "deallocate_project_request", data: params });

  const sendShiftProjectToMeRequestNotification = async (params: {
    requestId: string;
    projectName: string;
    requestedBy: string;
    reason: string;
  }) => sendNotification({ type: "shift_project_to_me_request", data: params });

  const sendRequestStatusNotification = async (params: {
    employeeName: string;
    employeeEmail: string;
    requestType: string;
    details: string;
    status: "approved" | "rejected";
    reviewedBy: string;
    reason?: string;
  }) => {
    const type = params.status === "approved" ? "request_approved" : "request_rejected";
    return sendNotification({
      type,
      data: {
        employeeName: params.employeeName,
        employeeEmail: params.employeeEmail,
        requestType: params.requestType,
        details: params.details,
        [params.status === "approved" ? "approvedBy" : "rejectedBy"]: params.reviewedBy,
        ...(params.reason ? { reason: params.reason } : {}),
      },
    });
  };

  const sendTicketCreatedNotification = async (params: {
    ticketNumber: string;
    title: string;
    category: string;
    priority: string;
    description: string;
    createdBy: string;
    creatorEmail?: string;
    recipientEmails: string[];
  }) => sendNotification({ type: "ticket_created", data: params });

  const sendTicketResolvedNotification = async (params: {
    ticketNumber: string;
    title: string;
    resolvedBy: string;
    resolutionNotes?: string;
    submitterEmail: string;
    submitterName: string;
  }) => sendNotification({ type: "ticket_resolved", data: params });

  const sendAnnouncementNotification = async (params: {
    title: string;
    content: string;
    priority: string;
    department?: string;
    recipientEmails: string[];
  }) => sendNotification({ type: "announcement", data: params });

  const sendBirthdayNotification = async (params: {
    employeeName: string;
    employeeEmail: string;
    teamEmails?: string[];
  }) => sendNotification({ type: "birthday", data: params });

  const sendWorkAnniversaryNotification = async (params: {
    employeeName: string;
    employeeEmail: string;
    years: number;
    teamEmails?: string[];
  }) => sendNotification({ type: "work_anniversary", data: params });

  const sendFeedbackSubmittedNotification = async (params: {
    fromManagerName: string;
    toEmployeeName: string;
    feedbackMonth: string;
    opsEmails: string[];
  }) => sendNotification({ type: "feedback_submitted", data: params });

  const sendOffboardingStartedNotification = async (params: {
    employeeName: string;
    employeeEmail: string;
    initiatedBy: string;
    lastWorkingDay?: string;
    reason?: string;
    managerEmail?: string;
    hrEmails?: string[];
  }) => sendNotification({ type: "offboarding_started", data: params });

  const sendEmployeeCredentialsNotification = async (params: {
    employeeName: string;
    employeeEmail: string;
    tempPassword: string;
    loginUrl?: string;
  }) => sendNotification({ type: "employee_credentials", data: params });

  const sendMonthlyLeaveQuotaNotification = async (params: {
    employeeId: string;
    employeeName: string;
    employeeEmail: string;
    year: number;
    annualRemaining: number;
    annualTotal: number;
    sickRemaining: number;
    sickTotal: number;
    casualRemaining: number;
    casualTotal: number;
    carryForward?: number;
    targetDate: string;
  }) => sendNotification({ type: "monthly_leave_quota", data: params });

  const sendPromotionNotification = async (params: {
    employeeId: string;
    employeeName: string;
    employeeEmail: string;
    previousDesignation?: string;
    newDesignation?: string;
    previousRole?: string | null;
    newRole?: string | null;
    effectiveDate: string;
  }) => sendNotification({ type: "promotion", data: params });

  const sendTerminationNotification = async (params: {
    employeeId: string;
    employeeName: string;
    employeeEmail: string;
    terminationType: string;
    effectiveDate: string;
    lastWorkingDay?: string;
    reason?: string;
  }) => sendNotification({ type: "termination", data: params });

  const sendProbationCompletionNotification = async (params: {
    employeeId: string;
    employeeName: string;
    employeeEmail: string;
    effectiveDate: string;
    permanentDate?: string;
  }) => sendNotification({ type: "probation_completion", data: params });

  const sendInternshipCompletionNotification = async (params: {
    employeeId: string;
    employeeName: string;
    employeeEmail: string;
    effectiveDate: string;
    lastWorkingDay?: string;
    reason?: string;
  }) => sendNotification({ type: "internship_completion", data: params });

  return {
    sendNotification,
    sendCheckInNotification,
    sendCheckOutNotification,
    sendReportSubmittedNotification,
    sendLeaveRequestNotification,
    sendWfhRequestNotification,
    sendHalfDayRequestNotification,
    sendProfileChangeRequestNotification,
    sendResourceShiftRequestNotification,
    sendProjectCreationRequestNotification,
    sendCredentialRequestNotification,
    sendAllocateProjectRequestNotification,
    sendDeallocateProjectRequestNotification,
    sendShiftProjectToMeRequestNotification,
    sendRequestStatusNotification,
    sendTicketCreatedNotification,
    sendTicketResolvedNotification,
    sendAnnouncementNotification,
    sendBirthdayNotification,
    sendWorkAnniversaryNotification,
    sendFeedbackSubmittedNotification,
    sendOffboardingStartedNotification,
    sendEmployeeCredentialsNotification,
    sendMonthlyLeaveQuotaNotification,
    sendPromotionNotification,
    sendTerminationNotification,
    sendProbationCompletionNotification,
    sendInternshipCompletionNotification,
  };
}
