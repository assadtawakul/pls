import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PureLogicsAccount {
  email: string;
  firstName: string;
  lastName: string;
  department: "ops" | "hr" | "finance" | "accounts";
  employeeRole: "professional" | "project_manager" | "engagement_manager";
  orgRole: "owner" | "admin" | "member";
  employeeCode: string;
  designation: string;
  isDepartmentLeader?: boolean;
  leaderDepartment?: "ops" | "hr";
}

// 9 PureLogics test accounts
const PURELOGICS_ACCOUNTS: PureLogicsAccount[] = [
  // Director (Owner - goes to Director panel)
  {
    email: "finance@purelogics.net",
    firstName: "Finance",
    lastName: "Director",
    department: "finance",
    employeeRole: "engagement_manager",
    orgRole: "owner",
    employeeCode: "PLS-DIR-001",
    designation: "Director",
  },
  // Ops Head (Leader)
  {
    email: "operations@purelogics.net",
    firstName: "Operations",
    lastName: "Head",
    department: "ops",
    employeeRole: "engagement_manager",
    orgRole: "member",
    employeeCode: "PLS-OPS-001",
    designation: "Operations Head",
    isDepartmentLeader: true,
    leaderDepartment: "ops",
  },
  // HR Head (Leader)
  {
    email: "hr@purelogics.net",
    firstName: "HR",
    lastName: "Head",
    department: "hr",
    employeeRole: "engagement_manager",
    orgRole: "member",
    employeeCode: "PLS-HR-001",
    designation: "HR Head",
    isDepartmentLeader: true,
    leaderDepartment: "hr",
  },
  // Engagement Manager
  {
    email: "jahangir.naeem@purelogics.net",
    firstName: "Jahangir",
    lastName: "Naeem",
    department: "ops",
    employeeRole: "engagement_manager",
    orgRole: "member",
    employeeCode: "PLS-EM-001",
    designation: "Engagement Manager",
  },
  // Project Manager
  {
    email: "daniyal.hassan@purelogics.net",
    firstName: "Daniyal",
    lastName: "Hassan",
    department: "ops",
    employeeRole: "project_manager",
    orgRole: "member",
    employeeCode: "PLS-PM-001",
    designation: "Project Manager",
  },
  // Professionals
  {
    email: "shaheer.shahid@purelogics.com",
    firstName: "Shaheer",
    lastName: "Shahid",
    department: "ops",
    employeeRole: "professional",
    orgRole: "member",
    employeeCode: "PLS-PRO-001",
    designation: "Software Engineer",
  },
  {
    email: "ali.hassan@purelogics.net",
    firstName: "Ali",
    lastName: "Hassan",
    department: "ops",
    employeeRole: "professional",
    orgRole: "member",
    employeeCode: "PLS-PRO-002",
    designation: "Software Engineer",
  },
  {
    email: "maryam.wadood@purelogics.net",
    firstName: "Maryam",
    lastName: "Wadood",
    department: "ops",
    employeeRole: "professional",
    orgRole: "member",
    employeeCode: "PLS-PRO-003",
    designation: "Software Engineer",
  },
  {
    email: "asif.ali@purelogics.net",
    firstName: "Asif",
    lastName: "Ali",
    department: "ops",
    employeeRole: "professional",
    orgRole: "member",
    employeeCode: "PLS-PRO-004",
    designation: "Software Engineer",
  },
];

const DEFAULT_PASSWORD = "PLS@2025!";

const DEFAULT_DEPARTMENTS = [
  { name: "Operations", code: "ops", description: "Operations Department" },
  { name: "Human Resources", code: "hr", description: "Human Resources Department" },
  { name: "Finance", code: "finance", description: "Finance Department" },
  { name: "Accounts", code: "accounts", description: "Accounts Department" },
  { name: "Engineering", code: "engineering", description: "Engineering Department" },
  { name: "Admin", code: "admin", description: "Administration Department" },
];

