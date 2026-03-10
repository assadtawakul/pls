import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { sendEmail, generateActionToken, generateActionUrl } from "../_shared/email-service.ts";
import * as templates from "../_shared/email-templates.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const DASHBOARD_URL = "https://plspro.lovable.app";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface NotificationRequest {
  type: string;
  organizationId: string;
  data: Record<string, unknown>;
}

interface EmailConfigurationRow {
  name: string;
  subject_template: string | null;
  body_template: string | null;
  is_enabled: boolean;
  has_action_buttons: boolean;
}

const interpolatePlaceholders = (template: string, data: Record<string, unknown>) =>
  template.replace(/{{\s*([\w.]+)\s*}}/g, (_, key: string) => {
    const value = data[key];
    return value === undefined || value === null ? "" : String(value);
  });

const dedupe = (recipients: string[]) => [...new Set(recipients.filter(Boolean))];

type InAppNotificationInput = {
  organizationId: string;
  type: string;
  data: Record<string, unknown>;
  recipients: string[];
  defaultSubject: string;
  dashboardUrl?: string;
  approveUrl?: string | null;
  rejectUrl?: string | null;
};

const getNotificationMessage = (type: string, data: Record<string, unknown>) => {
  switch (type) {
    case "leave_request":
      return `${data.employeeName || "A team member"} requested ${data.leaveType || "leave"}.`;
    case "wfh_request":
      return `${data.employeeName || "A team member"} requested work from home.`;
    case "half_day_request":
      return `${data.employeeName || "A team member"} requested a half day.`;
    case "credential_request":
      return `${data.employeeName || "A team member"} needs ${data.credentialType || "credential"} access.`;
    case "resource_shift_request":
      return `${data.employeeName || "A team member"} has a pending resource shift request.`;
    case "project_creation_request":
      return `A new project request for ${data.projectName || "Untitled project"} is waiting.`;
    case "ticket_created":
      return `${data.title || "A helpdesk ticket"} was created.`;
    case "ticket_resolved":
      return `${data.title || "Your helpdesk ticket"} has been resolved.`;
    case "announcement":
      return String(data.title || "A new announcement is available.");
    case "request_approved":
      return `${data.requestType || "Your request"} has been approved.`;
    case "request_rejected":
      return `${data.requestType || "Your request"} needs your attention.`;
    default:
      return defaultSubjectFallback(type, data);
  }
};

const defaultSubjectFallback = (type: string, data: Record<string, unknown>) => {
  if (typeof data.title === "string" && data.title) return data.title;
  if (typeof data.employeeName === "string" && data.employeeName) return `${data.employeeName} update`;
  return type.replace(/_/g, " ");
};

async function createInAppNotifications(
  supabase: ReturnType<typeof createClient>,
  input: InAppNotificationInput,
) {
  const recipientEmails = dedupe(input.recipients);
  if (!recipientEmails.length) return;

  const { data: employees, error } = await supabase
    .from("employees")
    .select("id, email")
    .eq("organization_id", input.organizationId)
    .in("email", recipientEmails);

  if (error) throw error;
  if (!employees?.length) return;

  const targetRoute = input.dashboardUrl?.startsWith("http")
    ? new URL(input.dashboardUrl).pathname
    : input.dashboardUrl || null;

  const message = getNotificationMessage(input.type, input.data);
  const rows = employees
    .filter((employee) => employee.email)
    .map((employee) => ({
      organization_id: input.organizationId,
      recipient_employee_id: employee.id,
      type: input.type,
      category: input.type.includes("request") ? "requests" : input.type.includes("ticket") ? "helpdesk" : "general",
      title: input.defaultSubject,
      message,
      target_route: targetRoute,
      action_type: input.approveUrl || input.rejectUrl ? "review" : "open",
      action_label: targetRoute ? "Open" : null,
      action_url: targetRoute,
      action_payload: {
        ...(targetRoute ? { openRoute: targetRoute } : {}),
        ...(input.approveUrl ? { approveUrl: input.approveUrl } : {}),
        ...(input.rejectUrl ? { rejectUrl: input.rejectUrl } : {}),
      },
      is_actionable: Boolean(input.approveUrl || input.rejectUrl || targetRoute),
      priority: input.approveUrl || input.rejectUrl ? "high" : "normal",
    }));

  if (!rows.length) return;

  const { error: insertError } = await supabase.from("notifications").insert(rows);
  if (insertError) throw insertError;
}

