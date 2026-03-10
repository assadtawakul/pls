import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { to } = await req.json();
    const recipient = to || "assad.tawakul@purelogics.net";

    const AWS_SES_ACCESS_KEY = Deno.env.get("AWS_SES_ACCESS_KEY") || "";
    const AWS_SES_SECRET_KEY = Deno.env.get("AWS_SES_SECRET_KEY") || "";
    const AWS_SES_REGION = Deno.env.get("AWS_SES_REGION") || "us-west-2";
    const SMTP_FROM_EMAIL = Deno.env.get("SMTP_FROM_EMAIL") || "pls@purelogics.net";

    console.log("=== SES TEST ===");
    console.log("Region:", AWS_SES_REGION);
    console.log("Access Key prefix:", AWS_SES_ACCESS_KEY.substring(0, 8) + "...");
    console.log("Sender:", SMTP_FROM_EMAIL);
    console.log("Recipient:", recipient);

    if (!AWS_SES_ACCESS_KEY || !AWS_SES_SECRET_KEY) {
      return new Response(JSON.stringify({
        success: false,
        error: "AWS SES credentials not configured",
        details: { hasAccessKey: !!AWS_SES_ACCESS_KEY, hasSecretKey: !!AWS_SES_SECRET_KEY }
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const host = `email.${AWS_SES_REGION}.amazonaws.com`;
    const url = `https://${host}/v2/email/outbound-emails`;
    const service = "ses";

    const htmlContent = `
    <html><body style="font-family: sans-serif; padding: 40px; background: #f9fafb;">
      <div style="max-width: 500px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #002157, #0fd76a); padding: 24px; text-align: center;">
          <h1 style="color: white; margin: 0;">✅ SES Test Successful</h1>
        </div>
        <div style="padding: 24px;">
          <p>This is a test email sent via <strong>AWS SES HTTP API</strong> with Signature V4 signing.</p>
          <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
          <p><strong>Region:</strong> ${AWS_SES_REGION}</p>
          <p><strong>Sender:</strong> ${SMTP_FROM_EMAIL}</p>
          <p style="color: #6b7280; font-size: 13px;">If you received this, the integration is working correctly.</p>
        </div>
      </div>
    </body></html>`;

    const body = JSON.stringify({
      Content: {
        Simple: {
          Subject: { Data: "PLS - AWS SES Integration Test", Charset: "UTF-8" },
          Body: { Html: { Data: htmlContent, Charset: "UTF-8" } },
        },
      },
      Destination: { ToAddresses: [recipient] },
      FromEmailAddress: `PLS <${SMTP_FROM_EMAIL}>`,
    });

    const now = new Date();
    const iso = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const amzDate = iso;
    const dateStamp = iso.substring(0, 8);
    const payloadHash = await sha256Hex(body);
    const credentialScope = `${dateStamp}/${AWS_SES_REGION}/${service}/aws4_request`;

    const canonicalHeaders = `content-type:application/json\nhost:${host}\nx-amz-date:${amzDate}\n`;
    const signedHeaders = "content-type;host;x-amz-date";
    const canonicalRequest = [
      "POST", "/v2/email/outbound-emails", "", canonicalHeaders, signedHeaders, payloadHash,
    ].join("\n");

    const canonicalRequestHash = await sha256Hex(canonicalRequest);
    const stringToSign = ["AWS4-HMAC-SHA256", amzDate, credentialScope, canonicalRequestHash].join("\n");

    const signingKey = await getSignatureKey(AWS_SES_SECRET_KEY, dateStamp, AWS_SES_REGION, service);
    const signatureBuffer = await hmacSha256(signingKey, stringToSign);
    const signature = Array.from(new Uint8Array(signatureBuffer)).map(b => b.toString(16).padStart(2, "0")).join("");

    const authHeader = `AWS4-HMAC-SHA256 Credential=${AWS_SES_ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    console.log("Sending request to:", url);

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Amz-Date": amzDate,
        Authorization: authHeader,
      },
      body,
    });

    const responseBody = await res.text();
    console.log("SES Response status:", res.status);
    console.log("SES Response body:", responseBody);

    if (!res.ok) {
      return new Response(JSON.stringify({
        success: false,
        error: `AWS SES returned ${res.status}`,
        sesResponse: responseBody,
        debug: { region: AWS_SES_REGION, host, sender: SMTP_FROM_EMAIL, recipient }
      }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const result = JSON.parse(responseBody);

    return new Response(JSON.stringify({
      success: true,
      messageId: result.MessageId,
      recipient,
      provider: "AWS SES",
      region: AWS_SES_REGION,
      timestamp: new Date().toISOString(),
    }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  } catch (error) {
    console.error("Test error:", error);
    return new Response(JSON.stringify({
      success: false,
      error: error.message,
      stack: error.stack,
    }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
