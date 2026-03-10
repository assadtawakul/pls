import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

export interface EmailConfig {
  to: string | string[];
  subject: string;
  html: string;
  organizationId?: string;
  recipientId?: string;
  notificationType?: string;
  metadata?: Record<string, unknown>;
}

export interface ActionTokenConfig {
  actionType: 'approve' | 'reject';
  entityType: string;
  entityId: string;
  createdBy?: string;
  expiresInDays?: number;
}

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") || "";
const SMTP_FROM_EMAIL = Deno.env.get("SMTP_FROM_EMAIL") || "pls@purelogics.net";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

// AWS SES credentials
const AWS_SES_ACCESS_KEY = Deno.env.get("AWS_SES_ACCESS_KEY") || "";
const AWS_SES_SECRET_KEY = Deno.env.get("AWS_SES_SECRET_KEY") || "";
const AWS_SES_REGION = Deno.env.get("AWS_SES_REGION") || "us-west-2";

function getSupabaseClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
}

// ─── AWS Signature V4 Helpers ───────────────────────────────────────────────

const encoder = new TextEncoder();

async function hmacSha256(key: ArrayBuffer, message: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  return crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(message));
}

async function sha256Hex(data: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(data));
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function getSignatureKey(
  secretKey: string, dateStamp: string, region: string, service: string
): Promise<ArrayBuffer> {
  const kDate = await hmacSha256(encoder.encode("AWS4" + secretKey).buffer, dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  return hmacSha256(kService, "aws4_request");
}

function toAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return { amzDate: iso, dateStamp: iso.substring(0, 8) };
}

// ─── AWS SES v2 Send ────────────────────────────────────────────────────────

async function sendViaSES(to: string[], subject: string, html: string): Promise<void> {
  if (!AWS_SES_ACCESS_KEY || !AWS_SES_SECRET_KEY) {
    throw new Error("AWS SES credentials not configured");
  }

  const host = `email.${AWS_SES_REGION}.amazonaws.com`;
  const url = `https://${host}/v2/email/outbound-emails`;
  const method = "POST";
  const service = "ses";

  const body = JSON.stringify({
    Content: {
      Simple: {
        Subject: { Data: subject, Charset: "UTF-8" },
        Body: { Html: { Data: html, Charset: "UTF-8" } },
      },
    },
    Destination: { ToAddresses: to },
    FromEmailAddress: `PLS <${SMTP_FROM_EMAIL}>`,
  });

  const now = new Date();
  const { amzDate, dateStamp } = toAmzDate(now);
  const payloadHash = await sha256Hex(body);
  const credentialScope = `${dateStamp}/${AWS_SES_REGION}/${service}/aws4_request`;

  // Canonical request
  const canonicalHeaders =
    `content-type:application/json\nhost:${host}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "content-type;host;x-amz-date";
  const canonicalRequest = [
    method,
    "/v2/email/outbound-emails",
    "", // no query string
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const canonicalRequestHash = await sha256Hex(canonicalRequest);

  // String to sign
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    canonicalRequestHash,
  ].join("\n");

  // Signature
  const signingKey = await getSignatureKey(AWS_SES_SECRET_KEY, dateStamp, AWS_SES_REGION, service);
  const signatureBuffer = await hmacSha256(signingKey, stringToSign);
  const signature = Array.from(new Uint8Array(signatureBuffer))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");

  const authHeader =
    `AWS4-HMAC-SHA256 Credential=${AWS_SES_ACCESS_KEY}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Amz-Date": amzDate,
      Authorization: authHeader,
    },
    body,
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`AWS SES error (${res.status}): ${errorBody}`);
  }

  const result = await res.json();
  console.log("AWS SES send success, messageId:", result.MessageId);
}

// ─── Resend Fallback ────────────────────────────────────────────────────────

async function sendViaResend(to: string[], subject: string, html: string): Promise<void> {
  if (!RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY not configured");
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `PLS <${SMTP_FROM_EMAIL}>`,
      to,
      subject,
      html,
    }),
  });

  if (!res.ok) {
    const errorBody = await res.text();
    throw new Error(`Resend API error (${res.status}): ${errorBody}`);
  }

  const result = await res.json();
  console.log("Resend send success, id:", result.id);
}

// ─── Main Send (SES → Resend fallback) ──────────────────────────────────────