async function getManagerSummary(supabase: ReturnType<typeof createClient>, employeeId: string) {
  const { data: employee } = await supabase.from("employees").select("reports_to").eq("id", employeeId).single();
  if (!employee?.reports_to) return null;

  const { data: manager } = await supabase
    .from("employees")
    .select("email, first_name, last_name")
    .eq("id", employee.reports_to)
    .single();

  if (!manager?.email) return null;

  return {
    email: manager.email,
    name: [manager.first_name, manager.last_name].filter(Boolean).join(" ").trim() || "Manager",
  };
}

async function getDepartmentEmails(supabase: ReturnType<typeof createClient>, organizationId: string, department: string) {
  const { data } = await supabase
    .from("employees")
    .select("email")
    .eq("organization_id", organizationId)
    .eq("department", department)
    .eq("status", "active");

  return (data || []).map((employee: { email: string }) => employee.email).filter(Boolean);
}

async function getDepartmentLeaderEmails(
  supabase: ReturnType<typeof createClient>,
  organizationId: string,
  department: string,
) {
  const { data: leaders, error: leadersError } = await supabase
    .from("department_leaders")
    .select("user_id")
    .eq("organization_id", organizationId)
    .eq("department", department);

  if (leadersError) throw leadersError;

  const leaderUserIds = (leaders || []).map((leader: { user_id: string | null }) => leader.user_id).filter(Boolean) as string[];
  if (!leaderUserIds.length) return [];

  const { data: employees, error: employeesError } = await supabase
    .from("employees")
    .select("email")
    .eq("organization_id", organizationId)
    .eq("department", department)
    .eq("status", "active")
    .in("user_id", leaderUserIds);

  if (employeesError) throw employeesError;

  return dedupe((employees || []).map((employee: { email: string | null }) => employee.email || "").filter(Boolean));
}

async function getRequiredDepartmentLeaderEmails(
  supabase: ReturnType<typeof createClient>,
  organizationId: string,
  department: string,
  notificationType: string,
) {
  const recipients = await getDepartmentLeaderEmails(supabase, organizationId, department);

  if (!recipients.length) {
    console.error(`No active ${department} leaders configured for ${notificationType}`, {
      organizationId,
      department,
      notificationType,
    });
    throw new Error(`No active ${department} leaders configured`);
  }

  return recipients;
}

async function getEmailConfiguration(
  supabase: ReturnType<typeof createClient>,
  organizationId: string,
  notificationType: string,
): Promise<EmailConfigurationRow | null> {
  const { data, error } = await supabase
    .from("email_configurations")
    .select("name, subject_template, body_template, is_enabled, has_action_buttons")
    .eq("organization_id", organizationId)
    .eq("notification_type", notificationType)
    .maybeSingle();

  if (error) {
    console.error("Failed to load email configuration:", error);
    return null;
  }

  return data;
}

async function getEmployeeSummary(supabase: ReturnType<typeof createClient>, employeeId?: string | null) {
  if (!employeeId) return null;

  const { data } = await supabase
    .from("employees")
    .select("id, first_name, last_name, email, designation, avatar_url")
    .eq("id", employeeId)
    .maybeSingle();

  if (!data) return null;

  return {
    ...data,
    full_name: [data.first_name, data.last_name].filter(Boolean).join(" ").trim(),
  };
}

async function getProjectName(supabase: ReturnType<typeof createClient>, projectId?: string | null) {
  if (!projectId) return null;
  const { data } = await supabase.from("projects").select("name").eq("id", projectId).maybeSingle();
  return data?.name || null;
}

async function getClientName(supabase: ReturnType<typeof createClient>, clientId?: string | null) {
  if (!clientId) return null;
  const { data } = await supabase.from("clients").select("name, company").eq("id", clientId).maybeSingle();
  return data?.name || data?.company || null;
}

const AUTOMATED_TYPES = new Set([
  "monthly_leave_quota",
  "promotion",
  "termination",
  "probation_completion",
  "internship_completion",
]);

async function reserveAutomatedNotification(
  supabase: ReturnType<typeof createClient>,
  organizationId: string,
  type: string,
  data: Record<string, unknown>,
) {
  if (!AUTOMATED_TYPES.has(type)) return false;

  const employeeId = typeof data.employeeId === "string" ? data.employeeId : null;
  const targetDate = typeof data.targetDate === "string"
    ? data.targetDate
    : typeof data.effectiveDate === "string"
      ? data.effectiveDate
      : null;

  if (!employeeId || !targetDate) return false;

  const { error } = await supabase.from("employee_notification_log").insert({
    organization_id: organizationId,
    employee_id: employeeId,
    notification_type: type,
    target_date: targetDate,
    metadata: data,
  });

  if (!error) return false;
  if (error.code === "23505") return true;
  throw error;
}