// Tables to clean in order (child tables first, respecting foreign key constraints)
const TABLES_TO_CLEAN = [
  // Deep child tables first
  "helpdesk_responses",
  "daily_report_items",
  "employee_feedback_kpi_ratings",
  
  // Employee-related child tables
  "helpdesk_tickets",
  "daily_reports",
  "attendance",
  "activity_feed",
  "offboarding_requests",
  "incidents",
  "requests",
  "employee_change_requests",
  "employee_documents",
  "employee_assets",
  "employee_perks",
  "employee_skills",
  "employee_tech_stack",
  "employee_daily_tags",
  "employee_tags",
  "employee_onboarding",
  "employee_monthly_feedback",
  "employee_feedback_requests",
  "employee_education",
  "employee_career_history",
  "employee_personal_info",
  "employee_professional_info",
  "employee_account_closing",
  "credential_requests",
  "hr_credential_requests",
  "team_feedback",
  "stars_of_month",
  "onboarding_tasks",
  "leave_quota",
  "marriage_bonuses",
  "referral_bonuses",
  "resource_suggestions",
  "resource_requests",
  "resource_shift_requests",
  "upsells",
  "time_entries",
  "employee_goals",
  "monthly_feedback_cycles",
  "email_notification_preferences",
  "email_notifications_log",
  "email_action_tokens",
  
  // Project-related tables
  "project_assignments",
  "project_creation_requests",
  "project_tech_stack",
  "project_billing_terms",
  "invoices",
  
  // Team-related
  "team_members",
  
  // Asset-related
  "asset_events",
  "asset_reservations",
  "asset_services",
  "assets",
  "asset_inventory",
  "asset_locations",
  
  // Biometric-related
  "biometric_raw_logs",
  "biometric_sync_logs",
  
  // Organization-level tables
  "announcements",
  "public_holidays",
  "playbooks",
  "penalties",
  
  // Core tables (last)
  "department_leaders",
  "organization_members",
  "employees",
  "internal_projects",
  "projects",
  "clients",
  "companies",
  "teams",
];

