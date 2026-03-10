import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const orgId = "e0020f5c-1086-4832-9645-344145bbbd56";

    // ========== 1. CREATE PMO USER ACCOUNT ==========
    console.log("Creating PMO user account...");
    
    // Check if user already exists
    const { data: existingUsers } = await supabase.auth.admin.listUsers();
    const existingPmo = existingUsers?.users?.find((u: any) => u.email === "pmo@purelogics.com");
    
    let pmoUserId: string;
    if (existingPmo) {
      pmoUserId = existingPmo.id;
      console.log("PMO user already exists:", pmoUserId);
    } else {
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: "pmo@purelogics.com",
        password: "PLS@2025!",
        email_confirm: true,
        user_metadata: { first_name: "PMO", last_name: "Lead" },
      });
      if (authError) throw authError;
      pmoUserId = authData.user.id;
      console.log("Created PMO auth user:", pmoUserId);
    }

    // Create employee record if not exists
    const { data: existingEmp } = await supabase.from("employees").select("id").eq("email", "pmo@purelogics.com").maybeSingle();
    if (!existingEmp) {
      await supabase.from("employees").insert({
        user_id: pmoUserId,
        organization_id: orgId,
        first_name: "PMO",
        last_name: "Lead",
        email: "pmo@purelogics.com",
        department: "ops",
        designation: "PMO Lead",
        employee_role: "engagement_manager",
        employee_code: "PLS-PMO-001",
        status: "active",
        hire_date: new Date().toISOString().split("T")[0],
      });
      console.log("Created PMO employee record");
    }

    // Create org member if not exists
    const { data: existingMember } = await supabase.from("organization_members").select("id").eq("user_id", pmoUserId).eq("organization_id", orgId).maybeSingle();
    if (!existingMember) {
      await supabase.from("organization_members").insert({
        organization_id: orgId,
        user_id: pmoUserId,
        role: "member",
      });
      console.log("Created PMO org member");
    }

    // ========== 2. SEED PM MILESTONES ==========
    console.log("Seeding PM milestones...");
    
    // Clean existing seed data first
    await supabase.from("pmo_pm_questions").delete().eq("organization_id", orgId);
    await supabase.from("pmo_pm_critical_violation_defs").delete().eq("organization_id", orgId);
    await supabase.from("pmo_pm_project_health_questions").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    await supabase.from("pmo_pm_project_health_areas").delete().eq("organization_id", orgId);
    await supabase.from("pmo_pm_milestones").delete().eq("organization_id", orgId);
    await supabase.from("pmo_qa_questions").delete().eq("organization_id", orgId);

    const milestones = [
      { name: "Onboarding", weight: 8, display_order: 1 },
      { name: "Execution", weight: 8, display_order: 2 },
      { name: "Closure", weight: 8, display_order: 3 },
      { name: "Quality", weight: 8, display_order: 4 },
      { name: "Billing", weight: 5, display_order: 5 },
      { name: "Resource Management", weight: 4, display_order: 6 },
      { name: "Tool Usage and Teams Effectiveness", weight: 5, display_order: 7 },
      { name: "Project Shifting", weight: 4, display_order: 8 },
      { name: "Project Health", weight: 50, display_order: 9 },
      { name: "Report Evaluation", weight: 0, display_order: 10 },
    ];

    const { data: insertedMilestones, error: msError } = await supabase
      .from("pmo_pm_milestones")
      .insert(milestones.map(m => ({ ...m, organization_id: orgId })))
      .select("id, name");

    if (msError) throw msError;
    console.log(`Inserted ${insertedMilestones.length} milestones`);

    const msMap: Record<string, string> = {};
    insertedMilestones.forEach((m: any) => { msMap[m.name] = m.id; });

    // ========== 3. SEED PM QUESTIONS ==========
    console.log("Seeding PM questions...");

    const questionsByMilestone: Record<string, string[]> = {
      "Onboarding": [
        "Have you invited team members and the client to PM tools like Jira, Trello etc?",
        "Have you sent an email to DevOps to set up a dev server?",
        "Have you informed client about the dev server and testflight?",
        "Have you created a Discord/Slack or client preferred communication tool group for team members and added them?",
        "Have you scheduled the kickoff meeting?",
        "Have you sent calendar invites to client and team members for daily standup meetings and Demo?",
        "Have you prepared a Project Charter for your project?",
        "Have you prepared a Communication management plan and shared with team and client?",
        "Have you identified your high level risks?",
        "Have you prepared your Product roadmap and discussed with team and client?",
        "Have you encountered project dependencies and discussed with the clients?",
        "Have you shared kickoff minutes with the client?",
        "Have you identified the high level requirements/deliverables?",
        "Was pre-kickoff meeting conducted by sales/BD?",
        "Have you informed clients about the upcoming local (National) Holidays via Google Calendar?",
      ],
      "Execution": [
        "Have you conducted stand up meetings on a daily basis with team and client?",
        "Are you recording calls with clients?",
        "Have you sent a weekly summary/sprint signoff to a client?",
        "Have you made a PMO Documents folder against your project and updated it in a timely manner?",
        "Have you informed the billing department about sending out an invoice in a timely manner?",
        "Have you pushed build according to the commitment (Per SOW or Communication with client)?",
        "Are you evaluating and controlling the scope as per planned sprints?",
        "Are you using a project management tool (Sheet is not allowed) for overseeing a project?",
        "Are you sharing minutes of sprint meetings?",
        "Are you comparing your work performance data with estimates?",
        "Are you logging the issues in the issue log?",
        "Have you implemented your Risk response?",
        "Are you conducting proper stakeholders engagement?",
        "How many changes occurred so far? and did you log all changes in change log?",
        "Have you checked if your team is entering correct tasks in the PLPS and sending out a report?",
      ],
      "Closure": [
        "Have you informed the EM/Director about the project closure and status?",
        "Have you created a project closure document/report and shared with stakeholders and clients?",
        "Have you updated the internal code repo with the latest DB schema?",
        "Did you create a ticket on the helpdesk for backup?",
        "Have you informed the Finance Department about the final invoice and updated tasks log?",
        "Have you maintained a proper project repository?",
        "Have you updated your lesson learned?",
        "Have you returned your resources as per expected release date?",
        "Have you updated the status of your Risks?",
        "Have you updated the status of your Issues?",
      ],
      "Quality": [
        "Has the Sanity Check list been prepared for project?",
        "Execution time of Sanity Check list is added?",
        "Verify Sanity Check List placed in Check lists folders before build delivery email?",
        "How are you assigning tasks to your engineers through PM tool or any other medium?",
        "Do you have access to your project TMS sheet?",
        "How does your QA assign and log bugs to engineers?",
      ],
      "Billing": [
        "How do you verify billing is being done in appropriate manner?",
        "Have you and your team entered all task detail in relevant project in PLPS?",
        "Are you updating the billing sheet on timely manner (weekly or daily)?",
        "All the time spent on the project is billable? (There should be no wastage)",
        "For fixed cost project, did you complete the project in approved hours/cost?",
      ],
      "Resource Management": [
        "Was SOP for Resource Shifting followed on any Resource(s) added to team?",
        "SOP for team evaluation is followed?",
        "Are communication protocols, including scheduled team meetings and reporting requirements, adhered to as per SOP?",
        "Do your resources regularly attend the DSM or other related meeting?",
        "Has each team member received training or upskilling relevant to the project, as specified by the SOP?",
        "Are you checking the resource working hour log report on PLPS regularly?",
        "Are there records of issues and concerns raised by or about resources, and were they handled according to the SOP?",
        "Was the escalation process followed for unresolved resource-related issues?",
        "Are there records verifying that resource allocation aligns with the project's budget and scope?",
        "In cases of offboarding, was the exit process completed according to SOP, including handover of tasks and revocation of access?",
      ],
      "Tool Usage and Teams Effectiveness": [
        "Are you using any project management tool (Specify)?",
        "Which Communication Tool are you using?",
        "Are you assigning tasks properly in the PM tool?",
        "Are you entering all the tasks correctly, as elaborated and communicated by the Client?",
        "Does the QA log bugs with complete details to the respective engineer in PM tools?",
        "Do you or your team update ticket status properly in the project management tool?",
        "Does your team follow the best practices of Jira and BitBucket/GitHub as per standards?",
      ],
      "Project Shifting": [
        "Conduct a meeting with new project manager and team. Guide him/her about followings:",
        "Current status of the development and team discussed?",
        "Client expectations shared with New PM?",
        "Product roadmap handed over to new PM?",
        "Schedule of sprint and demo shared with new PM?",
        "Project name in PLPS verified with New PM?",
        "All Project Documents shared with new PM?",
        "Discussed all relevant documents to new PM.",
        "Transfer all credentials to new PM.",
        "Create helpdesk ticket about team shifting (if required)",
        "Follow up meeting conducted and verified all the data is provided and all the Questions are answered?",
        "Email Operations for adding new PM and new team member (if any) in project on Jira/PLPS.",
      ],
    };

    const allQuestions: any[] = [];
    for (const [milestoneName, qs] of Object.entries(questionsByMilestone)) {
      const msId = msMap[milestoneName];
      if (!msId) continue;
      qs.forEach((q, idx) => {
        allQuestions.push({
          organization_id: orgId,
          milestone_id: msId,
          question_text: q,
          display_order: idx + 1,
        });
      });
    }

    const { error: qError } = await supabase.from("pmo_pm_questions").insert(allQuestions);
    if (qError) throw qError;
    console.log(`Inserted ${allQuestions.length} PM questions`);

    // ========== 4. SEED PROJECT HEALTH AREAS & QUESTIONS ==========
    console.log("Seeding Project Health areas...");

    const healthAreas = [
      { area_name: "Project Schedule and Time Management", weight: 25, evidence_description: "Roadmap, Jira sprint reports, sprint completion email, workflow diagram, wastage report, Jira work logs, Report from PLPS", display_order: 1 },
      { area_name: "Resource Utilization", weight: 15, evidence_description: "Worklog summary, timesheets, Sprint allocated hours vs Logged Hours", display_order: 2 },
      { area_name: "Project Health vs Roadmap Commitments", weight: 25, evidence_description: "PM updates, Product Backlog readiness on PM tool, unresolved tickets, PMO Smoke testing, workflow diagram, architecture diagram", display_order: 3 },
      { area_name: "Client Reporting and Communication", weight: 15, evidence_description: "Client feedback log, emails, MOMs, Scheduling of Client meeting, action on concerns raised", display_order: 4 },
      { area_name: "PM Tool Utilization", weight: 10, evidence_description: "PM tool boards, reports, Jira best practices, Bitbucket best practices", display_order: 5 },
      { area_name: "Team Feedback and Communication", weight: 10, evidence_description: "Team feedback on project, PM feedback, retro notes", display_order: 6 },
    ];

    const { data: insertedAreas, error: areaError } = await supabase
      .from("pmo_pm_project_health_areas")
      .insert(healthAreas.map(a => ({ ...a, organization_id: orgId })))
      .select("id, area_name");

    if (areaError) throw areaError;

    const areaMap: Record<string, string> = {};
    insertedAreas.forEach((a: any) => { areaMap[a.area_name] = a.id; });

    const healthQuestionsByArea: Record<string, string[]> = {
      "Project Schedule and Time Management": [
        "Were all deliverables completed on their committed deadlines?",
        "What percentage of milestones were met as per the original roadmap?",
        "Were reasons for any delays documented and justified?",
        "What was the variance between estimated and actual hours logged?",
        "Are deviations documented with reasons and corrective actions?",
        "Were timeline changes communicated and approved with stakeholders?",
      ],
      "Resource Utilization": [
        "Are logged hours aligned with each team member's assigned capacity?",
        "Is there evidence of idle capacity or excessive overtime?",
        "Is utilization data reported and reviewed regularly?",
      ],
      "Project Health vs Roadmap Commitments": [
        "Is current progress aligned with planned milestones?",
        "Are any re-scoped or postponed milestones documented and approved?",
        "Is end-to-end product flow testing performed against committed deliverables?",
        "Are any flow disturbances communicated promptly to stakeholders?",
        "What percentage of deliverables comply with the agreed Statement of Work?",
        "Have completed milestones been accepted and signed off by the client?",
      ],
      "Client Reporting and Communication": [
        "How frequently is client feedback collected and addressed?",
        "Are there unresolved client issues tracked in the system?",
        "Does MOMs maintained for all client meetings?",
        "Is formal client approval documented for deliverables?",
      ],
      "PM Tool Utilization": [
        "Are all tasks updated in status, assignee, and logged time as per tool best practices?",
        "Are version control and code review standards followed?",
        "Are the defined best practices of Jira and Bitbucket followed?",
      ],
      "Team Feedback and Communication": [
        "Are blockers and workload concerns reported and addressed?",
        "Is team clarity on requirements and roles satisfactory?",
        "Resource feedback from PM in terms of satisfaction?",
        "Resource feedback on PM, and the project?",
        "Are retrospective notes captured and improvement actions tracked?",
      ],
    };

    const allHealthQuestions: any[] = [];
    for (const [areaName, qs] of Object.entries(healthQuestionsByArea)) {
      const areaId = areaMap[areaName];
      if (!areaId) continue;
      qs.forEach((q, idx) => {
        allHealthQuestions.push({ area_id: areaId, question_text: q, display_order: idx + 1 });
      });
    }

    const { error: hqError } = await supabase.from("pmo_pm_project_health_questions").insert(allHealthQuestions);
    if (hqError) throw hqError;
    console.log(`Inserted ${allHealthQuestions.length} health questions`);

    // ========== 5. SEED CRITICAL VIOLATION DEFINITIONS ==========
    console.log("Seeding critical violation definitions...");

    const violationsByMilestone: Record<string, { violations: string[]; threshold: number }> = {
      "Onboarding": {
        threshold: 75,
        violations: [
          "No kickoff meeting conducted",
          "Project Charter not prepared",
          "No communication plan shared",
          "High level risks not identified",
          "No product roadmap prepared",
        ],
      },
      "Execution": {
        threshold: 100,
        violations: [
          "No daily standups conducted",
          "No weekly summary sent to client",
          "PMO documents folder not maintained",
          "Scope not controlled as per sprint plan",
          "Issues not logged in issue log",
        ],
      },
      "Closure": {
        threshold: 75,
        violations: [
          "EM/Director not informed about closure",
          "No closure document created",
          "Code repo not updated with latest DB schema",
          "Lesson learned not updated",
        ],
      },
      "Quality": {
        threshold: 75,
        violations: [
          "No Sanity Checklist prepared",
          "Sanity Checklist not verified before build delivery",
          "No access to TMS sheet",
          "QA bugs not properly assigned",
        ],
      },
      "Billing": {
        threshold: 75,
        violations: [
          "Billing not verified properly",
          "Task details not entered in PLPS",
          "Billing sheet not updated timely",
          "Non-billable wastage not tracked",
        ],
      },
      "Resource Management": {
        threshold: 75,
        violations: [
          "Resource shifting SOP not followed",
          "Team evaluation SOP not followed",
          "Resource working hours not reviewed regularly",
          "Escalation process not followed for unresolved issues",
        ],
      },
      "Project Shifting": {
        threshold: 50,
        violations: [
          "No meeting conducted with new PM",
          "Project documents not shared with new PM",
          "Credentials not transferred to new PM",
          "No follow-up meeting conducted",
        ],
      },
      "Tool Usage and Teams Effectiveness": {
        threshold: 75,
        violations: [
          "No project management tool being used",
          "Tasks not properly assigned in PM tool",
          "QA bugs not logged with complete details",
          "Jira/Bitbucket best practices not followed",
        ],
      },
    };

    const allViolations: any[] = [];
    for (const [milestoneName, data] of Object.entries(violationsByMilestone)) {
      const msId = msMap[milestoneName];
      if (!msId) continue;
      data.violations.forEach((v, idx) => {
        allViolations.push({
          organization_id: orgId,
          milestone_id: msId,
          violation_description: v,
          threshold_percentage: data.threshold,
          display_order: idx + 1,
        });
      });
    }

    const { error: vError } = await supabase.from("pmo_pm_critical_violation_defs").insert(allViolations);
    if (vError) throw vError;
    console.log(`Inserted ${allViolations.length} violation definitions`);

    // ========== 6. SEED QA QUESTIONS ==========
    console.log("Seeding QA questions...");

    const qaQuestions = [
      { question_text: "How much time do you spend in understanding the requirements?", max_weight: 5, display_order: 1 },
      { question_text: "Do you write/maintain Test Scenarios? Further reducing them to test cases", max_weight: 5, display_order: 2 },
      { question_text: "Do you group/categorize your Test cases (e.g functional, DB, Field Validation, non-functional etc)?", max_weight: 2, display_order: 3 },
      { question_text: "Do you ensure requirement coverage? If yes, how?", max_weight: 4, display_order: 4 },
      { question_text: "Do you prioritize your Test cases before execution?", max_weight: 4, display_order: 5 },
      { question_text: "Do you record bugs with full description and relevant details?", max_weight: 5, display_order: 6 },
      { question_text: "Do you follow up on logged bugs and ensure its closure?", max_weight: 4, display_order: 7 },
      { question_text: "How often do you review and update the Test Management / PM tool dashboard?", max_weight: 3, display_order: 8 },
      { question_text: "Have you maintained Sanity Check list?", max_weight: 3, display_order: 9 },
      { question_text: "Do you perform Post Production Review? If yes, what is the approximate time duration?", max_weight: 3, display_order: 10 },
      { question_text: "Are you maintaining a Mobile Apps testing checklist?", max_weight: 3, display_order: 11 },
      { question_text: "Do you participate in client calls and demos?", max_weight: 3, display_order: 12 },
    ];

    const { error: qaError } = await supabase
      .from("pmo_qa_questions")
      .insert(qaQuestions.map(q => ({ ...q, organization_id: orgId })));

    if (qaError) throw qaError;
    console.log(`Inserted ${qaQuestions.length} QA questions`);

    return new Response(
      JSON.stringify({
        success: true,
        message: "PMO data seeded successfully!",
        stats: {
          milestones: insertedMilestones.length,
          pmQuestions: allQuestions.length,
          healthAreas: insertedAreas.length,
          healthQuestions: allHealthQuestions.length,
          violations: allViolations.length,
          qaQuestions: qaQuestions.length,
        },
        pmoAccount: { email: "pmo@purelogics.com", password: "PLS@2025!" },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 200 }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : String(error) }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 500 }
    );
  }
});
