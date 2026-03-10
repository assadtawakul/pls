import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, password, first_name, last_name, organization_id, employee_id } = await req.json();

    if (!email || !password || !organization_id || !employee_id) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: email, password, organization_id, employee_id" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Create auth user
    let userId: string;

    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        first_name: first_name || "",
        last_name: last_name || "",
      },
    });

    if (authError) {
      // If user already exists, look up their ID and reuse it
      if (authError.message?.toLowerCase().includes("already been registered") ||
          authError.message?.toLowerCase().includes("email_exists") ||
          (authError as any).code === "email_exists") {
        console.log("Auth user already exists for email, looking up existing user:", email);
        const { data: listData, error: listError } = await supabase.auth.admin.listUsers();
        if (listError) {
          console.error("Error listing users:", listError);
          return new Response(
            JSON.stringify({ error: "Failed to look up existing auth user" }),
            { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }
        const existingUser = listData.users.find((u: any) => u.email === email);
        if (!existingUser) {
          return new Response(
            JSON.stringify({ error: "Auth user reported as existing but could not be found" }),
            { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
          );
        }
        userId = existingUser.id;
        console.log("Found existing auth user:", userId);
      } else {
        console.error("Auth user creation error:", authError);
        return new Response(
          JSON.stringify({ error: authError.message }),
          { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    } else {
      userId = authData.user.id;
    }

    // Update employee record with user_id
    const { error: empError } = await supabase
      .from("employees")
      .update({ user_id: userId })
      .eq("id", employee_id);

    if (empError) {
      console.error("Employee update error:", empError);
    }

    // Upsert organization_members record (may already exist for re-activated employees)
    const { error: memberError } = await supabase
      .from("organization_members")
      .upsert({
        user_id: userId,
        organization_id,
        role: "member",
      }, { onConflict: "user_id,organization_id" });

    if (memberError) {
      console.error("Organization member creation error:", memberError);
    }

    return new Response(
      JSON.stringify({ success: true, user_id: userId }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error) {
    console.error("Create employee account error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