async function cleanTable(supabase: any, tableName: string): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    const { data, error } = await supabase
      .from(tableName)
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000")
      .select();
    
    if (error) {
      console.error(`Error cleaning ${tableName}:`, error.message);
      return { success: false, count: 0, error: error.message };
    }
    
    const count = data?.length || 0;
    if (count > 0) {
      console.log(`Cleaned ${tableName}: ${count} records deleted`);
    }
    return { success: true, count };
  } catch (err) {
    console.error(`Exception cleaning ${tableName}:`, err);
    return { success: false, count: 0, error: String(err) };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    console.log("=== STARTING COMPLETE SYSTEM CLEANUP ===");

    // Step 1: Delete all existing auth users
    console.log("\n--- Step 1: Deleting all auth users ---");
    const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers();
    
    if (listError) {
      console.error("Error listing users:", listError);
      throw listError;
    }

    let deletedUsersCount = 0;
    for (const user of existingUsers.users || []) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
      if (deleteError) {
        console.error(`Error deleting user ${user.email}:`, deleteError);
      } else {
        deletedUsersCount++;
        console.log(`Deleted auth user: ${user.email}`);
      }
    }
    console.log(`Total auth users deleted: ${deletedUsersCount}`);

    // Step 2: Clean ALL tables in correct order
    console.log("\n--- Step 2: Cleaning all data tables ---");
    const cleanupResults: Record<string, { success: boolean; count: number; error?: string }> = {};
    let totalRecordsDeleted = 0;

    for (const tableName of TABLES_TO_CLEAN) {
      const result = await cleanTable(supabase, tableName);
      cleanupResults[tableName] = result;
      totalRecordsDeleted += result.count;
    }

    console.log(`\nTotal records deleted across all tables: ${totalRecordsDeleted}`);

    // Step 3: Get or create PureLogics organization
    console.log("\n--- Step 3: Setting up PureLogics organization ---");
    
    const { data: existingOrgs } = await supabase
      .from("organizations")
      .select("id")
      .limit(1);

    let organizationId: string;

    if (existingOrgs && existingOrgs.length > 0) {
      organizationId = existingOrgs[0].id;
      await supabase
        .from("organizations")
        .update({ name: "PureLogics" })
        .eq("id", organizationId);
      console.log(`Updated existing organization to PureLogics: ${organizationId}`);
    } else {
      const { data: newOrg, error: orgError } = await supabase
        .from("organizations")
        .insert({
          name: "PureLogics",
          industry: "Software Development",
          company_size: "50-200",
          country: "Pakistan",
          timezone: "Asia/Karachi",
        })
        .select()
        .single();

      if (orgError) throw orgError;
      organizationId = newOrg.id;
      console.log(`Created new organization: ${organizationId}`);
    }

    // Step 4: Create default departments
    console.log("\n--- Step 4: Creating default departments ---");
    for (const dept of DEFAULT_DEPARTMENTS) {
      const { error: deptError } = await supabase
        .from("departments")
        .upsert({
          organization_id: organizationId,
          name: dept.name,
          code: dept.code,
          description: dept.description,
          is_active: true,
        }, { onConflict: "organization_id,code" });
      
      if (deptError) {
        console.error(`Error creating department ${dept.name}:`, deptError);
      }
    }

    // Step 5: Create 9 test accounts
    console.log("\n--- Step 5: Creating PureLogics test accounts ---");
    const createdAccounts: Array<{ email: string; role: string; panel: string }> = [];
    const today = new Date().toISOString().split("T")[0];
    
    // Map to store employee IDs by email for line manager assignment
    const employeeIdByEmail: Record<string, string> = {};

    for (const account of PURELOGICS_ACCOUNTS) {
      try {
        // Create auth user
        const { data: authData, error: authError } = await supabase.auth.admin.createUser({
          email: account.email,
          password: DEFAULT_PASSWORD,
          email_confirm: true,
          user_metadata: {
            first_name: account.firstName,
            last_name: account.lastName,
          },
        });

        if (authError) {
          console.error(`Error creating auth user ${account.email}:`, authError);
          continue;
        }

        const userId = authData.user.id;
        console.log(`Created auth user: ${account.email} (${userId})`);

        // Create employee record
        const { data: empData, error: empError } = await supabase
          .from("employees")
          .insert({
            user_id: userId,
            organization_id: organizationId,
            first_name: account.firstName,
            last_name: account.lastName,
            email: account.email,
            department: account.department,
            designation: account.designation,
            employee_role: account.employeeRole,
            employee_code: account.employeeCode,
            status: "active",
            hire_date: today,
          })
          .select("id")
          .single();

        if (empError || !empData) {
          console.error(`Error creating employee ${account.email}:`, empError);
          continue;
        }
        
        employeeIdByEmail[account.email] = empData.id;
        console.log(`Created employee: ${account.firstName} ${account.lastName} (${empData.id})`);

        // Create organization member
        const { error: memberError } = await supabase
          .from("organization_members")
          .insert({
            organization_id: organizationId,
            user_id: userId,
            role: account.orgRole,
          });

        if (memberError) {
          console.error(`Error creating org member ${account.email}:`, memberError);
        }

        // Create department_leader if applicable
        if (account.isDepartmentLeader && account.leaderDepartment) {
          const { error: leaderError } = await supabase
            .from("department_leaders")
            .insert({
              organization_id: organizationId,
              user_id: userId,
              department: account.leaderDepartment,
            });

          if (leaderError) {
            console.error(`Error creating department leader ${account.email}:`, leaderError);
          } else {
            console.log(`Created department leader: ${account.email} for ${account.leaderDepartment}`);
          }
        }

        // Determine panel access
        let panel = "Employee";
        if (account.orgRole === "owner") {
          panel = "Director";
        } else if (account.isDepartmentLeader) {
          panel = `Leader (${account.leaderDepartment?.toUpperCase()})`;
        } else if (account.employeeRole === "engagement_manager" || account.employeeRole === "project_manager") {
          panel = "Manager";
        }

        createdAccounts.push({
          email: account.email,
          role: account.designation,
          panel,
        });

      } catch (error) {
        console.error(`Error processing account ${account.email}:`, error);
      }
    }

    // Step 6: Create employee_professional_info with line managers for professionals
    console.log("\n--- Step 6: Setting up line managers for professionals ---");
    
    // Get IDs of key roles
    const directorId = employeeIdByEmail["finance@purelogics.net"];
    const emId = employeeIdByEmail["jahangir.naeem@purelogics.net"];
    const pmId = employeeIdByEmail["daniyal.hassan@purelogics.net"];
    
    // Professional emails that need line manager assignment
    const professionalEmails = [
      "shaheer.shahid@purelogics.com",
      "ali.hassan@purelogics.net",
      "maryam.wadood@purelogics.net",
      "asif.ali@purelogics.net",
    ];
    
    for (const profEmail of professionalEmails) {
      const profId = employeeIdByEmail[profEmail];
      if (profId && pmId && emId && directorId) {
        const { error: profInfoError } = await supabase
          .from("employee_professional_info")
          .upsert({
            employee_id: profId,
            line_project_manager_id: pmId,
            line_engagement_manager_id: emId,
            line_director_id: directorId,
            employment_status: "permanent",
            reporting_office: "Islamabad",
          }, { onConflict: "employee_id" });
        
        if (profInfoError) {
          console.error(`Error setting line managers for ${profEmail}:`, profInfoError);
        } else {
          console.log(`Set line managers for ${profEmail}: PM=${pmId}, EM=${emId}, Dir=${directorId}`);
        }
      }
    }

    console.log("\n=== SYSTEM CLEANUP COMPLETE ===");

    // Generate cleanup summary
    const tablesWithData = Object.entries(cleanupResults)
      .filter(([_, result]) => result.count > 0)
      .map(([table, result]) => ({ table, count: result.count }));

    return new Response(
      JSON.stringify({
        success: true,
        message: "Complete system cleanup and fresh PureLogics setup done!",
        cleanup: {
          authUsersDeleted: deletedUsersCount,
          totalRecordsDeleted,
          tablesCleanedWithData: tablesWithData,
        },
        organizationId,
        password: DEFAULT_PASSWORD,
        accounts: createdAccounts,
        summary: {
          director: 1,
          leaders: 2,
          managers: 2,
          professionals: 4,
          total: 9,
        },
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error in create-demo-accounts:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
