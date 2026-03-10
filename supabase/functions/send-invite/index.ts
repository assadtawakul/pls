import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { sendEmail } from "../_shared/email-service.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InviteRequest {
  email: string;
  organizationId: string;
  organizationName: string;
  inviterName: string;
  role: string;
  departmentLeader?: string;
}

serve(async (req) => {
  console.log("=== send-invite function called ===");
  console.log("Method:", req.method);
  
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    console.log("Handling OPTIONS preflight");
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.text();
    console.log("Request body:", body);
    
    const { email, organizationId, organizationName, inviterName, role, departmentLeader }: InviteRequest = JSON.parse(body);

    console.log(`Sending invite to: ${email}`);
    console.log(`Organization: ${organizationName} (${organizationId})`);
    console.log(`Inviter: ${inviterName}`);
    console.log(`Role: ${role}`);
    console.log(`Department Leader: ${departmentLeader || 'none'}`);

    // Generate invite link
    const baseUrl = req.headers.get("origin") || "https://plspro.lovable.app";
    const inviteLink = `${baseUrl}/signup?org=${organizationId}&role=${role}`;
    
    console.log("Invite link:", inviteLink);

    const roleLabel = departmentLeader 
      ? `${departmentLeader.toUpperCase()} Department Leader` 
      : role;

    const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f9fafb; margin: 0; padding: 40px 20px;">
        <div style="max-width: 560px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
          <div style="background: linear-gradient(135deg, #002157 0%, #0fd76a 100%); padding: 32px; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">You're Invited!</h1>
          </div>
          <div style="padding: 32px;">
            <p style="color: #374151; font-size: 16px; line-height: 24px; margin: 0 0 16px;">
              Hi there,
            </p>
            <p style="color: #374151; font-size: 16px; line-height: 24px; margin: 0 0 16px;">
              <strong>${inviterName}</strong> has invited you to join <strong>${organizationName}</strong> on PLS as a <strong>${roleLabel}</strong>.
            </p>
            <p style="color: #374151; font-size: 16px; line-height: 24px; margin: 0 0 24px;">
              PLS is a complete productivity suite for managing attendance, projects, teams, and performance.
            </p>
            <div style="text-align: center; margin: 32px 0;">
              <a href="${inviteLink}" style="display: inline-block; background-color: #0fd76a; color: #002157; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                Accept Invitation
              </a>
            </div>
            <p style="color: #6b7280; font-size: 14px; line-height: 20px; margin: 0;">
              Or copy and paste this link in your browser:
            </p>
            <p style="color: #0fd76a; font-size: 14px; word-break: break-all; margin: 8px 0 0;">
              ${inviteLink}
            </p>
          </div>
          <div style="background: #f9fafb; padding: 24px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              © 2024 PLS by PureLogics. All rights reserved.
            </p>
          </div>
        </div>
      </body>
    </html>
    `;

    // Send email using shared SMTP service
    console.log("Sending invite email via SMTP...");
    
    const result = await sendEmail({
      to: email,
      subject: `You're invited to join ${organizationName} on PLS`,
      html: htmlContent,
      organizationId,
      notificationType: "invite",
    });

    if (!result.success) {
      throw new Error(result.error || "Failed to send email");
    }

    console.log("Invite email sent successfully!");

    return new Response(JSON.stringify({ success: true, message: "Invite email sent" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("Error in send-invite function:", error);
    console.error("Error message:", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
