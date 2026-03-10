const BRAND = {
  logoUrl: "https://plspro.lovable.app/images/purelogics-email-logo.png",
  avatarLogoUrl: "https://plspro.lovable.app/images/email-logo.png",
  dashboardUrl: "https://plspro.lovable.app",
  colors: {
    primary: "#123e63",
    primarySoft: "#eaf4fb",
    accent: "#329488",
    accentSoft: "#f3faf7",
    text: "#0f172a",
    body: "#475569",
    muted: "#64748b",
    border: "#e2e8f0",
    danger: "#dc2626",
    dangerSoft: "#fef2f2",
    warning: "#d97706",
    warningSoft: "#fff7ed",
    white: "#ffffff",
    canvas: "#f5f7fb",
    success: "#15803d",
    successSoft: "#f0fdf4",
  },
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function nl2br(value: string) {
  return escapeHtml(value).replace(/\n/g, "<br />");
}

function safeValue(value?: string | number | null) {
  if (value === undefined || value === null || value === "") return "—";
  return String(value);
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function bodyCopy(text: string) {
  return `<p style="margin:0 0 16px 0;font-size:15px;line-height:1.75;color:${BRAND.colors.body};">${nl2br(text)}</p>`;
}

export function infoRow(label: string, value: string) {
  return `
    <tr>
      <td style="padding:10px 0;color:${BRAND.colors.muted};font-size:13px;font-weight:600;letter-spacing:.02em;width:38%;vertical-align:top;">${escapeHtml(label)}</td>
      <td style="padding:10px 0;color:${BRAND.colors.text};font-size:14px;font-weight:500;vertical-align:top;">${value}</td>
    </tr>
  `;
}

export function infoTable(rows: { label: string; value: string }[]) {
  return `
    <table role="presentation" style="width:100%;border-collapse:collapse;margin:20px 0;">
      ${rows.map((row) => infoRow(row.label, row.value)).join("")}
    </table>
  `;
}

function card(content: string) {
  return `<div style="margin:20px 0;padding:18px 20px;border:1px solid ${BRAND.colors.border};border-radius:18px;background:${BRAND.colors.white};">${content}</div>`;
}

function banner(content: string, tone: "success" | "warning" | "danger" | "accent" = "accent") {
  const toneMap = {
    success: { bg: BRAND.colors.successSoft, border: BRAND.colors.success, text: BRAND.colors.success },
    warning: { bg: BRAND.colors.warningSoft, border: BRAND.colors.warning, text: BRAND.colors.warning },
    danger: { bg: BRAND.colors.dangerSoft, border: BRAND.colors.danger, text: BRAND.colors.danger },
    accent: { bg: BRAND.colors.accentSoft, border: BRAND.colors.accent, text: BRAND.colors.primary },
  }[tone];

  return `<div style="margin:20px 0;padding:16px 18px;border-radius:18px;background:${toneMap.bg};border:1px solid ${toneMap.border};color:${toneMap.text};">${content}</div>`;
}

function sectionTitle(title: string, eyebrow?: string) {
  return `
    ${eyebrow ? `<p style="margin:0 0 8px 0;font-size:12px;line-height:1.4;letter-spacing:.18em;text-transform:uppercase;color:${BRAND.colors.accent};font-weight:700;">${escapeHtml(eyebrow)}</p>` : ""}
    <h2 style="margin:0 0 14px 0;font-size:24px;line-height:1.35;color:${BRAND.colors.text};font-weight:700;">${escapeHtml(title)}</h2>
  `;
}

function resourceCard(data: {
  employeeName: string;
  employeeRole?: string;
  avatarUrl?: string;
  fromProject?: string;
  toProject?: string;
  requestedBy?: string;
  committedHours?: number;
  reason?: string;
}) {
  const avatar = data.avatarUrl
    ? `<img src="${data.avatarUrl}" alt="${escapeHtml(data.employeeName)}" style="width:56px;height:56px;border-radius:999px;object-fit:cover;border:2px solid ${BRAND.colors.primarySoft};display:block;" />`
    : `<div style="width:56px;height:56px;border-radius:999px;background:${BRAND.colors.primary};color:${BRAND.colors.white};display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;">${initials(data.employeeName)}</div>`;

  return `
    <div style="margin:20px 0;border:1px solid ${BRAND.colors.border};border-radius:20px;overflow:hidden;background:${BRAND.colors.white};">
      <div style="padding:18px 20px;background:${BRAND.colors.primarySoft};border-bottom:1px solid ${BRAND.colors.border};display:flex;align-items:center;gap:14px;">
        ${avatar}
        <div>
          <p style="margin:0;font-size:17px;font-weight:700;color:${BRAND.colors.text};">${escapeHtml(data.employeeName)}</p>
          <p style="margin:4px 0 0 0;font-size:13px;color:${BRAND.colors.muted};">${escapeHtml(safeValue(data.employeeRole))}</p>
        </div>
      </div>
      <div style="padding:18px 20px;">
        ${infoTable([
          { label: "From Project", value: escapeHtml(safeValue(data.fromProject)) },
          { label: "To Project", value: escapeHtml(safeValue(data.toProject)) },
          { label: "Requested By", value: escapeHtml(safeValue(data.requestedBy)) },
          ...(data.committedHours ? [{ label: "Committed Hours", value: escapeHtml(`${data.committedHours} hours / week`) }] : []),
          ...(data.reason ? [{ label: "Reason", value: nl2br(data.reason) }] : []),
        ])}
      </div>
    </div>
  `;
}

export function actionButtons(approveUrl: string, rejectUrl: string) {
  return `
    <div style="margin:28px 0 10px 0;text-align:center;">
      <a href="${approveUrl}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:${BRAND.colors.accent};color:${BRAND.colors.white};text-decoration:none;font-size:14px;font-weight:700;margin:0 6px 12px 6px;">Approve in PLS</a>
      <a href="${rejectUrl}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:${BRAND.colors.danger};color:${BRAND.colors.white};text-decoration:none;font-size:14px;font-weight:700;margin:0 6px 12px 6px;">Reject in PLS</a>
    </div>
  `;
}

export function primaryButton(url: string, text: string) {
  return `
    <div style="margin:28px 0 10px 0;text-align:center;">
      <a href="${url}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:${BRAND.colors.primary};color:${BRAND.colors.white};text-decoration:none;font-size:14px;font-weight:700;">${escapeHtml(text)}</a>
    </div>
  `;
}

export function dashboardLink(url: string) {
  return `<p style="margin:16px 0 0 0;font-size:12px;line-height:1.7;color:${BRAND.colors.muted};text-align:center;">You can also manage this from the <a href="${url}" style="color:${BRAND.colors.primary};text-decoration:none;font-weight:700;">PLS dashboard</a>.</p>`;
}

export function wrapConfiguredEmail(args: {
  title: string;
  eyebrow?: string;
  bodyHtml: string;
  actionButtonsHtml?: string;
  dashboardUrl?: string;
}) {
  return baseTemplate(
    `
      ${sectionTitle(args.title, args.eyebrow)}
      ${args.bodyHtml}
      ${args.actionButtonsHtml || ""}
      ${args.dashboardUrl ? dashboardLink(args.dashboardUrl) : ""}
    `,
    args.title,
  );
}

export function baseTemplate(content: string, title: string) {
  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${escapeHtml(title)}</title>
    </head>
    <body style="margin:0;padding:24px;background:${BRAND.colors.canvas};font-family:Inter,Segoe UI,Arial,sans-serif;">
      <div style="max-width:720px;margin:0 auto;background:${BRAND.colors.white};border-radius:24px;overflow:hidden;border:1px solid ${BRAND.colors.border};box-shadow:0 20px 50px rgba(15,23,42,.08);">
        <div style="padding:30px 28px 26px;background:linear-gradient(135deg, ${BRAND.colors.primary} 0%, ${BRAND.colors.accent} 100%);text-align:center;">
          <img src="${BRAND.logoUrl}" alt="PLS" style="height:54px;max-width:220px;object-fit:contain;margin:0 auto 16px;display:block;" />
          <div style="width:54px;height:54px;border-radius:999px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;margin:0 auto 14px;">
            <img src="${BRAND.avatarLogoUrl}" alt="PLS avatar" style="width:30px;height:30px;object-fit:contain;display:block;" />
          </div>
          <p style="margin:0;font-size:12px;line-height:1.4;letter-spacing:.2em;text-transform:uppercase;color:rgba(255,255,255,.78);">PLS notifications</p>
          <h1 style="margin:10px 0 0 0;font-size:30px;line-height:1.25;color:${BRAND.colors.white};font-weight:700;">${escapeHtml(title)}</h1>
        </div>
        <div style="padding:30px 28px;">${content}</div>
        <div style="padding:18px 28px;background:#f8fafc;border-top:1px solid ${BRAND.colors.border};text-align:center;">
          <p style="margin:0;font-size:12px;line-height:1.7;color:${BRAND.colors.muted};">This is an automated update from PLS, sent with care to keep your workflow moving.</p>
          <p style="margin:4px 0 0 0;font-size:12px;line-height:1.7;color:${BRAND.colors.muted};">© ${new Date().getFullYear()} PLS. All rights reserved.</p>
        </div>
      </div>
    </body>
  </html>`;
}

export function checkInEmail(data: {
  employeeName: string;
  checkInTime: string;
  date: string;
  location?: string;
  browserName?: string;
  browserVersion?: string;
}) {
  return wrapConfiguredEmail({
    title: `Checked in, ${data.employeeName}`,
    eyebrow: "Attendance update",
    bodyHtml: `
      ${bodyCopy(`Dear ${data.employeeName} ✨\n\nYou’ve successfully checked in remotely using ${safeValue(data.browserName)} ${safeValue(data.browserVersion)}. Your check-in time was ${data.checkInTime}.`)}
      ${banner(`<p style="margin:0;font-size:14px;font-weight:700;">🚀 We hope you have a thrilling and productive day ahead — and that your work expresses the very best in you.</p>`, "accent")}
      ${card(
        infoTable([
          { label: "Date", value: escapeHtml(data.date) },
          { label: "Check-In Time", value: escapeHtml(data.checkInTime) },
          { label: "Browser", value: escapeHtml(`${safeValue(data.browserName)} ${safeValue(data.browserVersion)}`.trim()) },
          ...(data.location ? [{ label: "Location", value: escapeHtml(data.location) }] : []),
        ]),
      )}
      ${bodyCopy("Thank you!\nYour friends at PL 💙")}
    `,
  });
}

export function checkOutEmail(data: {
  employeeName: string;
  checkInTime: string;
  checkOutTime: string;
  date: string;
  totalHours: string;
  breakMinutes?: number;
  netHours?: string;
  browserName?: string;
  browserVersion?: string;
}) {
  return wrapConfiguredEmail({
    title: `Checked out, ${data.employeeName}`,
    eyebrow: "Attendance update",
    bodyHtml: `
      ${bodyCopy(`Dear ${data.employeeName} 🌙\n\nYou’ve successfully checked out remotely using ${safeValue(data.browserName)} ${safeValue(data.browserVersion)}. Your check-out time was ${data.checkOutTime}.`)}
      ${banner(`<p style="margin:0;font-size:14px;font-weight:700;">💤 We hope you have a lovely time ahead. Get enough rest so your energy feels full again tomorrow — we’re looking forward to seeing you on your next working day.</p>`, "success")}
      ${card(
        infoTable([
          { label: "Date", value: escapeHtml(data.date) },
          { label: "Check-In", value: escapeHtml(data.checkInTime) },
          { label: "Check-Out", value: escapeHtml(data.checkOutTime) },
          { label: "Browser", value: escapeHtml(`${safeValue(data.browserName)} ${safeValue(data.browserVersion)}`.trim()) },
          { label: "Total Hours", value: escapeHtml(data.totalHours) },
          ...(data.breakMinutes ? [{ label: "Break Time", value: escapeHtml(`${data.breakMinutes} minutes`) }] : []),
          ...(data.netHours ? [{ label: "Net Working Hours", value: escapeHtml(data.netHours) }] : []),
        ]),
      )}
      ${bodyCopy("Thank you!\nYour friends at PL 💙")}
    `,
  });
}

export function reportSubmittedEmail(data: {
  employeeName: string;
  date: string;
  title: string;
  totalHours: number;
  projects: { name: string; hours: number; description?: string }[];
}) {
  const rows = data.projects
    .map(
      (project) => `
        <tr>
          <td style="padding:12px;border-bottom:1px solid ${BRAND.colors.border};font-size:14px;color:${BRAND.colors.text};">${escapeHtml(project.name)}</td>
          <td style="padding:12px;border-bottom:1px solid ${BRAND.colors.border};font-size:14px;color:${BRAND.colors.text};text-align:center;">${escapeHtml(`${project.hours}h`)}</td>
          <td style="padding:12px;border-bottom:1px solid ${BRAND.colors.border};font-size:13px;color:${BRAND.colors.muted};">${escapeHtml(project.description || "—")}</td>
        </tr>`,
    )
    .join("");

  return wrapConfiguredEmail({
    title: `Daily report from ${data.employeeName}`,
    eyebrow: "Progress update",
    bodyHtml: `
      ${bodyCopy(`Hello ✨\n\n${data.employeeName} has submitted a daily report for ${data.date}. Here’s a clean snapshot so you can review progress in just a moment.`)}
      ${banner(`<p style="margin:0;font-size:14px;font-weight:700;">📝 ${escapeHtml(data.title)}</p><p style="margin:8px 0 0 0;font-size:14px;line-height:1.7;">Total reported effort: ${escapeHtml(`${data.totalHours}h`)}</p>`, "accent")}
      ${card(
        infoTable([
          { label: "Employee", value: escapeHtml(data.employeeName) },
          { label: "Date", value: escapeHtml(data.date) },
          { label: "Report Title", value: escapeHtml(data.title) },
          { label: "Total Hours", value: escapeHtml(`${data.totalHours}h`) },
        ]) +
          `<table role="presentation" style="width:100%;border-collapse:collapse;border:1px solid ${BRAND.colors.border};border-radius:16px;overflow:hidden;">
            <thead>
              <tr style="background:${BRAND.colors.primarySoft};">
                <th style="padding:12px;text-align:left;font-size:13px;color:${BRAND.colors.text};">Project</th>
                <th style="padding:12px;text-align:center;font-size:13px;color:${BRAND.colors.text};">Hours</th>
                <th style="padding:12px;text-align:left;font-size:13px;color:${BRAND.colors.text};">Summary</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>`,
      )}
      ${bodyCopy("Thank you for keeping visibility strong and momentum clear. 💙")}
    `,
  });
}

export function leaveRequestEmail(data: {
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  approveUrl: string;
  rejectUrl: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "Leave request awaiting your review",
    eyebrow: "Action required",
    bodyHtml: `
      ${bodyCopy(`Hello 👋\n\n${data.employeeName} has requested ${data.leaveType.toLowerCase()} and would love your review when you have a moment.`)}
      ${banner("<p style=\"margin:0;font-size:14px;font-weight:700;\">🌿 A quick decision here helps your teammate plan ahead with confidence.</p>", "accent")}
      ${card(
        infoTable([
          { label: "Employee", value: escapeHtml(data.employeeName) },
          { label: "Leave Type", value: escapeHtml(data.leaveType) },
          { label: "From", value: escapeHtml(data.startDate) },
          { label: "To", value: escapeHtml(data.endDate) },
          { label: "Reason", value: nl2br(data.reason) },
        ]),
      )}
      ${bodyCopy("You can approve or reject this directly from the buttons below. ✨")}
    `,
    actionButtonsHtml: actionButtons(data.approveUrl, data.rejectUrl),
    dashboardUrl: data.dashboardUrl,
  });
}

export function resourceShiftRequestEmail(data: {
  employeeName: string;
  employeeRole?: string;
  employeeAvatarUrl?: string;
  fromProject: string;
  toProject: string;
  requestedBy: string;
  reason: string;
  shiftDate?: string;
  committedHours?: number;
  approveUrl: string;
  rejectUrl: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "Resource shift request ready for review",
    eyebrow: "Operations review",
    bodyHtml: `
      ${bodyCopy(`Hello Operations Team ⚙️\n\nA manager has requested a resource movement in PLS. The details below will help you review the shift quickly and confidently.`)}
      ${resourceCard({
        employeeName: data.employeeName,
        employeeRole: data.employeeRole,
        avatarUrl: data.employeeAvatarUrl,
        fromProject: data.fromProject,
        toProject: data.toProject,
        requestedBy: data.requestedBy,
        committedHours: data.committedHours,
        reason: data.reason,
      })}
      ${data.shiftDate ? banner(`<p style="margin:0;font-size:14px;font-weight:700;">📅 Requested on ${escapeHtml(data.shiftDate)}</p>`, "accent") : ""}
      ${bodyCopy("Approve to move things forward smoothly, or reject if the transition needs a second look.")}
    `,
    actionButtonsHtml: actionButtons(data.approveUrl, data.rejectUrl),
    dashboardUrl: data.dashboardUrl,
  });
}

export function credentialRequestEmail(data: {
  employeeName: string;
  credentialType: string;
  projectName?: string;
  reason: string;
  requestedBy: string;
  approveUrl: string;
  rejectUrl: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "Credential request waiting in PLS",
    eyebrow: "Operations review",
    bodyHtml: `
      ${bodyCopy(`Hello Operations Team 🔐\n\nA new credential request has landed in PLS and is ready for your review.`)}
      ${card(
        infoTable([
          { label: "Employee", value: escapeHtml(data.employeeName) },
          { label: "Credential Type", value: escapeHtml(data.credentialType) },
          ...(data.projectName ? [{ label: "Project", value: escapeHtml(data.projectName) }] : []),
          { label: "Requested By", value: escapeHtml(data.requestedBy) },
          { label: "Reason", value: nl2br(data.reason) },
        ]),
      )}
      ${bodyCopy("A quick approval helps your teammate get moving faster. 🚀")}
    `,
    actionButtonsHtml: actionButtons(data.approveUrl, data.rejectUrl),
    dashboardUrl: data.dashboardUrl,
  });
}

export function projectCreationRequestEmail(data: {
  projectName: string;
  projectDescription?: string;
  requestedBy: string;
  clientName?: string;
  startDate?: string;
  endDate?: string;
  approveUrl: string;
  rejectUrl: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "New project request ready for review",
    eyebrow: "Operations review",
    bodyHtml: `
      ${bodyCopy(`Hello Operations Team 🧩\n\nA brand-new project has been requested in PLS. Here’s a polished summary so you can review the opportunity at a glance.`)}
      ${banner(`<p style="margin:0;font-size:14px;font-weight:700;">✨ Proposed project: ${escapeHtml(data.projectName)}</p>`, "accent")}
      ${card(
        infoTable([
          { label: "Project Name", value: escapeHtml(data.projectName) },
          { label: "Requested By", value: escapeHtml(data.requestedBy) },
          { label: "Client", value: escapeHtml(safeValue(data.clientName)) },
          ...(data.startDate ? [{ label: "Start Date", value: escapeHtml(data.startDate) }] : []),
          ...(data.endDate ? [{ label: "End Date", value: escapeHtml(data.endDate) }] : []),
          ...(data.projectDescription ? [{ label: "Description", value: nl2br(data.projectDescription) }] : []),
        ]),
      )}
      ${bodyCopy("Approve if it’s ready to open in PLS, or reject if the request needs refinement first.")}
    `,
    actionButtonsHtml: actionButtons(data.approveUrl, data.rejectUrl),
    dashboardUrl: data.dashboardUrl,
  });
}

export function requestApprovedEmail(data: {
  employeeName: string;
  requestType: string;
  details: string;
  approvedBy: string;
}) {
  return wrapConfiguredEmail({
    title: `Good news, ${data.employeeName}!`,
    eyebrow: "Request approved",
    bodyHtml: `
      ${bodyCopy(`Dear ${data.employeeName} 🎉\n\nWonderful news — your ${data.requestType.toLowerCase()} has been approved.`)}
      ${banner(`<p style="margin:0;font-size:14px;font-weight:700;">Approved by ${escapeHtml(data.approvedBy)} ✅</p><p style="margin:8px 0 0 0;font-size:14px;line-height:1.7;">${nl2br(data.details)}</p>`, "success")}
      ${bodyCopy("We’re happy this moved forward for you. Wishing you a smooth next step ahead. 💙")}
    `,
  });
}

export function requestRejectedEmail(data: {
  employeeName: string;
  requestType: string;
  details: string;
  rejectedBy: string;
  reason?: string;
}) {
  return wrapConfiguredEmail({
    title: `An update for ${data.employeeName}`,
    eyebrow: "Request status",
    bodyHtml: `
      ${bodyCopy(`Dear ${data.employeeName} 💬\n\nYour ${data.requestType.toLowerCase()} was not approved this time.`)}
      ${banner(`<p style="margin:0;font-size:14px;font-weight:700;">Reviewed by ${escapeHtml(data.rejectedBy)}</p><p style="margin:8px 0 0 0;font-size:14px;line-height:1.7;">${nl2br(data.details)}</p>${data.reason ? `<p style="margin:8px 0 0 0;font-size:14px;line-height:1.7;">Reason: ${nl2br(data.reason)}</p>` : ""}`, "danger")}
      ${bodyCopy("No worries — you can always update the request and try again when you’re ready. We’re rooting for a smoother next round. ✨")}
    `,
  });
}

export function ticketCreatedEmail(data: {
  ticketNumber: string;
  title: string;
  category: string;
  priority: string;
  description: string;
  createdBy: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "A new helpdesk ticket is in",
    eyebrow: "Support update",
    bodyHtml: `
      ${bodyCopy(`Hello Team 🛠️\n\nA fresh helpdesk request has been logged in PLS and may need your attention.`)}
      ${card(
        infoTable([
          { label: "Ticket #", value: escapeHtml(data.ticketNumber) },
          { label: "Title", value: escapeHtml(data.title) },
          { label: "Category", value: escapeHtml(data.category) },
          { label: "Priority", value: escapeHtml(data.priority) },
          { label: "Created By", value: escapeHtml(data.createdBy) },
          { label: "Description", value: nl2br(data.description) },
        ]),
      )}
      ${bodyCopy("Thanks for keeping support responsive and thoughtful. 💙")}
      ${primaryButton(data.dashboardUrl, "View ticket in PLS")}
    `,
  });
}

export function ticketResolvedEmail(data: {
  ticketNumber: string;
  title: string;
  resolvedBy: string;
  resolutionNotes?: string;
  submitterName: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: `Your ticket is resolved, ${data.submitterName}`,
    eyebrow: "Support update",
    bodyHtml: `
      ${bodyCopy(`Dear ${data.submitterName} ✅\n\nGood news — your helpdesk ticket has been resolved.`)}
      ${banner(`<p style="margin:0;font-size:14px;font-weight:700;">Resolved by ${escapeHtml(data.resolvedBy)}</p>${data.resolutionNotes ? `<p style="margin:8px 0 0 0;font-size:14px;line-height:1.7;">${nl2br(data.resolutionNotes)}</p>` : ""}`, "success")}
      ${card(
        infoTable([
          { label: "Ticket #", value: escapeHtml(data.ticketNumber) },
          { label: "Subject", value: escapeHtml(data.title) },
        ]),
      )}
      ${bodyCopy("If anything still feels off, you can always reopen or create another request in PLS. ✨")}
      ${primaryButton(data.dashboardUrl, "Open helpdesk in PLS")}
    `,
  });
}

export function birthdayEmail(data: { employeeName: string }) {
  return wrapConfiguredEmail({
    title: `Happy Birthday, ${data.employeeName}!`,
    eyebrow: "A special day",
    bodyHtml: `
      <div style="text-align:center;">
        <div style="font-size:54px;line-height:1;margin-bottom:14px;">🎂</div>
        ${bodyCopy(`Dear ${data.employeeName} ✨\n\nWishing you a birthday filled with joy, laughter, warmth, and all the little moments that make a day feel magical.`)}
        ${banner("<p style=\"margin:0;font-size:14px;font-weight:700;\">With love from your PLS family 💙</p>", "accent")}
        ${bodyCopy("Thank you for being such a valued part of the team — today, we celebrate you. 🥳")}
      </div>
    `,
  });
}

export function workAnniversaryEmail(data: { employeeName: string; years: number }) {
  return wrapConfiguredEmail({
    title: `Happy work anniversary, ${data.employeeName}!`,
    eyebrow: "Celebrating you",
    bodyHtml: `
      <div style="text-align:center;">
        <div style="font-size:54px;line-height:1;margin-bottom:14px;">🎉</div>
        ${bodyCopy(`Congratulations on completing ${data.years} ${data.years === 1 ? "year" : "years"} with PLS. Your dedication, consistency, and impact have truly mattered.`)}
        ${banner(`<p style="margin:0;font-size:14px;font-weight:700;">👏 Thank you for growing with us, contributing with heart, and helping PLS move forward.</p>`, "accent")}
      </div>
    `,
  });
}

export function announcementEmail(data: {
  title: string;
  content: string;
  priority: string;
  department?: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: data.title,
    eyebrow: `${data.priority} priority announcement`,
    bodyHtml: `
      ${data.department ? banner(`<p style="margin:0;font-size:14px;font-weight:700;">📣 Shared with: ${escapeHtml(data.department)}</p>`, "accent") : ""}
      ${bodyCopy(data.content)}
      ${bodyCopy("Please take a quick look so you stay fully in sync with the latest update. ✨")}
      ${primaryButton(data.dashboardUrl, "Open announcement in PLS")}
    `,
  });
}

export function wfhRequestEmail(data: {
  employeeName: string;
  date: string;
  reason: string;
  approveUrl: string;
  rejectUrl: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "WFH request awaiting your review",
    eyebrow: "Action required",
    bodyHtml: `
      ${bodyCopy(`Hello 👋\n\n${data.employeeName} has requested to work from home on ${data.date} and would appreciate your review.`)}
      ${card(infoTable([{ label: "Employee", value: escapeHtml(data.employeeName) }, { label: "Date", value: escapeHtml(data.date) }, { label: "Reason", value: nl2br(data.reason) }]))}
      ${bodyCopy("A quick response helps your teammate plan the day smoothly. 🏡")}
    `,
    actionButtonsHtml: actionButtons(data.approveUrl, data.rejectUrl),
    dashboardUrl: data.dashboardUrl,
  });
}

export function halfDayRequestEmail(data: {
  employeeName: string;
  date: string;
  halfType: string;
  reason: string;
  approveUrl: string;
  rejectUrl: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "Half day request awaiting review",
    eyebrow: "Action required",
    bodyHtml: `
      ${bodyCopy(`Hello 👋\n\n${data.employeeName} has submitted a half day request for ${data.date}. Here’s the summary for your review.`)}
      ${card(infoTable([{ label: "Employee", value: escapeHtml(data.employeeName) }, { label: "Date", value: escapeHtml(data.date) }, { label: "Half", value: escapeHtml(data.halfType === "first" ? "First Half (Morning)" : data.halfType === "second" ? "Second Half (Afternoon)" : data.halfType) }, { label: "Reason", value: nl2br(data.reason) }]))}
      ${bodyCopy("You can respond in one click below. ✨")}
    `,
    actionButtonsHtml: actionButtons(data.approveUrl, data.rejectUrl),
    dashboardUrl: data.dashboardUrl,
  });
}

export function profileChangeRequestEmail(data: {
  employeeName: string;
  fieldName: string;
  oldValue: string;
  newValue: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "Profile update request received",
    eyebrow: "HR review",
    bodyHtml: `
      ${bodyCopy(`Hello HR Team 👋\n\n${data.employeeName} has requested an update to their profile information in PLS.`)}
      ${card(infoTable([{ label: "Employee", value: escapeHtml(data.employeeName) }, { label: "Field", value: escapeHtml(data.fieldName) }, { label: "Current Value", value: escapeHtml(safeValue(data.oldValue)) }, { label: "Requested Value", value: escapeHtml(safeValue(data.newValue)) }]))}
      ${bodyCopy("Please review when convenient so the employee’s information stays accurate and up to date. 💙")}
      ${primaryButton(data.dashboardUrl, "Review in PLS")}
    `,
  });
}

export function feedbackSubmittedEmail(data: {
  fromManagerName: string;
  toEmployeeName: string;
  feedbackMonth: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "New feedback submitted in PLS",
    eyebrow: "Operations update",
    bodyHtml: `
      ${bodyCopy(`Hello Team ✨\n\nA new feedback entry has been submitted and is now ready for review in PLS.`)}
      ${card(infoTable([{ label: "From Manager", value: escapeHtml(data.fromManagerName) }, { label: "For Employee", value: escapeHtml(data.toEmployeeName) }, { label: "Feedback Month", value: escapeHtml(data.feedbackMonth) }]))}
      ${bodyCopy("Thank you for keeping the feedback cycle thoughtful, timely, and well organized. 💙")}
      ${primaryButton(data.dashboardUrl, "Review feedback in PLS")}
    `,
  });
}

export function offboardingStartedEmail(data: {
  employeeName: string;
  initiatedBy: string;
  lastWorkingDay?: string;
  reason?: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "Offboarding workflow started",
    eyebrow: "HR workflow",
    bodyHtml: `
      ${bodyCopy(`Hello 👋\n\nAn offboarding process has been started in PLS. Please review the details below and complete your steps when needed.`)}
      ${card(
        infoTable([
          { label: "Employee", value: escapeHtml(data.employeeName) },
          { label: "Initiated By", value: escapeHtml(data.initiatedBy) },
          ...(data.lastWorkingDay ? [{ label: "Last Working Day", value: escapeHtml(data.lastWorkingDay) }] : []),
          ...(data.reason ? [{ label: "Reason", value: nl2br(data.reason) }] : []),
        ]),
      )}
      ${bodyCopy("A thoughtful offboarding experience leaves a lasting impression — thank you for handling it with care. 💙")}
      ${primaryButton(data.dashboardUrl, "Open offboarding in PLS")}
    `,
  });
}

export function allocateProjectRequestEmail(data: {
  employeeName: string;
  employeeRole?: string;
  employeeAvatarUrl?: string;
  projectName: string;
  committedHours?: number;
  requestedBy: string;
  reason: string;
  approveUrl: string;
  rejectUrl: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "Project allocation request ready for review",
    eyebrow: "Operations review",
    bodyHtml: `
      ${bodyCopy(`Hello Operations Team ⚙️\n\nA manager has requested a new project allocation in PLS. Here’s the resource snapshot for quick review.`)}
      ${resourceCard({
        employeeName: data.employeeName,
        employeeRole: data.employeeRole,
        avatarUrl: data.employeeAvatarUrl,
        toProject: data.projectName,
        requestedBy: data.requestedBy,
        committedHours: data.committedHours,
        reason: data.reason,
      })}
      ${bodyCopy("Approve if the allocation looks good, or reject if it needs a closer look first. ✨")}
    `,
    actionButtonsHtml: actionButtons(data.approveUrl, data.rejectUrl),
    dashboardUrl: data.dashboardUrl,
  });
}

export function deallocateProjectRequestEmail(data: {
  employeeName: string;
  employeeRole?: string;
  employeeAvatarUrl?: string;
  projectName: string;
  requestedBy: string;
  reason: string;
  approveUrl: string;
  rejectUrl: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "Project de-allocation request ready for review",
    eyebrow: "Operations review",
    bodyHtml: `
      ${bodyCopy(`Hello Operations Team ⚙️\n\nA manager has requested to remove a team member from a project in PLS. The summary below will help you review it quickly.`)}
      ${resourceCard({
        employeeName: data.employeeName,
        employeeRole: data.employeeRole,
        avatarUrl: data.employeeAvatarUrl,
        fromProject: data.projectName,
        requestedBy: data.requestedBy,
        reason: data.reason,
      })}
      ${bodyCopy("You can make the call right from this email using the action buttons below.")}
    `,
    actionButtonsHtml: actionButtons(data.approveUrl, data.rejectUrl),
    dashboardUrl: data.dashboardUrl,
  });
}

export function shiftProjectToMeRequestEmail(data: {
  projectName: string;
  requestedBy: string;
  reason: string;
  approveUrl: string;
  rejectUrl: string;
  dashboardUrl: string;
}) {
  return wrapConfiguredEmail({
    title: "Project ownership transfer request",
    eyebrow: "Operations review",
    bodyHtml: `
      ${bodyCopy(`Hello Operations Team 🔄\n\nA project ownership transfer has been requested in PLS and is now ready for your review.`)}
      ${card(infoTable([{ label: "Project", value: escapeHtml(data.projectName) }, { label: "Requested By", value: escapeHtml(data.requestedBy) }, { label: "Reason", value: nl2br(data.reason) }]))}
      ${bodyCopy("Approve if ownership should move forward, or reject if more clarity is needed first.")}
    `,
    actionButtonsHtml: actionButtons(data.approveUrl, data.rejectUrl),
    dashboardUrl: data.dashboardUrl,
  });
}

export function employeeCredentialsEmail(data: {
  employeeName: string;
  email: string;
  tempPassword: string;
  loginUrl: string;
}) {
  return wrapConfiguredEmail({
    title: `Welcome to PLS, ${data.employeeName}!`,
    eyebrow: "Getting started",
    bodyHtml: `
      ${bodyCopy(`Dear ${data.employeeName} ✨\n\nWelcome aboard — your PLS account is ready, and we’re excited to have you with us.`)}
      ${card(infoTable([{ label: "Email", value: escapeHtml(data.email) }, { label: "Temporary Password", value: escapeHtml(data.tempPassword) }]))}
      ${banner("<p style=\"margin:0;font-size:14px;font-weight:700;\">🔐 Please change your password after your first login to keep your account secure.</p>", "warning")}
      ${bodyCopy("Wishing you a brilliant start and a smooth journey ahead with the team. 💙")}
      ${primaryButton(data.loginUrl, "Log in to PLS")}
    `,
  });
}

export function actionResultPage(data: {
  success: boolean;
  action: string;
  entityType: string;
  message?: string;
}) {
  const title = data.success ? "Action completed" : "Action failed";
  const tone = data.success ? "success" : "danger";
  return `<!DOCTYPE html>
  <html>
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${escapeHtml(title)}</title>
    </head>
    <body style="margin:0;padding:24px;min-height:100vh;display:flex;align-items:center;justify-content:center;background:${BRAND.colors.canvas};font-family:Inter,Segoe UI,Arial,sans-serif;">
      <div style="max-width:480px;background:${BRAND.colors.white};border-radius:24px;border:1px solid ${BRAND.colors.border};box-shadow:0 20px 50px rgba(15,23,42,.08);overflow:hidden;">
        <div style="padding:28px;background:linear-gradient(135deg, ${BRAND.colors.primary} 0%, ${BRAND.colors.accent} 100%);text-align:center;">
          <img src="${BRAND.logoUrl}" alt="PLS" style="height:48px;max-width:170px;object-fit:contain;margin:0 auto 14px;display:block;" />
          <h1 style="margin:0;font-size:28px;line-height:1.25;color:${BRAND.colors.white};">${escapeHtml(title)}</h1>
        </div>
        <div style="padding:28px;text-align:center;">
          ${banner(`<p style="margin:0;font-size:15px;font-weight:700;">${escapeHtml(data.entityType)}</p><p style="margin:8px 0 0 0;font-size:14px;line-height:1.7;">${escapeHtml(data.message || `The ${data.entityType} has been ${data.action}d successfully.`)}</p>`, tone === "success" ? "success" : "danger")}
          ${primaryButton(BRAND.dashboardUrl, "Open PLS")}
        </div>
      </div>
    </body>
  </html>`;
}
