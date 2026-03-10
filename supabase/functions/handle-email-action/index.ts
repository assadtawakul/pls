import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { validateActionToken } from "../_shared/email-service.ts";
import { approveProjectCreationRequest } from "../_shared/project-request-approval.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const APP_BASE_URL = (Deno.env.get("APP_BASE_URL") || Deno.env.get("DASHBOARD_URL") || "https://plspro.lovable.app").replace(/\/+$/, "");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const jsonHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  ...corsHeaders,
};

type EmailAction = "approve" | "reject";

function jsonResponse(payload: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: jsonHeaders });
}

function isEmailAction(value: string | null | undefined): value is EmailAction {
  return value === "approve" || value === "reject";
}

function normalizeDashboardPath(entityType?: string) {
  switch (entityType) {
    case "project_creation_request":
      return "/director/ops/project-requests";
    case "resource_shift_request":
      return "/director/ops/resource-shift-requests";
    case "credential_request":
      return "/director/ops/credential-request";
    case "allocate_project_request":
    case "deallocate_project_request":
    case "shift_project_to_me_request":
      return "/director/ops/manage-projects";
    case "leave_request":
    case "wfh_request":
    case "half_day_request":
    case "time_change_request":
      return "/director/team-requests";
    default:
      return "/";
  }
}

async function extractTokenAndAction(req: Request, url: URL): Promise<{ token: string | null; action: EmailAction | null }> {
  let token = url.searchParams.get("token");
  let action = isEmailAction(url.searchParams.get("action")) ? (url.searchParams.get("action") as EmailAction) : null;

  if (req.method !== "GET") {
    try {
      const body = await req.json();
      if (!token && typeof body?.token === "string") token = body.token;
      if (!action && isEmailAction(body?.action)) action = body.action;
    } catch {
      // no-op: body may be empty
    }
  }

  return { token, action };
}

async function updatePendingStatus(
  supabase: ReturnType<typeof createClient>,
  table: string,
  entityId: string,
  updates: Record<string, unknown>,
): Promise<{ success: boolean; error?: string }> {
  const { data, error } = await supabase
    .from(table)
    .update(updates)
    .eq("id", entityId)
    .eq("status", "pending")
    .select("id");

  if (error) return { success: false, error: error.message };
  if (!data?.length) return { success: false, error: "This request has already been processed." };

  return { success: true };
}

async function finalizeEntityTokens(
  supabase: ReturnType<typeof createClient>,
  args: { tokenId: string; entityType: string; entityId: string; action: EmailAction },
): Promise<{ success: boolean; error?: string }> {
  const now = new Date().toISOString();

  const { data: consumed, error: consumeError } = await supabase
    .from("email_action_tokens")
    .update({ used_at: now, processed_action: args.action, processed_at: now })
    .eq("id", args.tokenId)
    .is("used_at", null)
    .select("id");

  if (consumeError) return { success: false, error: consumeError.message };
  if (!consumed?.length) return { success: false, error: "This email link has already been used." };

  const { error: siblingError } = await supabase
    .from("email_action_tokens")
    .update({ used_at: now, processed_action: args.action, processed_at: now })
    .eq("entity_type", args.entityType)
    .eq("entity_id", args.entityId)
    .is("used_at", null);

  if (siblingError) {
    console.error("Sibling token invalidation error:", siblingError);
  }

  return { success: true };
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const { token, action } = await extractTokenAndAction(req, url);

    if (req.method === "GET") {
      const appActionUrl = token && action
        ? `${APP_BASE_URL}/email-action?token=${encodeURIComponent(token)}&action=${encodeURIComponent(action)}`
        : `${APP_BASE_URL}/email-action`;

      return Response.redirect(appActionUrl, 302);
    }

    if (req.method !== "POST") {
      return jsonResponse({ success: false, message: "Method not allowed." }, 405);
    }

    if (!token || !action) {
      return jsonResponse({ success: false, message: "Missing token or action parameter." });
    }

    const tokenResult = await validateActionToken(token);
    if (!tokenResult.valid || !tokenResult.tokenId || !tokenResult.entityType || !tokenResult.entityId || !tokenResult.actionType) {
      return jsonResponse({ success: false, message: tokenResult.error || "Invalid or expired token." });
    }

    if (tokenResult.actionType !== action) {
      return jsonResponse({ success: false, message: "Action mismatch. Please use the correct email button." });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const now = new Date().toISOString();
    const entityType = tokenResult.entityType;
    const entityId = tokenResult.entityId;
    const dashboardUrl = `${APP_BASE_URL}${normalizeDashboardPath(entityType)}`;
    const newStatus = action === "approve" ? "approved" : "rejected";

    let processingError: string | null = null;

    switch (entityType) {
      case "leave_request":
      case "wfh_request":
      case "half_day_request":
      case "time_change_request": {
        const result = await updatePendingStatus(supabase, "requests", entityId, {
          status: newStatus,
          reviewed_at: now,
          updated_at: now,
        });
        processingError = result.success ? null : result.error || "Failed to process request.";
        break;
      }

      case "resource_shift_request": {
        const updates = action === "approve"
          ? { status: newStatus, approved_at: now, updated_at: now }
          : { status: newStatus, updated_at: now };
        const result = await updatePendingStatus(supabase, "resource_shift_requests", entityId, updates);
        processingError = result.success ? null : result.error || "Failed to process resource shift request.";
        break;
      }

      case "credential_request": {
        const result = await updatePendingStatus(supabase, "credential_requests", entityId, {
          status: newStatus,
          reviewed_at: now,
          updated_at: now,
        });
        processingError = result.success ? null : result.error || "Failed to process credential request.";
        break;
      }

      case "project_creation_request": {
        if (action === "approve") {
          const result = await approveProjectCreationRequest(supabase, { requestId: entityId });
          processingError = result.success ? null : String(result.body.error || "Failed to approve project creation request");
        } else {
          const result = await updatePendingStatus(supabase, "project_creation_requests", entityId, {
            status: newStatus,
            reviewed_at: now,
            updated_at: now,
          });
          processingError = result.success ? null : result.error || "Failed to reject project creation request.";
        }
        break;
      }

      case "allocate_project_request":
      case "deallocate_project_request":
      case "shift_project_to_me_request": {
        const result = await updatePendingStatus(supabase, "resource_requests", entityId, {
          status: newStatus,
          updated_at: now,
        });
        processingError = result.success ? null : result.error || "Failed to process project assignment request.";
        break;
      }

      default:
        return jsonResponse({ success: false, message: `Unknown entity type: ${entityType}`, dashboardUrl });
    }

    if (processingError) {
      return jsonResponse({ success: false, message: processingError, dashboardUrl, entityType, action });
    }

    const finalizeResult = await finalizeEntityTokens(supabase, {
      tokenId: tokenResult.tokenId,
      entityType,
      entityId,
      action,
    });

    if (!finalizeResult.success) {
      return jsonResponse({
        success: false,
        message: "The request was processed, but this link could not be finalized safely. Please verify in the dashboard.",
        details: finalizeResult.error,
        dashboardUrl,
      });
    }

    return jsonResponse({
      success: true,
      message: `The request has been ${newStatus} successfully.`,
      dashboardUrl,
      entityType,
      action,
    });
  } catch (error) {
    console.error("Handle email action error:", error);
    return jsonResponse({
      success: false,
      message: "An unexpected error occurred. Please open the request in your dashboard.",
    }, 500);
  }
});
