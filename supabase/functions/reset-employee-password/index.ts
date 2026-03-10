import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { employee_id, new_password } = await req.json();

    if (!employee_id || !new_password) {
      return new Response(
        JSON.stringify({ error: "employee_id and new_password are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (new_password.length < 8) {
      return new Response(
        JSON.stringify({ error: "Password must be at least 8 characters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate the caller is HR/Ops using their JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Create client with caller's JWT to verify identity
    const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: claimsData, error: claimsError } = await callerClient.auth.getClaims(
      authHeader.replace("Bearer ", "")
    );
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const callerId = claimsData.claims.sub;

    // Verify caller is HR/Ops member or org admin
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: callerEmployee } = await adminClient
      .from("employees")
      .select("department, organization_id")
      .eq("user_id", callerId)
      .eq("status", "active")
      .maybeSingle();

    if (!callerEmployee || !["hr", "ops"].includes(callerEmployee.department)) {
      // Check if org admin
      const { data: orgMember } = await adminClient
        .from("organization_members")
        .select("role")
        .eq("user_id", callerId)
        .maybeSingle();

      if (!orgMember || !["owner", "admin"].includes(orgMember.role)) {
        return new Response(
          JSON.stringify({ error: "Only HR, Ops members, or org admins can reset passwords" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Get the target employee's user_id
    const { data: targetEmployee, error: targetError } = await adminClient
      .from("employees")
      .select("user_id")
      .eq("id", employee_id)
      .maybeSingle();

    if (targetError || !targetEmployee?.user_id) {
      return new Response(
        JSON.stringify({ error: "Employee not found or has no auth account" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Reset the password using admin API
    const { error: updateError } = await adminClient.auth.admin.updateUserById(
      targetEmployee.user_id,
      { password: new_password }
    );

    if (updateError) {
      return new Response(
        JSON.stringify({ error: updateError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, message: "Password reset successfully" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
