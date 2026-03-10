export interface EmailTypeDefinition {
  notification_type: string;
  name: string;
  description: string;
  defaultSubject: string;
  has_action_buttons: boolean;
  available_placeholders: string[];
  sampleData: Record<string, string | number>;
}

export interface GuidedEmailTemplateInput {
  introText: string;
  mainMessage: string;
  highlightTitle?: string;
  highlightBody?: string;
  closingText?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  extraHtml?: string;
}

const requestPlaceholders = ["{{employeeName}}", "{{employeeRole}}", "{{requestedBy}}", "{{reason}}"];

export const EMAIL_NOTIFICATION_TYPES: EmailTypeDefinition[] = [
  {
    notification_type: "check_in",
    name: "Check-In Confirmation",
    description: "Sent when an employee checks in successfully.",
    defaultSubject: "You’re checked in, {{employeeName}} ✅",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{checkInTime}}", "{{date}}", "{{location}}", "{{browserName}}", "{{browserVersion}}"],
    sampleData: {
      employeeName: "Shaheer",
      checkInTime: "11:22 AM",
      date: "04 Mar 2026",
      location: "Remote",
      browserName: "Chrome",
      browserVersion: "144",
    },
  },
  {
    notification_type: "check_out",
    name: "Check-Out Summary",
    description: "Sent when an employee checks out with a short day summary.",
    defaultSubject: "You’re checked out, {{employeeName}} 🌙",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{checkInTime}}", "{{checkOutTime}}", "{{totalHours}}", "{{breakMinutes}}", "{{netHours}}", "{{date}}", "{{browserName}}", "{{browserVersion}}"],
    sampleData: {
      employeeName: "Shaheer",
      checkInTime: "11:22 AM",
      checkOutTime: "5:06 PM",
      totalHours: "5h 44m",
      breakMinutes: 30,
      netHours: "5h 14m",
      date: "04 Mar 2026",
      browserName: "Chrome",
      browserVersion: "144",
    },
  },
  {
    notification_type: "report_submitted",
    name: "Daily Report Submitted",
    description: "Sent to the employee, manager, and relevant project owners after a daily report is submitted.",
    defaultSubject: "A fresh daily report has been submitted",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{date}}", "{{title}}", "{{totalHours}}", "{{projects}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      date: "04 Mar 2026",
      title: "Frontend progress and QA fixes",
      totalHours: 8,
      projects: "PLS Dashboard, Team Portal",
    },
  },
  {
    notification_type: "leave_request",
    name: "Leave Request",
    description: "Sent to the approving manager when a leave request is submitted.",
    defaultSubject: "A leave request needs your kind review",
    has_action_buttons: true,
    available_placeholders: [...requestPlaceholders, "{{leaveType}}", "{{startDate}}", "{{endDate}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      employeeRole: "Software Engineer",
      requestedBy: "Ayesha Khan",
      leaveType: "Annual Leave",
      startDate: "08 Mar 2026",
      endDate: "10 Mar 2026",
      reason: "Family commitment",
    },
  },
  {
    notification_type: "wfh_request",
    name: "Work From Home Request",
    description: "Sent to the approving manager for WFH review.",
    defaultSubject: "A work from home request is waiting for you",
    has_action_buttons: true,
    available_placeholders: [...requestPlaceholders, "{{date}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      employeeRole: "Software Engineer",
      requestedBy: "Ayesha Khan",
      date: "05 Mar 2026",
      reason: "Internet maintenance in the area",
    },
  },
  {
    notification_type: "half_day_request",
    name: "Half Day Request",
    description: "Sent to the approving manager for half-day review.",
    defaultSubject: "A half day request needs your review",
    has_action_buttons: true,
    available_placeholders: [...requestPlaceholders, "{{date}}", "{{halfType}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      employeeRole: "Software Engineer",
      requestedBy: "Ayesha Khan",
      date: "05 Mar 2026",
      halfType: "Second Half (Afternoon)",
      reason: "Medical appointment",
    },
  },
  {
    notification_type: "time_change_request",
    name: "Time Change Request",
    description: "Sent when a time adjustment request needs review.",
    defaultSubject: "A time adjustment request is waiting for approval",
    has_action_buttons: true,
    available_placeholders: [...requestPlaceholders, "{{currentTime}}", "{{requestedTime}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      employeeRole: "Software Engineer",
      requestedBy: "Ayesha Khan",
      currentTime: "9:00 AM",
      requestedTime: "10:00 AM",
      reason: "Client late-night overlap",
    },
  },
  {
    notification_type: "profile_change_request",
    name: "Profile Change Request",
    description: "Sent to HR when an employee wants profile information updated.",
    defaultSubject: "A profile update request has arrived",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{fieldName}}", "{{oldValue}}", "{{newValue}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      fieldName: "Phone Number",
      oldValue: "+92 300 0000000",
      newValue: "+92 321 1111111",
    },
  },
  {
    notification_type: "resource_shift_request",
    name: "Resource Shift Request",
    description: "Sent to Operations for one-click review of manager or EM resource shifting requests.",
    defaultSubject: "A resource shift request needs your attention",
    has_action_buttons: true,
    available_placeholders: [...requestPlaceholders, "{{fromProject}}", "{{toProject}}", "{{committedHours}}", "{{employeeAvatarUrl}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      employeeRole: "Frontend Engineer",
      requestedBy: "Hamza Ahmed",
      fromProject: "Atlas Revamp",
      toProject: "PLS Core",
      committedHours: 30,
      reason: "Need stronger frontend ownership in the target stream",
      employeeAvatarUrl: "https://plspro.lovable.app/placeholder.svg",
    },
  },
  {
    notification_type: "project_creation_request",
    name: "Project Creation Request",
    description: "Sent to Operations when a manager or EM requests a brand new project in PLS.",
    defaultSubject: "A new project creation request is ready for review",
    has_action_buttons: true,
    available_placeholders: ["{{projectName}}", "{{projectDescription}}", "{{requestedBy}}", "{{clientName}}", "{{startDate}}", "{{endDate}}"],
    sampleData: {
      projectName: "Phoenix Retail App",
      projectDescription: "A new mobile commerce engagement for a retail client.",
      requestedBy: "Hamza Ahmed",
      clientName: "NorthStar Retail",
      startDate: "10 Mar 2026",
      endDate: "30 Sep 2026",
    },
  },
  {
    notification_type: "credential_request",
    name: "Credential Request",
    description: "Sent to Operations for tool or credential access approval.",
    defaultSubject: "A credential request is waiting in PLS",
    has_action_buttons: true,
    available_placeholders: [...requestPlaceholders, "{{credentialType}}", "{{projectName}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      employeeRole: "Frontend Engineer",
      requestedBy: "Hamza Ahmed",
      credentialType: "Jira Access",
      projectName: "PLS Core",
      reason: "Sprint planning and ticket management",
    },
  },
  {
    notification_type: "allocate_project_request",
    name: "Project Allocation Request",
    description: "Sent to Operations when a manager requests an employee allocation to a project.",
    defaultSubject: "A project allocation request needs your review",
    has_action_buttons: true,
    available_placeholders: [...requestPlaceholders, "{{projectName}}", "{{committedHours}}", "{{employeeAvatarUrl}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      employeeRole: "Frontend Engineer",
      requestedBy: "Hamza Ahmed",
      projectName: "PLS Core",
      committedHours: 20,
      reason: "Feature delivery support for the next sprint",
      employeeAvatarUrl: "https://plspro.lovable.app/placeholder.svg",
    },
  },
  {
    notification_type: "deallocate_project_request",
    name: "Project De-allocation Request",
    description: "Sent to Operations when a manager wants to remove an employee from a project.",
    defaultSubject: "A de-allocation request is waiting for action",
    has_action_buttons: true,
    available_placeholders: [...requestPlaceholders, "{{projectName}}", "{{employeeAvatarUrl}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      employeeRole: "Frontend Engineer",
      requestedBy: "Hamza Ahmed",
      projectName: "Atlas Revamp",
      reason: "Transitioning capacity to another project",
      employeeAvatarUrl: "https://plspro.lovable.app/placeholder.svg",
    },
  },
  {
    notification_type: "shift_project_to_me_request",
    name: "Shift Project to Me Request",
    description: "Sent to Operations when a manager or EM requests project ownership transfer.",
    defaultSubject: "A project ownership transfer request needs review",
    has_action_buttons: true,
    available_placeholders: ["{{projectName}}", "{{requestedBy}}", "{{reason}}"],
    sampleData: {
      projectName: "PLS Core",
      requestedBy: "Hamza Ahmed",
      reason: "I’m taking direct ownership of delivery and client coordination.",
    },
  },
  {
    notification_type: "request_approved",
    name: "Request Approved",
    description: "Sent when a submitted request is approved.",
    defaultSubject: "Your request has been approved 🎉",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{requestType}}", "{{details}}", "{{approvedBy}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      requestType: "Leave Request",
      details: "Annual leave from 08 Mar to 10 Mar",
      approvedBy: "Sana Malik",
    },
  },
  {
    notification_type: "request_rejected",
    name: "Request Rejected",
    description: "Sent when a submitted request is rejected.",
    defaultSubject: "An update on your request",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{requestType}}", "{{details}}", "{{rejectedBy}}", "{{reason}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      requestType: "WFH Request",
      details: "WFH on 05 Mar 2026",
      rejectedBy: "Sana Malik",
      reason: "Client workshop is scheduled in person that day.",
    },
  },
  {
    notification_type: "ticket_created",
    name: "Helpdesk Ticket Created",
    description: "Sent when a new helpdesk ticket is logged.",
    defaultSubject: "A new helpdesk ticket has been created",
    has_action_buttons: false,
    available_placeholders: ["{{ticketNumber}}", "{{title}}", "{{category}}", "{{priority}}", "{{description}}", "{{createdBy}}"],
    sampleData: {
      ticketNumber: "HD-1042",
      title: "Laptop microphone not working",
      category: "IT Support",
      priority: "Medium",
      description: "The built-in mic is not being detected in meetings.",
      createdBy: "Ayesha Khan",
    },
  },
  {
    notification_type: "ticket_resolved",
    name: "Helpdesk Ticket Resolved",
    description: "Sent to the original submitter when a ticket is resolved.",
    defaultSubject: "Your helpdesk ticket has been resolved",
    has_action_buttons: false,
    available_placeholders: ["{{ticketNumber}}", "{{title}}", "{{resolvedBy}}", "{{resolutionNotes}}", "{{submitterName}}"],
    sampleData: {
      ticketNumber: "HD-1042",
      title: "Laptop microphone not working",
      resolvedBy: "IT Support Team",
      resolutionNotes: "Audio driver refreshed and microphone permissions re-enabled.",
      submitterName: "Ayesha Khan",
    },
  },
  {
    notification_type: "birthday",
    name: "Birthday Wishes",
    description: "Sent to celebrate an employee’s birthday.",
    defaultSubject: "Happy Birthday from all of us at PLS 🎂",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
    },
  },
  {
    notification_type: "work_anniversary",
    name: "Work Anniversary",
    description: "Sent to celebrate an employee’s work anniversary.",
    defaultSubject: "Happy work anniversary from PLS 🎉",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{years}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      years: 3,
    },
  },
  {
    notification_type: "announcement",
    name: "Announcement",
    description: "Sent when a company or department announcement is published.",
    defaultSubject: "A thoughtful update from PLS",
    has_action_buttons: false,
    available_placeholders: ["{{title}}", "{{content}}", "{{priority}}", "{{department}}"],
    sampleData: {
      title: "Town Hall this Friday",
      content: "Please join us for a company-wide update and open Q&A session.",
      priority: "Medium",
      department: "All Teams",
    },
  },
  {
    notification_type: "feedback_submitted",
    name: "Feedback Submitted",
    description: "Sent when employee feedback is submitted for Ops review.",
    defaultSubject: "New feedback has been submitted",
    has_action_buttons: false,
    available_placeholders: ["{{fromManagerName}}", "{{toEmployeeName}}", "{{feedbackMonth}}"],
    sampleData: {
      fromManagerName: "Hamza Ahmed",
      toEmployeeName: "Ayesha Khan",
      feedbackMonth: "February 2026",
    },
  },
  {
    notification_type: "offboarding_started",
    name: "Offboarding Started",
    description: "Sent when offboarding begins for an employee.",
    defaultSubject: "Offboarding has been initiated in PLS",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{initiatedBy}}", "{{lastWorkingDay}}", "{{reason}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      initiatedBy: "HR Team",
      lastWorkingDay: "20 Mar 2026",
      reason: "Resignation accepted",
    },
  },
  {
    notification_type: "employee_credentials",
    name: "Employee Credentials",
    description: "Sent when a new employee account is created and credentials are ready.",
    defaultSubject: "Welcome to PLS — your access is ready",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{email}}", "{{tempPassword}}", "{{loginUrl}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      email: "ayesha@purelogics.net",
      tempPassword: "Temp@1234",
      loginUrl: "https://plspro.lovable.app",
    },
  },
  {
    notification_type: "monthly_leave_quota",
    name: "Monthly Leave Quota Summary",
    description: "Sent automatically on the 1st of each month to share each employee’s current leave balance.",
    defaultSubject: "Your monthly leave quota summary is here 🌿",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{year}}", "{{annualRemaining}}", "{{annualTotal}}", "{{sickRemaining}}", "{{sickTotal}}", "{{casualRemaining}}", "{{casualTotal}}", "{{carryForward}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      year: 2026,
      annualRemaining: 4,
      annualTotal: 5,
      sickRemaining: 6,
      sickTotal: 7,
      casualRemaining: 5,
      casualTotal: 5,
      carryForward: 0,
    },
  },
  {
    notification_type: "promotion",
    name: "Promotion Update",
    description: "Sent to the employee and manager when designation or role changes indicate a promotion.",
    defaultSubject: "Congratulations on your new role at PLS 🎉",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{previousDesignation}}", "{{newDesignation}}", "{{previousRole}}", "{{newRole}}", "{{effectiveDate}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      previousDesignation: "Software Engineer",
      newDesignation: "Senior Software Engineer",
      previousRole: "professional",
      newRole: "team_lead",
      effectiveDate: "05 Mar 2026",
    },
  },
  {
    notification_type: "termination",
    name: "Termination Notice",
    description: "Sent to the employee and manager when termination or layoff is recorded.",
    defaultSubject: "An employment status update from PLS",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{terminationType}}", "{{effectiveDate}}", "{{lastWorkingDay}}", "{{reason}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      terminationType: "Termination",
      effectiveDate: "05 Mar 2026",
      lastWorkingDay: "20 Mar 2026",
      reason: "Role closure",
    },
  },
  {
    notification_type: "probation_completion",
    name: "Probation Completion",
    description: "Sent to the employee and manager when probation is marked complete.",
    defaultSubject: "Probation completed — congratulations ✨",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{effectiveDate}}", "{{permanentDate}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      effectiveDate: "05 Mar 2026",
      permanentDate: "05 Mar 2026",
    },
  },
  {
    notification_type: "internship_completion",
    name: "Internship Completion",
    description: "Sent to the employee and manager when internship completion is recorded.",
    defaultSubject: "Internship completion update from PLS 🎓",
    has_action_buttons: false,
    available_placeholders: ["{{employeeName}}", "{{effectiveDate}}", "{{lastWorkingDay}}", "{{reason}}"],
    sampleData: {
      employeeName: "Ayesha Khan",
      effectiveDate: "05 Mar 2026",
      lastWorkingDay: "20 Mar 2026",
      reason: "Internship term completed",
    },
  },
];

