import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { employee_id, device_index } = await req.json();

    if (!employee_id || device_index === undefined) {
      return new Response(
        JSON.stringify({ error: "employee_id and device_index are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const deviceUtilityUrl = Deno.env.get("DEVICE_UTILITY_URL");

    if (!deviceUtilityUrl) {
      return new Response(
        JSON.stringify({ error: "DEVICE_UTILITY_URL secret not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Look up the employee
    const { data: employee, error: empError } = await supabase
      .from("employees")
      .select("id, biometric_id, first_name, last_name, status")
      .eq("id", employee_id)
      .single();

    if (empError || !employee) {
      return new Response(
        JSON.stringify({ error: "Employee not found", details: empError?.message }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!employee.biometric_id) {
      return new Response(
        JSON.stringify({ error: "Employee has no biometric_id assigned" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = parseInt(employee.biometric_id, 10);
    if (isNaN(userId)) {
      return new Response(
        JSON.stringify({ error: "Invalid biometric_id format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const fullName = `${employee.first_name} ${employee.last_name}`;

    // Call device utility API
    const registerUrl = `${deviceUtilityUrl.replace(/\/+$/, '')}/api/register-user`;
    console.log(`Calling device utility: ${registerUrl} for user ${userId} (${fullName}) on device ${device_index}`);

    const deviceResponse = await fetch(registerUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId,
        name: fullName,
        device_index: device_index,
      }),
    });

    const deviceResult = await deviceResponse.text();
    let deviceJson: any;
    try {
      deviceJson = JSON.parse(deviceResult);
    } catch {
      deviceJson = { raw: deviceResult };
    }

    if (!deviceResponse.ok) {
      return new Response(
        JSON.stringify({ error: "Device registration failed", status: deviceResponse.status, details: deviceJson }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Mark employee as biometric_registered, only change status if pending_biometric
    const updates: Record<string, any> = { biometric_registered: true };
    if (employee.status === 'pending_biometric') {
      updates.status = 'inactive';
    }
    const { error: updateError } = await supabase
      .from("employees")
      .update(updates)
      .eq("id", employee_id);

    if (updateError) {
      console.error("Failed to update biometric_registered:", updateError);
    }

    return new Response(
      JSON.stringify({ success: true, message: "Biometric registration successful", device_response: deviceJson }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("register-biometric-user error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