export async function sendEmail(config: EmailConfig): Promise<{ success: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  const recipients = Array.isArray(config.to) ? config.to : [config.to];
  
  const validRecipients = recipients.filter(email => email && email.includes('@'));
  
  if (validRecipients.length === 0) {
    console.error("No valid recipients provided");
    return { success: false, error: "No valid recipients" };
  }

  try {
    let provider = "ses";
    try {
      await sendViaSES(validRecipients, config.subject, config.html);
      console.log("Email sent successfully via AWS SES");
    } catch (sesError) {
      console.warn("SES failed, falling back to Resend:", sesError instanceof Error ? sesError.message : sesError);
      provider = "resend";
      await sendViaResend(validRecipients, config.subject, config.html);
      console.log("Email sent successfully via Resend (fallback)");
    }

    if (config.organizationId) {
      for (const recipient of validRecipients) {
        await supabase.from("email_notifications_log").insert({
          organization_id: config.organizationId,
          recipient_email: recipient,
          recipient_id: config.recipientId || null,
          notification_type: config.notificationType || "general",
          subject: config.subject,
          status: "sent",
          sent_at: new Date().toISOString(),
          metadata: { ...(config.metadata || {}), provider },
        });
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Email send exception (all providers failed):", error);
    
    if (config.organizationId) {
      for (const recipient of validRecipients) {
        await supabase.from("email_notifications_log").insert({
          organization_id: config.organizationId,
          recipient_email: recipient,
          recipient_id: config.recipientId || null,
          notification_type: config.notificationType || "general",
          subject: config.subject,
          status: "failed",
          error_message: error instanceof Error ? error.message : "Unknown error",
          metadata: config.metadata || null,
        });
      }
    }
    
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" };
  }
}

export async function generateActionToken(config: ActionTokenConfig): Promise<string> {
  const supabase = getSupabaseClient();
  
  const tokenBytes = new Uint8Array(32);
  crypto.getRandomValues(tokenBytes);
  const token = Array.from(tokenBytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + (config.expiresInDays || 7));
  
  const { error } = await supabase.from("email_action_tokens").insert({
    token,
    action_type: config.actionType,
    entity_type: config.entityType,
    entity_id: config.entityId,
    created_by: config.createdBy || null,
    expires_at: expiresAt.toISOString(),
  });
  
  if (error) {
    console.error("Token generation error:", error);
    throw new Error("Failed to generate action token");
  }
  
  return token;
}

function resolveEmailActionBaseUrl(baseUrl: string): string {
  const normalizedBase = (baseUrl || "").replace(/\/+$/, "");
  const envAppUrl = (Deno.env.get("APP_BASE_URL") || Deno.env.get("DASHBOARD_URL") || "https://plspro.lovable.app").replace(/\/+$/, "");

  if (!normalizedBase) return envAppUrl;

  // If caller accidentally passes Supabase API URL, force app URL for email links.
  if (normalizedBase.includes("supabase.co") || normalizedBase.includes("supabase.in") || normalizedBase.includes("supabase")) {
    return envAppUrl;
  }

  return normalizedBase;
}

export function generateActionUrl(
  baseUrl: string,
  token: string,
  action: 'approve' | 'reject'
): string {
  const appBaseUrl = resolveEmailActionBaseUrl(baseUrl);
  return `${appBaseUrl}/email-action?token=${token}&action=${action}`;
}

export async function validateActionToken(token: string): Promise<{
  valid: boolean;
  tokenId?: string;
  actionType?: string;
  entityType?: string;
  entityId?: string;
  error?: string;
}> {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from("email_action_tokens")
    .select("id, action_type, entity_type, entity_id, expires_at, used_at")
    .eq("token", token)
    .maybeSingle();

  if (error || !data) {
    return { valid: false, error: "Token not found" };
  }

  if (data.used_at) {
    return { valid: false, error: "Token has already been used" };
  }

  if (new Date(data.expires_at) < new Date()) {
    return { valid: false, error: "Token has expired" };
  }

  return {
    valid: true,
    tokenId: data.id,
    actionType: data.action_type,
    entityType: data.entity_type,
    entityId: data.entity_id,
  };
}

export async function consumeActionToken(tokenId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from("email_action_tokens")
    .update({ used_at: new Date().toISOString() })
    .eq("id", tokenId)
    .is("used_at", null)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { success: false, error: error?.message || "Token has already been used" };
  }

  return { success: true };
}

export async function validateAndConsumeToken(token: string): Promise<{
  valid: boolean;
  actionType?: string;
  entityType?: string;
  entityId?: string;
  error?: string;
}> {
  const tokenResult = await validateActionToken(token);

  if (!tokenResult.valid || !tokenResult.tokenId) {
    return {
      valid: false,
      error: tokenResult.error,
    };
  }

  const consumeResult = await consumeActionToken(tokenResult.tokenId);
  if (!consumeResult.success) {
    return {
      valid: false,
      error: consumeResult.error || "Token has already been used",
    };
  }

  return {
    valid: true,
    actionType: tokenResult.actionType,
    entityType: tokenResult.entityType,
    entityId: tokenResult.entityId,
  };
}