export const EMAIL_NOTIFICATION_MAP = Object.fromEntries(
  EMAIL_NOTIFICATION_TYPES.map((type) => [type.notification_type, type]),
) as Record<string, EmailTypeDefinition>;

export function getEmailTypeDefinition(notificationType: string) {
  return EMAIL_NOTIFICATION_MAP[notificationType];
}

export function interpolatePlaceholders(template: string, data: Record<string, unknown>) {
  return template.replace(/{{\s*([\w.]+)\s*}}/g, (_, key: string) => {
    const value = data[key];
    return value === undefined || value === null ? "" : String(value);
  });
}

export function stripHtmlToPlainText(value: string) {
  return value
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildGuidedEmailHtml(input: GuidedEmailTemplateInput) {
  const sections = [
    input.introText
      ? `<p style="margin:0 0 16px 0;font-size:16px;line-height:1.7;color:#1f2937;">${input.introText}</p>`
      : "",
    input.mainMessage
      ? `<p style="margin:0 0 18px 0;font-size:15px;line-height:1.75;color:#334155;white-space:pre-wrap;">${input.mainMessage}</p>`
      : "",
    input.highlightTitle || input.highlightBody
      ? `<div style="margin:20px 0;padding:18px 20px;border-radius:16px;background:#f3faf7;border:1px solid #d9f3e7;">
          ${input.highlightTitle ? `<p style="margin:0 0 8px 0;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#0f766e;">${input.highlightTitle}</p>` : ""}
          ${input.highlightBody ? `<p style="margin:0;font-size:14px;line-height:1.7;color:#0f172a;white-space:pre-wrap;">${input.highlightBody}</p>` : ""}
        </div>`
      : "",
    input.closingText
      ? `<p style="margin:0 0 12px 0;font-size:15px;line-height:1.75;color:#475569;white-space:pre-wrap;">${input.closingText}</p>`
      : "",
    input.ctaLabel && input.ctaUrl
      ? `<div style="margin:24px 0 0 0;"><a href="${input.ctaUrl}" style="display:inline-block;padding:12px 18px;border-radius:999px;background:#329488;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;">${input.ctaLabel}</a></div>`
      : "",
    input.extraHtml || "",
  ].filter(Boolean);

  return sections.join("\n");
}

export function buildEmailPreviewDocument({
  subject,
  bodyHtml,
  hasActionButtons,
}: {
  subject: string;
  bodyHtml: string;
  hasActionButtons: boolean;
}) {
  const actionButtons = hasActionButtons
    ? `<div style="margin-top:24px;display:flex;gap:12px;flex-wrap:wrap;justify-content:center;">
        <a href="#" style="display:inline-block;padding:12px 18px;border-radius:999px;background:#329488;color:#ffffff;text-decoration:none;font-weight:700;">Approve in PLS</a>
        <a href="#" style="display:inline-block;padding:12px 18px;border-radius:999px;background:#dc2626;color:#ffffff;text-decoration:none;font-weight:700;">Reject in PLS</a>
      </div>`
    : "";

  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${subject}</title>
    </head>
    <body style="margin:0;padding:24px;background:#f5f7fb;font-family:Inter,Segoe UI,Arial,sans-serif;">
      <div style="max-width:720px;margin:0 auto;background:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #e6ebf2;box-shadow:0 18px 50px rgba(15,23,42,.08);">
        <div style="padding:28px 28px 24px;background:linear-gradient(135deg,#123e63 0%,#329488 100%);text-align:center;position:relative;">
          <img src="/images/purelogics-email-logo.png" alt="PLS" style="height:54px;max-width:220px;object-fit:contain;margin:0 auto 16px;display:block;" />
          <div style="width:52px;height:52px;border-radius:999px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;margin:0 auto 14px;backdrop-filter:blur(6px);">
            <img src="/images/email-logo.png" alt="PLS Avatar" style="width:30px;height:30px;object-fit:contain;display:block;" />
          </div>
          <p style="margin:0;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.78);">PLS notification preview</p>
          <h1 style="margin:10px 0 0 0;font-size:28px;line-height:1.3;color:#ffffff;">${subject}</h1>
        </div>
        <div style="padding:28px;">
          ${bodyHtml || '<p style="margin:0;font-size:15px;color:#64748b;">Default HTML email template will be used.</p>'}
          ${actionButtons}
        </div>
        <div style="padding:18px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
          <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">Sent with care from PLS.</p>
        </div>
      </div>
    </body>
  </html>`;
}