function renderConfiguredEmail(args: {
  type: string;
  defaultSubject: string;
  defaultHtml: string;
  config: EmailConfigurationRow | null;
  placeholders: Record<string, unknown>;
  actionButtonsHtml?: string;
  dashboardUrl?: string;
}) {
  if (!args.config) {
    return {
      subject: args.defaultSubject,
      html: args.defaultHtml,
      skipped: false,
    };
  }

  if (args.config.is_enabled === false) {
    return {
      subject: args.defaultSubject,
      html: args.defaultHtml,
      skipped: true,
    };
  }

  const subject = args.config.subject_template
    ? interpolatePlaceholders(args.config.subject_template, args.placeholders)
    : args.defaultSubject;

  if (!args.config.body_template?.trim()) {
    return {
      subject,
      html: args.defaultHtml,
      skipped: false,
    };
  }

  let configuredBody = interpolatePlaceholders(args.config.body_template, {
    ...args.placeholders,
    actionButtons: args.actionButtonsHtml || "",
    dashboardUrl: args.dashboardUrl || DASHBOARD_URL,
  });

  if (args.actionButtonsHtml && !configuredBody.includes(args.actionButtonsHtml) && !args.config.body_template.includes("{{actionButtons}}")) {
    configuredBody += args.actionButtonsHtml;
  }

  const html = templates.wrapConfiguredEmail({
    title: args.config.name || subject,
    eyebrow: args.type.replace(/_/g, " "),
    bodyHtml: configuredBody,
    dashboardUrl: args.dashboardUrl,
  });

  return { subject, html, skipped: false };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, organizationId, data }: NotificationRequest = await req.json();
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const skippedDuplicate = await reserveAutomatedNotification(supabase, organizationId, type, data);
    if (skippedDuplicate) {
      return new Response(JSON.stringify({ success: true, skipped: true, duplicate: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
    const emailConfig = await getEmailConfiguration(supabase, organizationId, type);

    let defaultSubject = "";
    let defaultHtml = "";
    let recipients: string[] = [];
    let actionButtonsHtml = "";
    let dashboardUrl = DASHBOARD_URL;
    let approveUrl: string | null = null;
    let rejectUrl: string | null = null;
        let placeholders: Record<string, unknown> = {
          ...data,
          dashboardUrl: DASHBOARD_URL,
          logoUrl: `${DASHBOARD_URL}/images/purelogics-email-logo.png`,
          avatarLogoUrl: `${DASHBOARD_URL}/images/email-logo.png`,
        };

    switch (type) {
      case "check_in": {
        const { employeeName, employeeEmail, checkInTime, date, location, browserName, browserVersion } = data as {
          employeeName: string;
          employeeEmail: string;
          checkInTime: string;
          date: string;
          location?: string;
          browserName?: string;
          browserVersion?: string;
        };

        recipients = [employeeEmail];
        defaultSubject = `You’re checked in, ${employeeName} ✅`;
        defaultHtml = templates.checkInEmail({ employeeName, checkInTime, date, location, browserName, browserVersion });
        placeholders = { ...placeholders, employeeName, employeeEmail, checkInTime, date, location, browserName, browserVersion };
        break;
      }

      case "check_out": {
        const { employeeName, employeeEmail, checkInTime, checkOutTime, date, totalHours, breakMinutes, netHours, browserName, browserVersion } = data as {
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
        };

        recipients = [employeeEmail];
        defaultSubject = `You’re checked out, ${employeeName} 🌙`;
        defaultHtml = templates.checkOutEmail({ employeeName, checkInTime, checkOutTime, date, totalHours, breakMinutes, netHours, browserName, browserVersion });
        placeholders = { ...placeholders, employeeName, employeeEmail, checkInTime, checkOutTime, date, totalHours, breakMinutes, netHours, browserName, browserVersion };
        break;
      }

      case "report_submitted": {
        const { employeeId, employeeName, employeeEmail, date, title, totalHours, projects } = data as {
          employeeId?: string;
          employeeName: string;
          employeeEmail: string;
          date: string;
          title: string;
          totalHours: number;
          projects: { name: string; hours: number; description?: string }[];
        };

        recipients = [employeeEmail];
        if (employeeId) {
          const manager = await getManagerSummary(supabase, employeeId);
          if (manager?.email) recipients.push(manager.email);

          const projectNames = projects.map((project) => project.name);
          if (projectNames.length) {
            const { data: projectRecords } = await supabase.from("projects").select("id, name").in("name", projectNames);
            const projectIds = (projectRecords || []).map((project) => project.id);
            if (projectIds.length) {
              const { data: projectManagers } = await supabase
                .from("project_assignments")
                .select("employee:employees(email)")
                .in("project_id", projectIds)
                .in("role", ["engagement_manager", "project_manager"]);

              recipients.push(
                ...(projectManagers || [])
                  .map((assignment: any) => assignment.employee?.email)
                  .filter(Boolean),
              );
            }
          }
        }

        defaultSubject = "A fresh daily report has been submitted";
        defaultHtml = templates.reportSubmittedEmail({ employeeName, date, title, totalHours, projects });
        placeholders = {
          ...placeholders,
          employeeName,
          employeeEmail,
          date,
          title,
          totalHours,
          projects: projects.map((project) => `${project.name} (${project.hours}h)`).join(", "),
        };
        break;
      }

      case "leave_request": {
        const { requestId, employeeName, employeeId, leaveType, startDate, endDate, reason } = data as {
          requestId: string;
          employeeName: string;
          employeeId?: string;
          leaveType: string;
          startDate: string;
          endDate: string;
          reason: string;
        };

        if (employeeId) {
          const manager = await getManagerSummary(supabase, employeeId);
          if (manager?.email) recipients = [manager.email];
        }

        const approveToken = await generateActionToken({ actionType: "approve", entityType: "leave_request", entityId: requestId });
        const rejectToken = await generateActionToken({ actionType: "reject", entityType: "leave_request", entityId: requestId });
        dashboardUrl = `${DASHBOARD_URL}/director/team-requests`;
        approveUrl = generateActionUrl(SUPABASE_URL, approveToken, "approve");
        rejectUrl = generateActionUrl(SUPABASE_URL, rejectToken, "reject");
        actionButtonsHtml = templates.actionButtons(approveUrl, rejectUrl);
        defaultSubject = "A leave request needs your kind review";
        defaultHtml = templates.leaveRequestEmail({
          employeeName,
          leaveType,
          startDate,
          endDate,
          reason,
          approveUrl,
          rejectUrl,
          dashboardUrl,
        });
        placeholders = { ...placeholders, employeeName, leaveType, startDate, endDate, reason, requestId };
        break;
      }

      case "resource_shift_request": {
        const { requestId, employeeId, reason, committedHours } = data as {
          requestId: string;
          employeeId?: string;
          reason: string;
          committedHours?: number;
        };

        const { data: requestRecord } = await supabase
          .from("resource_shift_requests")
          .select("employee_id, from_project_id, to_project_id, requested_by, reason, committed_hours, created_at")
          .eq("id", requestId)
          .maybeSingle();

        const targetEmployeeId = requestRecord?.employee_id || employeeId;
        const employee = await getEmployeeSummary(supabase, targetEmployeeId);
        const requester = await getEmployeeSummary(supabase, requestRecord?.requested_by as string | null);
        const fromProject = await getProjectName(supabase, requestRecord?.from_project_id as string | null);
        const toProject = await getProjectName(supabase, requestRecord?.to_project_id as string | null);

        recipients = await getRequiredDepartmentLeaderEmails(supabase, organizationId, "ops", type);

        const approveToken = await generateActionToken({ actionType: "approve", entityType: "resource_shift_request", entityId: requestId });
        const rejectToken = await generateActionToken({ actionType: "reject", entityType: "resource_shift_request", entityId: requestId });
        dashboardUrl = `${DASHBOARD_URL}/director/ops/resource-shift-requests`;
        approveUrl = generateActionUrl(SUPABASE_URL, approveToken, "approve");
        rejectUrl = generateActionUrl(SUPABASE_URL, rejectToken, "reject");
        actionButtonsHtml = templates.actionButtons(approveUrl, rejectUrl);
        defaultSubject = "A resource shift request needs your attention";
        defaultHtml = templates.resourceShiftRequestEmail({
          employeeName: employee?.full_name || "Team Member",
          employeeRole: employee?.designation || undefined,
          employeeAvatarUrl: employee?.avatar_url || undefined,
          fromProject: fromProject || "Unassigned",
          toProject: toProject || "Pending assignment",
          requestedBy: requester?.full_name || "Manager",
          reason: requestRecord?.reason || reason || "No reason provided",
          committedHours: (requestRecord?.committed_hours as number | null) ?? committedHours,
          shiftDate: requestRecord?.created_at ? new Date(requestRecord.created_at).toLocaleDateString() : undefined,
          approveUrl,
          rejectUrl,
          dashboardUrl,
        });
        placeholders = {
          ...placeholders,
          employeeName: employee?.full_name || "Team Member",
          employeeRole: employee?.designation || "",
          employeeAvatarUrl: employee?.avatar_url || "",
          fromProject: fromProject || "Unassigned",
          toProject: toProject || "Pending assignment",
          requestedBy: requester?.full_name || "Manager",
          reason: requestRecord?.reason || reason || "No reason provided",
          committedHours: (requestRecord?.committed_hours as number | null) ?? committedHours ?? "",
        };
        break;
      }

      case "project_creation_request": {
        const { requestId, projectName, projectDescription, clientId, clientName, startDate, endDate } = data as {
          requestId: string;
          projectName?: string;
          projectDescription?: string;
          clientId?: string;
          clientName?: string;
          startDate?: string;
          endDate?: string;
        };

        const { data: requestRecord } = await supabase
          .from("project_creation_requests")
          .select("requested_by, project_name, project_description, client_id, start_date, end_date")
          .eq("id", requestId)
          .maybeSingle();

        const requester = await getEmployeeSummary(supabase, requestRecord?.requested_by as string | null);
        const resolvedClientName = (await getClientName(supabase, requestRecord?.client_id as string | null)) || clientName || (await getClientName(supabase, clientId));

        recipients = await getRequiredDepartmentLeaderEmails(supabase, organizationId, "ops", type);

        const approveToken = await generateActionToken({ actionType: "approve", entityType: "project_creation_request", entityId: requestId });
        const rejectToken = await generateActionToken({ actionType: "reject", entityType: "project_creation_request", entityId: requestId });
        dashboardUrl = `${DASHBOARD_URL}/director/ops/project-requests`;
        approveUrl = generateActionUrl(SUPABASE_URL, approveToken, "approve");
        rejectUrl = generateActionUrl(SUPABASE_URL, rejectToken, "reject");
        actionButtonsHtml = templates.actionButtons(approveUrl, rejectUrl);
        defaultSubject = "A new project creation request is ready for review";
        defaultHtml = templates.projectCreationRequestEmail({
          projectName: requestRecord?.project_name || projectName || "New Project",
          projectDescription: requestRecord?.project_description || projectDescription || undefined,
          requestedBy: requester?.full_name || "Manager",
          clientName: resolvedClientName || undefined,
          startDate: requestRecord?.start_date || startDate,
          endDate: requestRecord?.end_date || endDate,
          approveUrl,
          rejectUrl,
          dashboardUrl,
        });
        placeholders = {
          ...placeholders,
          projectName: requestRecord?.project_name || projectName || "New Project",
          projectDescription: requestRecord?.project_description || projectDescription || "",
          requestedBy: requester?.full_name || "Manager",
          clientName: resolvedClientName || "",
          startDate: requestRecord?.start_date || startDate || "",
          endDate: requestRecord?.end_date || endDate || "",
        };
        break;
      }

      case "credential_request": {
        const { requestId, employeeName, credentialType, projectName, reason, requestedBy } = data as {
          requestId: string;
          employeeName: string;
          credentialType: string;
          projectName?: string;
          reason: string;
          requestedBy: string;
        };

        recipients = await getRequiredDepartmentLeaderEmails(supabase, organizationId, "ops", type);
        const approveToken = await generateActionToken({ actionType: "approve", entityType: "credential_request", entityId: requestId });
        const rejectToken = await generateActionToken({ actionType: "reject", entityType: "credential_request", entityId: requestId });
        dashboardUrl = `${DASHBOARD_URL}/director/ops/credential-request`;
        approveUrl = generateActionUrl(SUPABASE_URL, approveToken, "approve");
        rejectUrl = generateActionUrl(SUPABASE_URL, rejectToken, "reject");
        actionButtonsHtml = templates.actionButtons(approveUrl, rejectUrl);
        defaultSubject = "A credential request is waiting in PLS";
        defaultHtml = templates.credentialRequestEmail({ employeeName, credentialType, projectName, reason, requestedBy, approveUrl, rejectUrl, dashboardUrl });
        placeholders = { ...placeholders, employeeName, credentialType, projectName, reason, requestedBy };
        break;
      }

      case "request_approved": {
        const { employeeName, employeeEmail, requestType, details, approvedBy } = data as {
          employeeName: string;
          employeeEmail: string;
          requestType: string;
          details: string;
          approvedBy: string;
        };

        recipients = [employeeEmail];
        defaultSubject = "Your request has been approved 🎉";
        defaultHtml = templates.requestApprovedEmail({ employeeName, requestType, details, approvedBy });
        placeholders = { ...placeholders, employeeName, employeeEmail, requestType, details, approvedBy };
        break;
      }

      case "request_rejected": {
        const { employeeName, employeeEmail, requestType, details, rejectedBy, reason } = data as {
          employeeName: string;
          employeeEmail: string;
          requestType: string;
          details: string;
          rejectedBy: string;
          reason?: string;
        };

        recipients = [employeeEmail];
        defaultSubject = "An update on your request";
        defaultHtml = templates.requestRejectedEmail({ employeeName, requestType, details, rejectedBy, reason });
        placeholders = { ...placeholders, employeeName, employeeEmail, requestType, details, rejectedBy, reason };
        break;
      }

      case "ticket_created": {
        const { ticketNumber, title, category, priority, description, createdBy, creatorEmail, recipientEmails } = data as {
          ticketNumber: string;
          title: string;
          category: string;
          priority: string;
          description: string;
          createdBy: string;
          creatorEmail?: string;
          recipientEmails: string[];
        };

        recipients = [...recipientEmails];
        if (creatorEmail) recipients.push(creatorEmail);
        dashboardUrl = `${DASHBOARD_URL}/director/ops/helpdesk-tickets`;
        defaultSubject = "A new helpdesk ticket has been created";
        defaultHtml = templates.ticketCreatedEmail({ ticketNumber, title, category, priority, description, createdBy, dashboardUrl });
        placeholders = { ...placeholders, ticketNumber, title, category, priority, description, createdBy };
        break;
      }

      case "ticket_resolved": {
        const { ticketNumber, title, resolvedBy, resolutionNotes, submitterEmail, submitterName } = data as {
          ticketNumber: string;
          title: string;
          resolvedBy: string;
          resolutionNotes?: string;
          submitterEmail: string;
          submitterName: string;
        };

        recipients = [submitterEmail];
        dashboardUrl = `${DASHBOARD_URL}/employee/helpdesk`;
        defaultSubject = "Your helpdesk ticket has been resolved";
        defaultHtml = templates.ticketResolvedEmail({ ticketNumber, title, resolvedBy, resolutionNotes, submitterName, dashboardUrl });
        placeholders = { ...placeholders, ticketNumber, title, resolvedBy, resolutionNotes, submitterName };
        break;
      }

      case "birthday": {
        const { employeeName, employeeEmail, teamEmails } = data as {
          employeeName: string;
          employeeEmail: string;
          teamEmails?: string[];
        };

        recipients = [employeeEmail, ...(teamEmails || [])];
        defaultSubject = `Happy Birthday from all of us at PLS 🎂`;
        defaultHtml = templates.birthdayEmail({ employeeName });
        placeholders = { ...placeholders, employeeName, employeeEmail };
        break;
      }

      case "work_anniversary": {
        const { employeeName, employeeEmail, years, teamEmails } = data as {
          employeeName: string;
          employeeEmail: string;
          years: number;
          teamEmails?: string[];
        };

        recipients = [employeeEmail, ...(teamEmails || [])];
        defaultSubject = "Happy work anniversary from PLS 🎉";
        defaultHtml = templates.workAnniversaryEmail({ employeeName, years });
        placeholders = { ...placeholders, employeeName, employeeEmail, years };
        break;
      }

      case "announcement": {
        const { title, content, priority, department, recipientEmails } = data as {
          title: string;
          content: string;
          priority: string;
          department?: string;
          recipientEmails: string[];
        };

        recipients = recipientEmails;
        dashboardUrl = `${DASHBOARD_URL}/employee/announcements`;
        defaultSubject = title;
        defaultHtml = templates.announcementEmail({ title, content, priority, department, dashboardUrl });
        placeholders = { ...placeholders, title, content, priority, department };
        break;
      }

      case "wfh_request": {
        const { requestId, employeeName, employeeId, date, reason } = data as {
          requestId: string;
          employeeName: string;
          employeeId?: string;
          date: string;
          reason: string;
        };

        if (employeeId) {
          const manager = await getManagerSummary(supabase, employeeId);
          if (manager?.email) recipients = [manager.email];
        }

        const approveToken = await generateActionToken({ actionType: "approve", entityType: "wfh_request", entityId: requestId });
        const rejectToken = await generateActionToken({ actionType: "reject", entityType: "wfh_request", entityId: requestId });
        dashboardUrl = `${DASHBOARD_URL}/director/team-requests`;
        approveUrl = generateActionUrl(SUPABASE_URL, approveToken, "approve");
        rejectUrl = generateActionUrl(SUPABASE_URL, rejectToken, "reject");
        actionButtonsHtml = templates.actionButtons(approveUrl, rejectUrl);
        defaultSubject = "A work from home request is waiting for you";
        defaultHtml = templates.wfhRequestEmail({ employeeName, date, reason, approveUrl, rejectUrl, dashboardUrl });
        placeholders = { ...placeholders, employeeName, date, reason };
        break;
      }

      case "half_day_request": {
        const { requestId, employeeName, employeeId, date, halfType, reason } = data as {
          requestId: string;
          employeeName: string;
          employeeId?: string;
          date: string;
          halfType: string;
          reason: string;
        };

        if (employeeId) {
          const manager = await getManagerSummary(supabase, employeeId);
          if (manager?.email) recipients = [manager.email];
        }

        const approveToken = await generateActionToken({ actionType: "approve", entityType: "half_day_request", entityId: requestId });
        const rejectToken = await generateActionToken({ actionType: "reject", entityType: "half_day_request", entityId: requestId });
        dashboardUrl = `${DASHBOARD_URL}/director/team-requests`;
        approveUrl = generateActionUrl(SUPABASE_URL, approveToken, "approve");
        rejectUrl = generateActionUrl(SUPABASE_URL, rejectToken, "reject");
        actionButtonsHtml = templates.actionButtons(approveUrl, rejectUrl);
        defaultSubject = "A half day request needs your review";
        defaultHtml = templates.halfDayRequestEmail({ employeeName, date, halfType, reason, approveUrl, rejectUrl, dashboardUrl });
        placeholders = { ...placeholders, employeeName, date, halfType, reason };
        break;
      }

      case "profile_change_request": {
        const { employeeName, fieldName, oldValue, newValue } = data as {
          employeeName: string;
          fieldName: string;
          oldValue: string;
          newValue: string;
        };

        recipients = await getDepartmentEmails(supabase, organizationId, "hr");
        dashboardUrl = `${DASHBOARD_URL}/director/ops/employee-accounts-change`;
        defaultSubject = "A profile update request has arrived";
        defaultHtml = templates.profileChangeRequestEmail({ employeeName, fieldName, oldValue, newValue, dashboardUrl });
        placeholders = { ...placeholders, employeeName, fieldName, oldValue, newValue };
        break;
      }

      case "feedback_submitted": {
        const { fromManagerName, toEmployeeName, feedbackMonth, opsEmails } = data as {
          fromManagerName: string;
          toEmployeeName: string;
          feedbackMonth: string;
          opsEmails: string[];
        };

        recipients = opsEmails;
        dashboardUrl = `${DASHBOARD_URL}/director/ops/employee-feedback`;
        defaultSubject = "New feedback has been submitted";
        defaultHtml = templates.feedbackSubmittedEmail({ fromManagerName, toEmployeeName, feedbackMonth, dashboardUrl });
        placeholders = { ...placeholders, fromManagerName, toEmployeeName, feedbackMonth };
        break;
      }

      case "offboarding_started": {
        const { employeeName, employeeEmail, initiatedBy, lastWorkingDay, reason, managerEmail, hrEmails } = data as {
          employeeName: string;
          employeeEmail: string;
          initiatedBy: string;
          lastWorkingDay?: string;
          reason?: string;
          managerEmail?: string;
          hrEmails?: string[];
        };

        recipients = [employeeEmail, ...(managerEmail ? [managerEmail] : []), ...(hrEmails || [])];
        dashboardUrl = `${DASHBOARD_URL}/director/offboarding`;
        defaultSubject = "Offboarding has been initiated in PLS";
        defaultHtml = templates.offboardingStartedEmail({ employeeName, initiatedBy, lastWorkingDay, reason, dashboardUrl });
        placeholders = { ...placeholders, employeeName, initiatedBy, lastWorkingDay, reason };
        break;
      }

      case "allocate_project_request": {
        const { requestId, employeeName, projectName, committedHours, requestedBy, reason } = data as {
          requestId: string;
          employeeName: string;
          projectName: string;
          committedHours?: number;
          requestedBy: string;
          reason: string;
        };

        recipients = await getRequiredDepartmentLeaderEmails(supabase, organizationId, "ops", type);
        const approveToken = await generateActionToken({ actionType: "approve", entityType: "allocate_project_request", entityId: requestId });
        const rejectToken = await generateActionToken({ actionType: "reject", entityType: "allocate_project_request", entityId: requestId });
        dashboardUrl = `${DASHBOARD_URL}/director/ops/manage-projects`;
        approveUrl = generateActionUrl(SUPABASE_URL, approveToken, "approve");
        rejectUrl = generateActionUrl(SUPABASE_URL, rejectToken, "reject");
        actionButtonsHtml = templates.actionButtons(approveUrl, rejectUrl);
        defaultSubject = "A project allocation request needs your review";
        defaultHtml = templates.allocateProjectRequestEmail({ employeeName, projectName, committedHours, requestedBy, reason, approveUrl, rejectUrl, dashboardUrl });
        placeholders = { ...placeholders, employeeName, projectName, committedHours, requestedBy, reason };
        break;
      }

      case "deallocate_project_request": {
        const { requestId, employeeName, projectName, requestedBy, reason } = data as {
          requestId: string;
          employeeName: string;
          projectName: string;
          requestedBy: string;
          reason: string;
        };

        recipients = await getRequiredDepartmentLeaderEmails(supabase, organizationId, "ops", type);
        const approveToken = await generateActionToken({ actionType: "approve", entityType: "deallocate_project_request", entityId: requestId });
        const rejectToken = await generateActionToken({ actionType: "reject", entityType: "deallocate_project_request", entityId: requestId });
        dashboardUrl = `${DASHBOARD_URL}/director/ops/manage-projects`;
        approveUrl = generateActionUrl(SUPABASE_URL, approveToken, "approve");
        rejectUrl = generateActionUrl(SUPABASE_URL, rejectToken, "reject");
        actionButtonsHtml = templates.actionButtons(approveUrl, rejectUrl);
        defaultSubject = "A de-allocation request is waiting for action";
        defaultHtml = templates.deallocateProjectRequestEmail({ employeeName, projectName, requestedBy, reason, approveUrl, rejectUrl, dashboardUrl });
        placeholders = { ...placeholders, employeeName, projectName, requestedBy, reason };
        break;
      }

      case "shift_project_to_me_request": {
        const { requestId, projectName, requestedBy, reason } = data as {
          requestId: string;
          projectName: string;
          requestedBy: string;
          reason: string;
        };

        recipients = await getRequiredDepartmentLeaderEmails(supabase, organizationId, "ops", type);
        const approveToken = await generateActionToken({ actionType: "approve", entityType: "shift_project_to_me_request", entityId: requestId });
        const rejectToken = await generateActionToken({ actionType: "reject", entityType: "shift_project_to_me_request", entityId: requestId });
        dashboardUrl = `${DASHBOARD_URL}/director/ops/manage-projects`;
        approveUrl = generateActionUrl(SUPABASE_URL, approveToken, "approve");
        rejectUrl = generateActionUrl(SUPABASE_URL, rejectToken, "reject");
        actionButtonsHtml = templates.actionButtons(approveUrl, rejectUrl);
        defaultSubject = "A project ownership transfer request needs review";
        defaultHtml = templates.shiftProjectToMeRequestEmail({ projectName, requestedBy, reason, approveUrl, rejectUrl, dashboardUrl });
        placeholders = { ...placeholders, projectName, requestedBy, reason };
        break;
      }

      case "employee_credentials": {
        const { employeeName, employeeEmail, tempPassword, loginUrl } = data as {
          employeeName: string;
          employeeEmail: string;
          tempPassword: string;
          loginUrl?: string;
        };

        recipients = [employeeEmail];
        defaultSubject = "Welcome to PLS — your access is ready";
        defaultHtml = templates.employeeCredentialsEmail({ employeeName, email: employeeEmail, tempPassword, loginUrl: loginUrl || DASHBOARD_URL });
        placeholders = { ...placeholders, employeeName, employeeEmail, tempPassword, loginUrl: loginUrl || DASHBOARD_URL };
        break;
      }

      default:
        return new Response(JSON.stringify({ error: `Unknown notification type: ${type}` }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
    }

    recipients = dedupe(recipients);
    if (!recipients.length) {
      return new Response(JSON.stringify({ error: "No recipients specified" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    try {
      await createInAppNotifications(supabase, {
        organizationId,
        type,
        data,
        recipients,
        defaultSubject,
        dashboardUrl,
        approveUrl,
        rejectUrl,
      });
    } catch (notificationError) {
      console.error("In-app notification fan-out error:", notificationError);
    }

    const rendered = renderConfiguredEmail({
      type,
      defaultSubject,
      defaultHtml,
      config: emailConfig,
      placeholders,
      actionButtonsHtml,
      dashboardUrl,
    });

    if (rendered.skipped) {
      return new Response(JSON.stringify({ success: true, skipped: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const result = await sendEmail({
      to: recipients,
      subject: rendered.subject,
      html: rendered.html,
      organizationId,
      notificationType: type,
      metadata: data,
    });

    return new Response(JSON.stringify({ success: result.success, error: result.error }), {
      status: result.success ? 200 : 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error) {
    console.error("Send notification error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});
