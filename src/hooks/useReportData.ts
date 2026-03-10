import { useQuery } from "@tanstack/react-query";
import { format, eachDayOfInterval, parseISO, differenceInMinutes, differenceInDays } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import type { ReportFilterValues } from "@/components/director/reports/ReportFilters";

interface ReportDataResult {
  data: Record<string, any>[];
  isLoading: boolean;
  error: Error | null;
}

export function useReportData(
  reportId: string | null,
  filters: ReportFilterValues
): ReportDataResult {
  const { organization } = useUserOrganization();

  const query = useQuery({
    queryKey: [
      "report-data",
      reportId,
      organization?.id,
      filters.dateRange?.from?.toISOString() || "",
      filters.dateRange?.to?.toISOString() || "",
      filters.department,
      filters.employee,
      filters.project,
      filters.client,
      filters.manager,
    ],
    queryFn: async () => {
      if (!organization?.id || !reportId) return [];

      const fromDate = filters.dateRange?.from;
      const toDate = filters.dateRange?.to;
      const startDate = fromDate && !isNaN(new Date(fromDate).getTime()) ? format(fromDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");
      const endDate = toDate && !isNaN(new Date(toDate).getTime()) ? format(toDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd");

      switch (reportId) {
        // ====== PRODUCTIVITY & ADHERENCE REPORTS ======
        case "productivity-report":
          return await getProductivityReport(organization.id, startDate, endDate, filters);
        case "time-detailed-view":
          return await getTimeDetailedView(organization.id, startDate, endDate, filters);
        case "employee-tech-stack":
          return await getEmployeeTechStack(organization.id, filters);
        case "engagement-report":
          return await getEngagementReport(organization.id, startDate, endDate, filters);
        case "free-resources-report":
          return await getFreeResourcesReport(organization.id, filters);
        case "kpi-adherence-report":
          return await getKpiAdherenceReport(organization.id, startDate, endDate, filters);
        case "som-report":
          return await getSomReport(organization.id, startDate, endDate, filters);
        case "erd-report":
          return await getErdReport(organization.id, startDate, endDate, filters);
        case "productive-hours-report":
          return await getProductiveHoursReport(organization.id, startDate, endDate, filters);
        case "adherence-report":
          return await getAdherenceReport(organization.id, startDate, endDate, filters);
        case "adherence-tags-report":
          return await getAdherenceTagsReport(organization.id, startDate, endDate, filters);
        case "time-summary-report":
          return await getTimeSummaryReport(organization.id, startDate, endDate, filters);
        case "monthly-summary-report":
          return await getMonthlySummaryReport(organization.id, startDate, endDate, filters);
        case "interesting-report":
          return await getInterestingReport(organization.id, filters);
        case "ramadan-meal-report":
          return await getRamadanMealReport(organization.id, startDate, endDate, filters);
        case "performance-review":
          return await getPerformanceReviewReport(organization.id, startDate, endDate, filters);
        case "tech-stack-stats":
          return await getTechStackStats(organization.id);

        // ====== PROJECTS REPORTS ======
        case "project-activity-report":
          return await getProjectActivityReport(organization.id, startDate, endDate, filters);
        case "project-stats-report":
          return await getProjectStatsReport(organization.id, startDate, endDate, filters);
        case "project-creation-summary":
          return await getProjectCreationSummary(organization.id, startDate, endDate, filters);
        case "project-tech-stack":
          return await getProjectTechStack(organization.id, filters);
        case "current-active-projects":
          return await getCurrentActiveProjects(organization.id, filters);

        // ====== MANAGERS REPORTS ======
        case "time-commitment-report":
          return await getTimeCommitmentReport(organization.id, startDate, endDate, filters);
        case "managers-team-report":
          return await getManagersTeamReport(organization.id, filters);
        case "managers-snapshot-report":
          return await getManagersSnapshotReport(organization.id, startDate, endDate, filters);

        // ====== CLIENTS REPORTS ======
        case "total-clients":
          return await getTotalClients(organization.id);
        case "active-clients":
          return await getActiveClients(organization.id);
        case "inactive-clients":
          return await getInactiveClients(organization.id);
        case "client-profile":
          return await getClientProfile(organization.id, filters);
        case "new-clients":
          return await getNewClients(organization.id, startDate, endDate);
        case "top-clients":
          return await getTopClients(organization.id);
        case "churned-clients":
          return await getChurnedClients(organization.id);
        case "upsell-report":
          return await getUpsellReport(organization.id, filters);

        // ====== EMPLOYEES REPORTS ======
        case "incidents-report":
          return await getIncidentsReport(organization.id, startDate, endDate, filters);
        case "headcount-report":
          return await getHeadcountReport(organization.id, filters);
        case "employee-skills":
          return await getEmployeeSkillsReport(organization.id, filters);
        case "employees-tracking-report":
          return await getEmployeesTrackingReport(organization.id, startDate, endDate, filters);
        case "checkin-checkout-report":
          return await getCheckinCheckoutReport(organization.id, startDate, endDate, filters);

        // ====== HR REPORTS ======
        case "hr-headcount":
        case "hr-employee-status":
        case "hr-onboarding-progress":
        case "hr-leave-summary":
        case "hr-leave-balance":
        case "hr-attendance-summary":
        case "hr-late-arrivals":
        case "hr-stars-of-month":
        case "hr-penalty-summary":
        case "hr-insurance-coverage":
        case "hr-employment-type":
        case "hr-department-wise":
          return await getHRReport(organization.id, reportId.replace("hr-", ""), startDate, endDate, filters);

        // ====== ACCOUNTS REPORTS ======
        case "accounts-overtime":
        case "accounts-meal":
        case "accounts-adherence":
        case "accounts-joining":
        case "accounts-permanent":
        case "accounts-left":
        case "accounts-ex-adherence":
        case "accounts-time-summary":
        case "accounts-terminated":
        case "accounts-resigned":
        case "accounts-department":
          return await getAccountsReport(organization.id, reportId.replace("accounts-", ""), startDate, endDate, filters);

        default:
          return [];
      }
    },
    enabled: !!organization?.id && !!reportId,
  });

  return {
    data: query.data || [],
    isLoading: query.isLoading,
    error: query.error as Error | null,
  };
}

// ====== HELPER FUNCTIONS ======

async function getEmployees(orgId: string, filters: ReportFilterValues) {
  const { data } = await supabase
    .from("employees")
    .select("*")
    .eq("organization_id", orgId);

  let result = data || [];
  
  if (filters.department) {
    result = result.filter((e: any) => e.department === filters.department);
  }
  if (filters.employee) {
    result = result.filter((e: any) => e.id === filters.employee);
  }

  return result;
}

async function getAttendanceRecords(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  let q = supabase
    .from("attendance")
    .select(`
      *,
      employees!inner(id, first_name, last_name, department, designation, employee_role, reports_to, employee_code, office_start_time, required_working_hours, reporting_office, reporting_office_location)
    `)
    .eq("organization_id", orgId)
    .gte("date", startDate)
    .lte("date", endDate);

  if (filters.employee) {
    q = q.eq("employee_id", filters.employee);
  }

  const { data } = await q;
  let result = data || [];
  
  if (filters.department) {
    result = result.filter((r: any) => r.employees?.department === filters.department);
  }
  
  return result;
}

async function getManagerName(orgId: string, managerId: string | null): Promise<string> {
  if (!managerId) return "Not assigned";
  const { data } = await supabase
    .from("employees")
    .select("first_name, last_name")
    .eq("id", managerId)
    .single();
  return data ? `${data.first_name} ${data.last_name}` : "Not assigned";
}

// ====== PRODUCTIVITY & ADHERENCE REPORTS ======

async function getProductivityReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);
  
  const { data: dailyReports } = await supabase
    .from("daily_reports")
    .select(`
      id, employee_id, report_date, net_work_hours,
      daily_report_items(hours, is_productive)
    `)
    .eq("organization_id", orgId)
    .gte("report_date", startDate)
    .lte("report_date", endDate)
    .in("status", ["submitted", "reviewed"]);

  const employeeMap = new Map<string, any>();

  attendance.forEach((record: any) => {
    const empId = record.employee_id;
    const empName = `${record.employees.first_name} ${record.employees.last_name}`;
    
    if (!employeeMap.has(empId)) {
      employeeMap.set(empId, {
        employee_name: empName,
        total_hours: 0,
        working_days: 0,
        logged_hours: 0,
        total_tasks: 0,
        completed_tasks: 0,
      });
    }
    
    const emp = employeeMap.get(empId);
    emp.working_days++;
    
    if (record.check_in && record.check_out) {
      const mins = differenceInMinutes(parseISO(record.check_out), parseISO(record.check_in));
      emp.total_hours += mins / 60;
    }
  });

  // Add daily report data (tasks + hours)
  (dailyReports || []).forEach((report: any) => {
    const empId = report.employee_id;
    if (employeeMap.has(empId)) {
      const emp = employeeMap.get(empId);
      const items = report.daily_report_items || [];
      emp.total_tasks += items.length;
      emp.completed_tasks += items.filter((i: any) => i.is_productive !== false).length;
      emp.logged_hours += items.reduce((sum: number, item: any) => sum + Number(item.hours || 0), 0);
    }
  });

  return Array.from(employeeMap.values()).map((emp) => ({
    employee_name: emp.employee_name,
    total_assigned_tasks: emp.total_tasks,
    completed_tasks: emp.completed_tasks,
    pending_tasks: Math.max(0, emp.total_tasks - emp.completed_tasks),
    total_working_hours: `${emp.total_hours.toFixed(1)}h`,
    productivity_percentage: emp.total_hours > 0 
      ? `${Math.round(((emp.logged_hours || emp.total_hours) / Math.max(emp.total_hours, 1)) * 100)}%`
      : "0%",
  }));
}

async function getTimeDetailedView(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);

  // Get team memberships
  const { data: teamMembers } = await supabase
    .from("team_members")
    .select("employee_id, team:teams!inner(name)");
  const empTeams = new Map<string, string>();
  (teamMembers || []).forEach((tm: any) => empTeams.set(tm.employee_id, tm.team.name));

  // Get daily report hours for manual logs
  const { data: dailyReports } = await supabase
    .from("daily_reports")
    .select("employee_id, report_date, daily_report_items(hours)")
    .eq("organization_id", orgId)
    .gte("report_date", startDate)
    .lte("report_date", endDate)
    .in("status", ["submitted", "reviewed"]);

  const manualLogMap = new Map<string, number>();
  (dailyReports || []).forEach((r: any) => {
    const key = `${r.employee_id}-${r.report_date}`;
    const hours = (r.daily_report_items || []).reduce((s: number, i: any) => s + Number(i.hours || 0), 0);
    manualLogMap.set(key, (manualLogMap.get(key) || 0) + hours);
  });

  return attendance.map((record: any) => {
    const totalMins = record.check_in && record.check_out
      ? differenceInMinutes(parseISO(record.check_out), parseISO(record.check_in))
      : 0;
    const totalHours = totalMins / 60;
    const manualKey = `${record.employee_id}-${record.date}`;
    const manualHours = manualLogMap.get(manualKey) || 0;
    const idleTime = Math.max(0, totalHours - manualHours);
    const dateObj = record.date ? parseISO(record.date) : new Date();

    return {
      date_day: record.date ? `${format(dateObj, "MMM dd, yyyy")} (${format(dateObj, "EEEE")})` : "-",
      employee_name: `${record.employees.first_name} ${record.employees.last_name}`,
      first_login: record.check_in ? format(parseISO(record.check_in), "hh:mm a") : "-",
      last_logout: record.check_out ? format(parseISO(record.check_out), "hh:mm a") : "-",
      total_time_worked: totalHours > 0 ? `${totalHours.toFixed(1)}h` : "-",
      team: empTeams.get(record.employee_id) || "-",
      manual_logs: manualHours > 0 ? `${manualHours.toFixed(1)}h` : "0h",
      idle_time: idleTime > 0 ? `${idleTime.toFixed(1)}h` : "0h",
    };
  });
}

async function getEmployeeTechStack(orgId: string, filters: ReportFilterValues) {
  const employees = await getEmployees(orgId, filters);
  if (employees.length === 0) return [];

  // Get manager names
  const managerIds = [...new Set(employees.map((e: any) => e.reports_to).filter(Boolean))];
  const { data: managers } = managerIds.length > 0
    ? await supabase.from("employees").select("id, first_name, last_name").in("id", managerIds)
    : { data: [] };
  const managerMap = new Map((managers || []).map((m: any) => [m.id, `${m.first_name} ${m.last_name}`]));

  // Get team memberships
  const { data: teamMembers } = await supabase
    .from("team_members")
    .select("employee_id, team:teams!inner(name)")
    .in("employee_id", employees.map((e: any) => e.id));
  const empTeams = new Map<string, string>();
  (teamMembers || []).forEach((tm: any) => empTeams.set(tm.employee_id, tm.team.name));

  // Get tech stack
  const { data: techStack } = await supabase
    .from("employee_tech_stack")
    .select("employee_id, category, technologies")
    .in("employee_id", employees.map((e: any) => e.id));

  const techByEmployee = new Map<string, string[]>();
  (techStack || []).forEach((ts: any) => {
    if (!techByEmployee.has(ts.employee_id)) techByEmployee.set(ts.employee_id, []);
    techByEmployee.get(ts.employee_id)!.push(...(ts.technologies || []));
  });

  return employees.map((emp: any) => ({
    employee_name: `${emp.first_name} ${emp.last_name}`,
    line_management: managerMap.get(emp.reports_to) || "Not assigned",
    team_name: empTeams.get(emp.id) || "Unassigned",
    designation: emp.designation || "-",
    current_stack: (techByEmployee.get(emp.id) || []).join(", ") || "-",
    status: emp.status || "-",
  }));
}

async function getEngagementReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const employees = await getEmployees(orgId, filters);

  // Get project assignments
  const { data: assignments } = await supabase
    .from("project_assignments")
    .select("employee_id, project:projects!inner(id, name, organization_id)")
    .eq("project.organization_id", orgId);

  const empAssignments = new Map<string, number>();
  (assignments || []).forEach((a: any) => {
    empAssignments.set(a.employee_id, (empAssignments.get(a.employee_id) || 0) + 1);
  });

  // Get managers
  const managerIds = [...new Set(employees.map((e: any) => e.reports_to).filter(Boolean))];
  const { data: managers } = managerIds.length > 0
    ? await supabase.from("employees").select("id, first_name, last_name").in("id", managerIds)
    : { data: [] };
  const managerMap = new Map((managers || []).map((m: any) => [m.id, `${m.first_name} ${m.last_name}`]));

  // Get daily report hours
  const { data: dailyReports } = await supabase
    .from("daily_reports")
    .select("employee_id, daily_report_items(hours)")
    .eq("organization_id", orgId)
    .gte("report_date", startDate)
    .lte("report_date", endDate)
    .in("status", ["submitted", "reviewed"]);

  const empHours = new Map<string, number>();
  (dailyReports || []).forEach((r: any) => {
    const hours = (r.daily_report_items || []).reduce((s: number, i: any) => s + Number(i.hours || 0), 0);
    empHours.set(r.employee_id, (empHours.get(r.employee_id) || 0) + hours);
  });

  return employees.map((emp: any) => {
    const projectCount = empAssignments.get(emp.id) || 0;
    const level = projectCount >= 3 ? "High" : projectCount >= 1 ? "Medium" : "Low";
    return {
      employee_name: `${emp.first_name} ${emp.last_name}`,
      manager_name: managerMap.get(emp.reports_to) || "Not assigned",
      engagement_level: level,
      total_hours: `${(empHours.get(emp.id) || 0).toFixed(1)}h`,
    };
  });
}

async function getFreeResourcesReport(orgId: string, filters: ReportFilterValues) {
  const employees = await getEmployees(orgId, filters);
  
  // Get active project assignments
  const { data: assignments } = await supabase
    .from("project_assignments")
    .select("employee_id, project:projects!inner(id, name, status, updated_at)")
    .eq("project.organization_id", orgId)
    .eq("project.status", "active");

  const assignedEmployees = new Set((assignments || []).map((a: any) => a.employee_id));

  // Get last project for each employee
  const { data: allAssignments } = await supabase
    .from("project_assignments")
    .select("employee_id, project:projects!inner(name, updated_at)")
    .eq("project.organization_id", orgId);

  const lastProjectMap = new Map<string, { name: string; date: string }>();
  (allAssignments || []).forEach((a: any) => {
    const existing = lastProjectMap.get(a.employee_id);
    if (!existing || (a.project.updated_at > existing.date)) {
      lastProjectMap.set(a.employee_id, { name: a.project.name, date: a.project.updated_at });
    }
  });

  // Get tech stack for skills
  const { data: techStack } = await supabase
    .from("employee_tech_stack")
    .select("employee_id, technologies")
    .in("employee_id", employees.map((e: any) => e.id));

  const empSkills = new Map<string, string>();
  (techStack || []).forEach((ts: any) => {
    const existing = empSkills.get(ts.employee_id) || "";
    const techs = (ts.technologies || []).join(", ");
    empSkills.set(ts.employee_id, existing ? `${existing}, ${techs}` : techs);
  });

  return employees
    .filter((emp: any) => !assignedEmployees.has(emp.id))
    .map((emp: any) => {
      const lastProject = lastProjectMap.get(emp.id);
      const daysSinceIdle = lastProject?.date
        ? differenceInDays(new Date(), parseISO(lastProject.date))
        : "-";
      return {
        employee_name: `${emp.first_name} ${emp.last_name}`,
        employee_id: emp.employee_code || emp.id.substring(0, 8),
        designation: emp.designation || "-",
        last_project: lastProject?.name || "None",
        days_since_idle: daysSinceIdle,
        primary_skills: empSkills.get(emp.id) || "-",
      };
    });
}

async function getKpiAdherenceReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);
  const employees = await getEmployees(orgId, filters);

  // Fetch designation KPIs from the database
  const { data: designationKpis } = await supabase
    .from("designation_kpis")
    .select("designation_id, kpi_name, weight")
    .eq("organization_id", orgId);

  // Fetch designations to map names to IDs
  const { data: designations } = await supabase
    .from("designations")
    .select("id, name")
    .eq("organization_id", orgId);

  const designationNameToId = new Map((designations || []).map((d: any) => [d.name, d.id]));
  const kpisByDesignation = new Map<string, { name: string; weight: number }[]>();
  (designationKpis || []).forEach((kpi: any) => {
    const existing = kpisByDesignation.get(kpi.designation_id) || [];
    existing.push({ name: kpi.kpi_name, weight: kpi.weight });
    kpisByDesignation.set(kpi.designation_id, existing);
  });

  // Calculate attendance stats per employee
  const employeeStats = new Map<string, any>();

  attendance.forEach((record: any) => {
    const empId = record.employee_id;
    if (!employeeStats.has(empId)) {
      employeeStats.set(empId, {
        emp: record.employees,
        total_days: 0,
        on_time_days: 0,
        late_days: 0,
        present_days: 0,
      });
    }
    const stats = employeeStats.get(empId);
    stats.total_days++;
    if (record.status === "checked_in" || record.status === "checked_out") {
      stats.present_days++;
      stats.on_time_days++;
    } else if (record.status === "late") {
      stats.present_days++;
      stats.late_days++;
    }
  });

  employees.forEach((emp: any) => {
    if (!employeeStats.has(emp.id)) {
      employeeStats.set(emp.id, {
        emp,
        total_days: 0,
        on_time_days: 0,
        late_days: 0,
        present_days: 0,
      });
    }
  });

  const monthStr = format(parseISO(startDate), "yyyy/MM");

  return Array.from(employeeStats.values()).map((stats) => {
    const emp = stats.emp;
    const designationId = designationNameToId.get(emp.designation);
    const kpis = designationId ? kpisByDesignation.get(designationId) : null;

    // If KPIs are defined for this designation, calculate weighted score
    let kpiPercentage: number;
    let score: number;

    if (kpis && kpis.length > 0) {
      // Attendance-based adherence as one KPI component
      const attendanceRate = stats.total_days > 0
        ? (stats.present_days / stats.total_days) * 100
        : 100;

      // Weight the attendance KPI properly among all KPIs
      const totalWeight = kpis.reduce((s, k) => s + k.weight, 0);
      // Find attendance-related KPIs and use their weight, otherwise distribute evenly
      const attendanceKpi = kpis.find(k => 
        k.name.toLowerCase().includes("attendance") || 
        k.name.toLowerCase().includes("adherence") ||
        k.name.toLowerCase().includes("punctuality")
      );

      if (attendanceKpi && totalWeight > 0) {
        // Attendance KPI gets its actual score, other KPIs default to 80% (assumed baseline)
        const attendanceWeightedScore = (attendanceRate / 100) * attendanceKpi.weight;
        const otherKpisWeight = totalWeight - attendanceKpi.weight;
        const otherKpisScore = otherKpisWeight * 0.8; // 80% baseline for non-attendance KPIs
        kpiPercentage = Math.round(((attendanceWeightedScore + otherKpisScore) / totalWeight) * 100);
      } else {
        // No specific attendance KPI found — use overall attendance as the adherence metric
        kpiPercentage = stats.total_days > 0
          ? Math.round((stats.present_days / stats.total_days) * 100)
          : 100;
      }
    } else {
      // No KPIs defined — fallback to attendance-only
      kpiPercentage = stats.total_days > 0
        ? Math.round((stats.present_days / stats.total_days) * 100)
        : 100;
    }

    score = kpiPercentage >= 90 ? 5 : kpiPercentage >= 75 ? 4 : kpiPercentage >= 60 ? 3 : kpiPercentage >= 40 ? 2 : 1;

    return {
      year_month: monthStr,
      employee_name: `${emp.first_name} ${emp.last_name}`,
      dept_designation: `${emp.department || "-"} / ${emp.designation || "-"}`,
      role: emp.employee_role || "professional",
      score: `${score}/5`,
      kpi_percentage: `${kpiPercentage}%`,
    };
  });
}

async function getSomReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  let q = supabase
    .from("stars_of_month")
    .select(`
      *,
      employee:employees!stars_of_month_employee_id_fkey(id, first_name, last_name, department, designation, reports_to),
      awarded_by_employee:employees!stars_of_month_awarded_by_fkey(first_name, last_name)
    `)
    .eq("organization_id", orgId)
    .gte("month", startDate.substring(0, 7))
    .lte("month", endDate.substring(0, 7))
    .order("month", { ascending: false });

  const { data: stars } = await q;

  if (!stars || stars.length === 0) {
    return [{ employee_name: "No stars awarded yet", month: "-", score: "-", department: "-", achievements: "-", manager_recommendation: "-" }];
  }

  let filteredStars = stars;
  if (filters.department) filteredStars = filteredStars.filter((s: any) => s.employee?.department === filters.department);
  if (filters.employee) filteredStars = filteredStars.filter((s: any) => s.employee_id === filters.employee);

  // Get manager names
  const managerIds = [...new Set(filteredStars.map((s: any) => s.employee?.reports_to).filter(Boolean))];
  const { data: managers } = managerIds.length > 0
    ? await supabase.from("employees").select("id, first_name, last_name").in("id", managerIds)
    : { data: [] };
  const managerMap = new Map((managers || []).map((m: any) => [m.id, `${m.first_name} ${m.last_name}`]));

  return filteredStars.map((star: any) => {
    const monthDate = star.month ? parseISO(`${star.month}-01`) : new Date();
    return {
      employee_name: star.employee ? `${star.employee.first_name} ${star.employee.last_name}` : "Unknown",
      month: format(monthDate, "MMMM yyyy"),
      score: star.score || "-",
      department: star.employee?.department || "-",
      achievements: star.reason || "-",
      manager_recommendation: star.employee?.reports_to ? (managerMap.get(star.employee.reports_to) || "-") : "-",
    };
  });
}

async function getErdReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  // ERD = Employee Release Date tracking
  const employees = await getEmployees(orgId, filters);

  // Get project assignments
  const { data: assignments } = await supabase
    .from("project_assignments")
    .select("employee_id, role, project:projects!inner(id, name, end_date, status)")
    .eq("project.organization_id", orgId);

  const empProjects = new Map<string, any>();
  (assignments || []).forEach((a: any) => {
    if (!empProjects.has(a.employee_id)) empProjects.set(a.employee_id, a);
  });

  // Get manager names
  const managerIds = [...new Set(employees.map((e: any) => e.reports_to).filter(Boolean))];
  const { data: managers } = managerIds.length > 0
    ? await supabase.from("employees").select("id, first_name, last_name").in("id", managerIds)
    : { data: [] };
  const managerMap = new Map((managers || []).map((m: any) => [m.id, `${m.first_name} ${m.last_name}`]));

  if (filters.manager) {
    // Filter employees by manager
    return employees
      .filter((emp: any) => emp.reports_to === filters.manager)
      .map((emp: any) => {
        const assignment = empProjects.get(emp.id);
        return {
          employee_name: `${emp.first_name} ${emp.last_name} (${emp.employee_code || emp.id.substring(0, 8)})`,
          designation: emp.designation || "-",
          assigned_project: assignment?.project?.name || "Unassigned",
          manager_name: managerMap.get(emp.reports_to) || "Not assigned",
          release_date: assignment?.project?.end_date ? format(parseISO(assignment.project.end_date), "MMM dd, yyyy") : "N/A",
          status: assignment?.project?.status || "Unassigned",
        };
      });
  }

  return employees.map((emp: any) => {
    const assignment = empProjects.get(emp.id);
    return {
      employee_name: `${emp.first_name} ${emp.last_name} (${emp.employee_code || emp.id.substring(0, 8)})`,
      designation: emp.designation || "-",
      assigned_project: assignment?.project?.name || "Unassigned",
      manager_name: managerMap.get(emp.reports_to) || "Not assigned",
      release_date: assignment?.project?.end_date ? format(parseISO(assignment.project.end_date), "MMM dd, yyyy") : "N/A",
      status: assignment?.project?.status || "Unassigned",
    };
  });
}

async function getProductiveHoursReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  let reportQuery = supabase
    .from("daily_reports")
    .select(`
      id, employee_id, report_date,
      daily_report_items(hours, is_productive),
      employee:employees!inner(id, first_name, last_name, department, designation, employee_role)
    `)
    .eq("organization_id", orgId)
    .gte("report_date", startDate)
    .lte("report_date", endDate)
    .in("status", ["submitted", "reviewed"]);

  if (filters.department) reportQuery = reportQuery.eq("employee.department", filters.department);
  if (filters.employee) reportQuery = reportQuery.eq("employee_id", filters.employee);

  const { data: dailyReports } = await reportQuery;
  const employees = await getEmployees(orgId, filters);

  const employeeHours = new Map<string, any>();

  (dailyReports || []).forEach((report: any) => {
    const empId = report.employee_id;
    if (!employeeHours.has(empId)) {
      employeeHours.set(empId, {
        emp: report.employee,
        total_productive: 0,
        days: new Set(),
      });
    }
    const emp = employeeHours.get(empId);
    const hours = (report.daily_report_items || []).reduce((sum: number, item: any) => sum + Number(item.hours || 0), 0);
    emp.total_productive += hours;
    emp.days.add(report.report_date);
  });

  employees.forEach((emp: any) => {
    if (!employeeHours.has(emp.id)) {
      employeeHours.set(emp.id, { emp, total_productive: 0, days: new Set() });
    }
  });

  // Get attendance hours
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);
  const attendanceHours = new Map<string, number>();
  attendance.forEach((r: any) => {
    if (r.check_in && r.check_out) {
      const h = differenceInMinutes(parseISO(r.check_out), parseISO(r.check_in)) / 60;
      attendanceHours.set(r.employee_id, (attendanceHours.get(r.employee_id) || 0) + h);
    }
  });

  return Array.from(employeeHours.values()).map((data) => {
    const totalLogged = attendanceHours.get(data.emp.id) || data.total_productive;
    const nonProductive = Math.max(0, totalLogged - data.total_productive);
    return {
      employee_name: `${data.emp.first_name} ${data.emp.last_name}`,
      department: data.emp.department || "-",
      designation: data.emp.designation || "-",
      role: data.emp.employee_role || "professional",
      total_logged_hours: `${totalLogged.toFixed(1)}h`,
      productive_hours: `${data.total_productive.toFixed(1)}h`,
      non_productive_hours: `${nonProductive.toFixed(1)}h`,
    };
  });
}

async function getAdherenceReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);

  return attendance.map((record: any) => {
    const emp = record.employees;
    // Parse employee's office_start_time (e.g. "09:00:00") or default to 9AM
    const officeStartParts = (emp.office_start_time || "09:00:00").split(":").map(Number);
    const shiftStartMinutes = (officeStartParts[0] || 9) * 60 + (officeStartParts[1] || 0);
    // Calculate shift end from required_working_hours (default 9h) 
    const requiredHours = emp.required_working_hours || 9;
    const shiftEndMinutes = shiftStartMinutes + requiredHours * 60;

    const shiftStartHour = Math.floor(shiftStartMinutes / 60);
    const shiftEndHour = Math.floor(shiftEndMinutes / 60);
    const shiftStartMin = shiftStartMinutes % 60;
    const shiftEndMin = shiftEndMinutes % 60;

    const dateObj = record.date ? parseISO(record.date) : new Date();
    const loginTime = record.check_in ? parseISO(record.check_in) : null;
    const logoutTime = record.check_out ? parseISO(record.check_out) : null;

    const lateIn = loginTime ? Math.max(0, loginTime.getHours() * 60 + loginTime.getMinutes() - shiftStartMinutes) : 0;
    const earlyOut = logoutTime ? Math.max(0, shiftEndMinutes - (logoutTime.getHours() * 60 + logoutTime.getMinutes())) : 0;

    let adherenceStatus = "On Time";
    if (record.status === "absent") adherenceStatus = "Absent";
    else if (lateIn > 0 && earlyOut > 0) adherenceStatus = "Late-In & Early-Out";
    else if (lateIn > 0) adherenceStatus = "Late-In";
    else if (earlyOut > 0) adherenceStatus = "Early-Out";

    const formatTimeLabel = (h: number, m: number) => {
      const period = h >= 12 ? "PM" : "AM";
      const displayH = h > 12 ? h - 12 : h === 0 ? 12 : h;
      return `${displayH}:${m.toString().padStart(2, "0")} ${period}`;
    };

    return {
      employee_name: `${emp.first_name} ${emp.last_name}`,
      date_day: `${format(dateObj, "MMM dd, yyyy")} (${format(dateObj, "EEEE")})`,
      shift_time: `${formatTimeLabel(shiftStartHour, shiftStartMin)} - ${formatTimeLabel(shiftEndHour, shiftEndMin)}`,
      actual_login: loginTime ? format(loginTime, "hh:mm a") : "-",
      actual_logout: logoutTime ? format(logoutTime, "hh:mm a") : "-",
      late_in: lateIn > 0 ? `${lateIn} min` : "-",
      early_out: earlyOut > 0 ? `${earlyOut} min` : "-",
      adherence_status: adherenceStatus,
    };
  });
}

async function getAdherenceTagsReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);
  const employees = await getEmployees(orgId, filters);

  // Get leave quotas
  const currentYear = new Date().getFullYear();
  const { data: leaveQuotas } = await supabase
    .from("leave_quota")
    .select("*")
    .eq("organization_id", orgId)
    .eq("year", currentYear);

  const quotaMap = new Map((leaveQuotas || []).map((q: any) => [q.employee_id, q]));

  // Calculate working days in period
  const workingDays = eachDayOfInterval({
    start: parseISO(startDate),
    end: parseISO(endDate),
  }).filter((d) => d.getDay() !== 0 && d.getDay() !== 6).length;

  // Group attendance by employee
  const empStats = new Map<string, any>();
  
  attendance.forEach((record: any) => {
    const empId = record.employee_id;
    if (!empStats.has(empId)) {
      empStats.set(empId, {
        employee_name: `${record.employees.first_name} ${record.employees.last_name}`,
        late_ins: 0,
        half_days: 0,
        absent_days: 0,
        incomplete_hours: 0,
        non_working_hours: 0,
        present_days: 0,
      });
    }
    const stats = empStats.get(empId);
    
    if (record.status === "late") { stats.late_ins++; stats.present_days++; }
    else if (record.status === "absent") { stats.absent_days++; }
    else { stats.present_days++; }

    if (record.check_in && record.check_out) {
      const hours = differenceInMinutes(parseISO(record.check_out), parseISO(record.check_in)) / 60;
      if (hours < 5) stats.half_days++;
      if (hours < 8) stats.incomplete_hours++;
    }
    if (!record.check_out && record.check_in) stats.incomplete_hours++;
  });

  // Add employees without attendance
  employees.forEach((emp: any) => {
    if (!empStats.has(emp.id)) {
      empStats.set(emp.id, {
        employee_name: `${emp.first_name} ${emp.last_name}`,
        late_ins: 0, half_days: 0, absent_days: 0, incomplete_hours: 0, non_working_hours: 0, present_days: 0,
      });
    }
  });

  const monthYear = format(parseISO(startDate), "MMM yyyy");

  return Array.from(empStats.entries()).map(([empId, stats]) => {
    const quota = quotaMap.get(empId);
    const totalQuota = quota
      ? (quota.annual_leaves || 0) + (quota.sick_leaves || 0) + (quota.casual_leaves || 0) + (quota.carry_forward || 0)
      : 0;
    const usedLeaves = quota
      ? (quota.used_annual || 0) + (quota.used_sick || 0) + (quota.used_casual || 0)
      : 0;

    return {
      month_year: monthYear,
      employee_name: stats.employee_name,
      late_ins: stats.late_ins,
      half_days: stats.half_days,
      absent_days: stats.absent_days,
      incomplete_hours: stats.incomplete_hours,
      non_working_hours: Math.max(0, workingDays - stats.present_days),
      total_quota: totalQuota,
      working_days: workingDays,
      other_leaves: stats.absent_days,
      consumed_leaves: usedLeaves,
      special_leaves: 0,
      remaining_quota: Math.max(0, totalQuota - usedLeaves),
    };
  });
}

async function getTimeSummaryReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);

  // Get daily report hours for productive hours
  const { data: dailyReports } = await supabase
    .from("daily_reports")
    .select("employee_id, report_date, daily_report_items(hours)")
    .eq("organization_id", orgId)
    .gte("report_date", startDate)
    .lte("report_date", endDate)
    .in("status", ["submitted", "reviewed"]);

  const productiveMap = new Map<string, number>();
  (dailyReports || []).forEach((r: any) => {
    const key = `${r.employee_id}-${r.report_date}`;
    const hours = (r.daily_report_items || []).reduce((s: number, i: any) => s + Number(i.hours || 0), 0);
    productiveMap.set(key, hours);
  });

  return attendance.map((record: any) => {
    const totalMins = record.check_in && record.check_out
      ? differenceInMinutes(parseISO(record.check_out), parseISO(record.check_in))
      : 0;
    const breakMins = record.break_duration || 0;
    const productiveKey = `${record.employee_id}-${record.date}`;
    const productiveHours = productiveMap.get(productiveKey) || (totalMins > 0 ? (totalMins - breakMins) / 60 : 0);

    let presentStatus = "Present";
    if (record.status === "absent") presentStatus = "Absent";
    else if (record.status === "late") presentStatus = "Late";
    else if (!record.check_out) presentStatus = "Incomplete";

    return {
      date: record.date ? format(parseISO(record.date), "MMM dd, yyyy") : "-",
      employee_name: `${record.employees.first_name} ${record.employees.last_name}`,
      office_name: record.employees.reporting_office || record.employees.reporting_office_location || "Main Office",
      check_in: record.check_in ? format(parseISO(record.check_in), "hh:mm a") : "-",
      check_out: record.check_out ? format(parseISO(record.check_out), "hh:mm a") : "-",
      present_status: presentStatus,
      productive_hours: `${productiveHours.toFixed(1)}h`,
      break_time: `${breakMins} min`,
    };
  });
}

async function getInterestingReport(orgId: string, filters: ReportFilterValues) {
  const employees = await getEmployees(orgId, filters);

  // Get manager names
  const managerIds = [...new Set(employees.map((e: any) => e.reports_to).filter(Boolean))];
  const { data: managers } = managerIds.length > 0
    ? await supabase.from("employees").select("id, first_name, last_name").in("id", managerIds)
    : { data: [] };
  const managerMap = new Map((managers || []).map((m: any) => [m.id, `${m.first_name} ${m.last_name}`]));

  // Get personal info for marital status
  const { data: personalInfo } = await supabase
    .from("employee_personal_info")
    .select("employee_id, marital_status")
    .in("employee_id", employees.map((e: any) => e.id));
  const maritalMap = new Map((personalInfo || []).map((p: any) => [p.employee_id, p.marital_status]));

  // Get department leaders to check lead-of-accounts
  const { data: deptLeaders } = await supabase
    .from("department_leaders")
    .select("user_id, department")
    .eq("organization_id", orgId);
  const leaderSet = new Set((deptLeaders || []).filter((dl: any) => dl.department === "accounts").map((dl: any) => dl.user_id));

  return employees.map((emp: any) => ({
    employee_name: `${emp.first_name} ${emp.last_name}`,
    department: emp.department || "-",
    designation: emp.designation || "-",
    manager_name: managerMap.get(emp.reports_to) || "Not assigned",
    panel_activity: emp.employee_role || "professional",
    lead_of_accounts: leaderSet.has(emp.user_id) ? "Yes" : "No",
    marital_status: maritalMap.get(emp.id) || "Not specified",
  }));
}

async function getRamadanMealReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);

  return attendance
    .filter((r: any) => r.check_in)
    .map((record: any) => ({
      date: record.date ? format(parseISO(record.date), "MMM dd, yyyy") : "-",
      employee_name: `${record.employees.first_name} ${record.employees.last_name}`,
      check_in_time: record.check_in ? format(parseISO(record.check_in), "hh:mm a") : "-",
    }));
}

async function getPerformanceReviewReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const employees = await getEmployees(orgId, filters);
  if (employees.length === 0) return [];

  // Filter by manager if specified
  let filteredEmployees = employees;
  if (filters.manager) {
    filteredEmployees = employees.filter((e: any) => e.reports_to === filters.manager);
  }

  const employeeIds = filteredEmployees.map((e: any) => e.id);

  // Get attendance for adherence score
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);
  const empAttendance = new Map<string, { total: number; onTime: number }>();
  attendance.forEach((r: any) => {
    if (!empAttendance.has(r.employee_id)) empAttendance.set(r.employee_id, { total: 0, onTime: 0 });
    const stats = empAttendance.get(r.employee_id)!;
    stats.total++;
    if (r.status !== "late" && r.status !== "absent") stats.onTime++;
  });

  // Get KPI feedback
  const { data: feedback } = await (supabase as any)
    .from("employee_monthly_feedback")
    .select("employee_id, kpi_ratings")
    .eq("organization_id", orgId)
    .in("employee_id", employeeIds)
    .order("created_at", { ascending: false });

  const kpiMap = new Map<string, number>();
  (feedback || []).forEach((f: any) => {
    if (!kpiMap.has(f.employee_id) && f.kpi_ratings && typeof f.kpi_ratings === "object") {
      const ratings = Object.values(f.kpi_ratings as Record<string, number>).filter((r): r is number => typeof r === "number");
      if (ratings.length > 0) {
        kpiMap.set(f.employee_id, ratings.reduce((a, b) => a + b, 0) / ratings.length);
      }
    }
  });

  return filteredEmployees.map((emp: any) => {
    const att = empAttendance.get(emp.id);
    const adherenceScore = att && att.total > 0 ? Math.round((att.onTime / att.total) * 100) : 100;
    const kpiScore = kpiMap.get(emp.id) ? Math.round((kpiMap.get(emp.id)! / 5) * 100) : 0;
    const totalScore = Math.round((adherenceScore + kpiScore) / 2);

    let status = "Meets Expectations";
    if (totalScore >= 90) status = "Exceeds Expectations";
    else if (totalScore >= 70) status = "Meets Expectations";
    else if (totalScore >= 50) status = "Needs Improvement";
    else status = "Below Expectations";

    return {
      employee_name: `${emp.first_name} ${emp.last_name} (${emp.employee_code || emp.id.substring(0, 8)})`,
      adherence_score: `${adherenceScore}%`,
      kpi_score: kpiScore > 0 ? `${kpiScore}%` : "N/A",
      total_score: `${totalScore}%`,
      status,
    };
  });
}

async function getTechStackStats(orgId: string) {
  const { data: employees } = await supabase
    .from("employees")
    .select("id")
    .eq("organization_id", orgId)
    .eq("status", "active");

  if (!employees || employees.length === 0) return [{ technology: "No data", employee_count: 0 }];

  const { data: techStack } = await supabase
    .from("employee_tech_stack")
    .select("employee_id, category, technologies")
    .in("employee_id", employees.map((e: any) => e.id));

  if (!techStack || techStack.length === 0) return [{ technology: "No tech stack data", employee_count: 0 }];

  const techCounts = new Map<string, Set<string>>();
  techStack.forEach((ts: any) => {
    (ts.technologies || []).forEach((tech: string) => {
      if (!techCounts.has(tech)) techCounts.set(tech, new Set());
      techCounts.get(tech)!.add(ts.employee_id);
    });
  });

  return Array.from(techCounts.entries())
    .map(([tech, empSet]) => ({ technology: tech, employee_count: empSet.size }))
    .sort((a, b) => b.employee_count - a.employee_count);
}

// ====== PROJECTS REPORTS ======

async function getProjectActivityReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  let q = supabase
    .from("daily_reports")
    .select(`
      id, employee_id, report_date,
      daily_report_items(hours, project_id, project_name),
      employee:employees!inner(id, first_name, last_name, reports_to)
    `)
    .eq("organization_id", orgId)
    .gte("report_date", startDate)
    .lte("report_date", endDate)
    .in("status", ["submitted", "reviewed"]);

  if (filters.employee) q = q.eq("employee_id", filters.employee);

  const { data: reports } = await q;

  // Calculate total hours for percentage
  let grandTotalHours = 0;
  const employeeActivity = new Map<string, any>();

  (reports || []).forEach((report: any) => {
    (report.daily_report_items || []).forEach((item: any) => {
      if (filters.project && item.project_id !== filters.project) return;
      const empId = report.employee_id;
      if (!employeeActivity.has(empId)) {
        employeeActivity.set(empId, {
          employee_name: `${report.employee.first_name} ${report.employee.last_name}`,
          reports_to: report.employee.reports_to,
          time_spent: 0,
        });
      }
      const hours = Number(item.hours || 0);
      employeeActivity.get(empId).time_spent += hours;
      grandTotalHours += hours;
    });
  });

  // Get manager names
  const managerIds = [...new Set(Array.from(employeeActivity.values()).map((a: any) => a.reports_to).filter(Boolean))];
  const { data: managers } = managerIds.length > 0
    ? await supabase.from("employees").select("id, first_name, last_name").in("id", managerIds)
    : { data: [] };
  const managerMap = new Map((managers || []).map((m: any) => [m.id, `${m.first_name} ${m.last_name}`]));

  return Array.from(employeeActivity.values()).map((a) => {
    const pct = grandTotalHours > 0 ? Math.round((a.time_spent / grandTotalHours) * 100) : 0;
    return {
      employee_name: a.employee_name,
      line_management: managerMap.get(a.reports_to) || "Not assigned",
      time_spent: `${a.time_spent.toFixed(1)}h`,
      time_percentage: `${pct}%`,
      productivity_status: a.time_spent > 0 ? "Active" : "Idle",
    };
  });
}

async function getProjectStatsReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  let projectQuery = supabase.from("projects").select("*").eq("organization_id", orgId);
  if (filters.project) projectQuery = projectQuery.eq("id", filters.project);
  const { data: projects } = await projectQuery;

  if (!projects || projects.length === 0) return [];

  // Get daily report items by week
  const { data: reportItems } = await supabase
    .from("daily_report_items")
    .select("project_id, hours, report:daily_reports!inner(report_date, organization_id, status)")
    .eq("report.organization_id", orgId)
    .in("report.status", ["submitted", "reviewed"])
    .gte("report.report_date", startDate)
    .lte("report.report_date", endDate);

  // Get tech resources
  const { data: techStack } = await supabase
    .from("project_tech_stack")
    .select("project_id, technology_name");

  const projectTech = new Map<string, string[]>();
  (techStack || []).forEach((t: any) => {
    if (!projectTech.has(t.project_id)) projectTech.set(t.project_id, []);
    projectTech.get(t.project_id)!.push(t.technology_name);
  });

  return projects.map((project: any) => {
    const items = (reportItems || []).filter((i: any) => i.project_id === project.id);
    const totalHours = items.reduce((s: number, i: any) => s + Number(i.hours || 0), 0);

    // Day-wise breakdown
    const dayMap = new Map<string, number>();
    items.forEach((i: any) => {
      const date = (i.report as any)?.report_date || "";
      dayMap.set(date, (dayMap.get(date) || 0) + Number(i.hours || 0));
    });
    const maxDay = Array.from(dayMap.entries()).sort((a, b) => b[1] - a[1])[0];

    return {
      week_date: `${format(parseISO(startDate), "MMM dd")} - ${format(parseISO(endDate), "MMM dd")}`,
      day_breakdown: dayMap.size > 0 ? `${dayMap.size} active days` : "No activity",
      max_engagement: maxDay ? `${maxDay[1].toFixed(1)}h on ${maxDay[0]}` : "-",
      tech_resources: (projectTech.get(project.id) || []).join(", ") || "-",
      status: project.status,
    };
  });
}

async function getProjectCreationSummary(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  let q = supabase
    .from("projects")
    .select("*, client:clients(name)")
    .eq("organization_id", orgId)
    .gte("created_at", startDate)
    .lte("created_at", endDate);

  if (filters.client) q = q.eq("client_id", filters.client);
  const { data: projects } = await q;

  const totalCount = (projects || []).length;
  const durationDays = differenceInDays(parseISO(endDate), parseISO(startDate));

  return (projects || []).map((project: any) => ({
    duration: `${durationDays} days`,
    total_projects: totalCount,
    project_name: project.name,
    client_name: project.client?.name || "-",
    status: project.status,
  }));
}

async function getProjectTechStack(orgId: string, filters: ReportFilterValues) {
  let projectQuery = supabase.from("projects").select("id, name, status, client:clients(name)").eq("organization_id", orgId);
  if (filters.project) projectQuery = projectQuery.eq("id", filters.project);
  const { data: projects } = await projectQuery;

  const { data: techStack } = await supabase
    .from("project_tech_stack")
    .select("project_id, technology_name, category");

  const projectTechMap = new Map<string, { backend: string[] }>();
  (techStack || []).forEach((tech: any) => {
    if (!projectTechMap.has(tech.project_id)) projectTechMap.set(tech.project_id, { backend: [] });
    const pt = projectTechMap.get(tech.project_id)!;
    pt.backend.push(tech.technology_name);
  });

  const totalCount = (projects || []).length;

  return (projects || []).map((project: any) => {
    const tech = projectTechMap.get(project.id);
    return {
      project_name: project.name,
      project_count: totalCount,
      backend: tech?.backend.join(", ") || "-",
      client_name: project.client?.name || "-",
      status: project.status,
    };
  });
}

async function getCurrentActiveProjects(orgId: string, filters: ReportFilterValues) {
  let q = supabase
    .from("projects")
    .select("*, client:clients(name)")
    .eq("organization_id", orgId)
    .eq("status", "active");
  if (filters.client) q = q.eq("client_id", filters.client);
  const { data: projects } = await q;

  // Get assigned managers
  const { data: assignments } = await supabase
    .from("project_assignments")
    .select("project_id, employee:employees!inner(id, first_name, last_name, employee_role)")
    .eq("employee.organization_id", orgId);

  const projectManagers = new Map<string, string>();
  (assignments || []).forEach((a: any) => {
    if (["project_manager", "engagement_manager", "team_lead"].includes(a.employee?.employee_role)) {
      projectManagers.set(a.project_id, `${a.employee.first_name} ${a.employee.last_name}`);
    }
  });

  // Get tech stack
  const { data: techStack } = await supabase
    .from("project_tech_stack")
    .select("project_id, technology_name");
  const projectTech = new Map<string, string[]>();
  (techStack || []).forEach((t: any) => {
    if (!projectTech.has(t.project_id)) projectTech.set(t.project_id, []);
    projectTech.get(t.project_id)!.push(t.technology_name);
  });

  // Get hours for completion estimate
  const { data: reportItems } = await supabase
    .from("daily_report_items")
    .select("project_id, hours, report:daily_reports!inner(organization_id, status)")
    .eq("report.organization_id", orgId)
    .in("report.status", ["submitted", "reviewed"]);

  const projectHours = new Map<string, number>();
  (reportItems || []).forEach((item: any) => {
    if (item.project_id) projectHours.set(item.project_id, (projectHours.get(item.project_id) || 0) + Number(item.hours || 0));
  });

  return (projects || []).map((project: any) => {
    const totalHours = projectHours.get(project.id) || 0;
    const capacity = project.capacity_required || 1000;
    const completion = Math.min(100, Math.round((totalHours / capacity) * 100));

    return {
      project_name: project.name,
      client_name: project.client?.name || "-",
      assigned_manager: projectManagers.get(project.id) || "Not assigned",
      team_size: project.allocated_employees || 0,
      start_date: project.start_date ? format(parseISO(project.start_date), "MMM dd, yyyy") : "-",
      current_phase: project.status,
      tech_stack: (projectTech.get(project.id) || []).slice(0, 4).join(", ") || "-",
      completion: `${completion}%`,
    };
  });
}

// ====== MANAGERS REPORTS ======

async function getTimeCommitmentReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  // Get projects with managers
  let projectQuery = supabase
    .from("projects")
    .select("*, client:clients(name)")
    .eq("organization_id", orgId);
  if (filters.project) projectQuery = projectQuery.eq("id", filters.project);
  const { data: projects } = await projectQuery;

  // Get project assignments to find managers
  const { data: assignments } = await supabase
    .from("project_assignments")
    .select("project_id, employee:employees!inner(id, first_name, last_name, employee_role)")
    .eq("employee.organization_id", orgId);

  const projectManagers = new Map<string, string>();
  (assignments || []).forEach((a: any) => {
    if (["project_manager", "engagement_manager", "team_lead"].includes(a.employee?.employee_role)) {
      if (filters.manager && a.employee.id !== filters.manager) return;
      projectManagers.set(a.project_id, `${a.employee.first_name} ${a.employee.last_name}`);
    }
  });

  // Get hours per project
  const { data: reportItems } = await supabase
    .from("daily_report_items")
    .select("project_id, hours, report:daily_reports!inner(report_date, organization_id, status)")
    .eq("report.organization_id", orgId)
    .in("report.status", ["submitted", "reviewed"])
    .gte("report.report_date", startDate)
    .lte("report.report_date", endDate);

  const projectHours = new Map<string, number>();
  (reportItems || []).forEach((item: any) => {
    if (item.project_id) projectHours.set(item.project_id, (projectHours.get(item.project_id) || 0) + Number(item.hours || 0));
  });

  return (projects || [])
    .filter((p: any) => !filters.manager || projectManagers.has(p.id))
    .map((project: any) => ({
      project_name: project.name,
      date: project.start_date ? format(parseISO(project.start_date), "MMM dd, yyyy") : "-",
      creation_date: project.created_at ? format(parseISO(project.created_at), "MMM dd, yyyy") : "-",
      committed_hours: `${(project.capacity_required || 0)}h`,
      allocated_hours: `${(projectHours.get(project.id) || 0).toFixed(1)}h`,
      manager_name: projectManagers.get(project.id) || "Not assigned",
    }));
}

async function getManagersTeamReport(orgId: string, filters: ReportFilterValues) {
  let q = supabase
    .from("employees")
    .select("*")
    .eq("organization_id", orgId)
    .in("employee_role", ["team_lead", "project_manager", "engagement_manager"]);

  if (filters.manager) q = q.eq("id", filters.manager);

  const { data: managers } = await q;

  // Get all employees
  const { data: allEmployees } = await supabase
    .from("employees")
    .select("*")
    .eq("organization_id", orgId);

  // Get project assignments
  const { data: assignments } = await supabase
    .from("project_assignments")
    .select("employee_id, project:projects!inner(name)")
    .eq("project.organization_id", orgId)
    .eq("project.status", "active");

  const empProjects = new Map<string, string[]>();
  (assignments || []).forEach((a: any) => {
    if (!empProjects.has(a.employee_id)) empProjects.set(a.employee_id, []);
    empProjects.get(a.employee_id)!.push(a.project.name);
  });

  const results: any[] = [];
  (managers || []).forEach((manager: any) => {
    const team = (allEmployees || []).filter((e: any) => e.reports_to === manager.id);
    team.forEach((member: any) => {
      const projects = empProjects.get(member.id) || [];
      results.push({
        member_name: `${member.first_name} ${member.last_name}`,
        designation: member.designation || "-",
        assigned_projects: projects.length > 0 ? projects.join(", ") : "No active projects",
        productive_status: projects.length > 0 ? "Engaged" : "Free",
      });
    });
    if (team.length === 0) {
      results.push({
        member_name: `(No team members for ${manager.first_name} ${manager.last_name})`,
        designation: "-",
        assigned_projects: "-",
        productive_status: "-",
      });
    }
  });

  return results;
}

async function getManagersSnapshotReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  let q = supabase
    .from("employees")
    .select("*")
    .eq("organization_id", orgId)
    .in("employee_role", ["team_lead", "project_manager", "engagement_manager"]);

  if (filters.manager) q = q.eq("id", filters.manager);

  const { data: managers } = await q;

  const { data: allEmployees } = await supabase
    .from("employees")
    .select("*")
    .eq("organization_id", orgId);

  // Get project assignments
  const { data: assignments } = await supabase
    .from("project_assignments")
    .select("employee_id, project:projects!inner(name, status)")
    .eq("project.organization_id", orgId);

  const empProjects = new Map<string, { name: string; status: string }[]>();
  (assignments || []).forEach((a: any) => {
    if (!empProjects.has(a.employee_id)) empProjects.set(a.employee_id, []);
    empProjects.get(a.employee_id)!.push({ name: a.project.name, status: a.project.status });
  });

  // Get productive hours
  const { data: dailyReports } = await supabase
    .from("daily_reports")
    .select("employee_id, daily_report_items(hours)")
    .eq("organization_id", orgId)
    .gte("report_date", startDate)
    .lte("report_date", endDate)
    .in("status", ["submitted", "reviewed"]);

  const empHours = new Map<string, number>();
  (dailyReports || []).forEach((r: any) => {
    const hours = (r.daily_report_items || []).reduce((s: number, i: any) => s + Number(i.hours || 0), 0);
    empHours.set(r.employee_id, (empHours.get(r.employee_id) || 0) + hours);
  });

  const results: any[] = [];
  (managers || []).forEach((manager: any) => {
    const team = (allEmployees || []).filter((e: any) => e.reports_to === manager.id);
    team.forEach((member: any) => {
      const projects = empProjects.get(member.id) || [];
      const activeProjects = projects.filter((p) => p.status === "active");
      const hours = empHours.get(member.id) || 0;

      results.push({
        member_name: `${member.first_name} ${member.last_name}`,
        designation: member.designation || "-",
        role: member.employee_role || "professional",
        assigned_project: activeProjects.length > 0 ? activeProjects.map((p) => p.name).join(", ") : "None",
        free_status: activeProjects.length > 0 ? "Engaged" : "Free",
        productivity: hours > 0 ? `${hours.toFixed(1)}h logged` : "No logs",
      });
    });
    if (team.length === 0) {
      results.push({
        member_name: `(No team for ${manager.first_name} ${manager.last_name})`,
        designation: "-", role: "-", assigned_project: "-", free_status: "-", productivity: "-",
      });
    }
  });

  return results;
}

// ====== CLIENTS REPORTS ======

async function getTotalClients(orgId: string) {
  const { data: clients } = await supabase.from("clients").select("*").eq("organization_id", orgId);
  const { data: projects } = await supabase.from("projects").select("client_id").eq("organization_id", orgId);

  const projectCounts = new Map<string, number>();
  (projects || []).forEach((p: any) => {
    if (p.client_id) projectCounts.set(p.client_id, (projectCounts.get(p.client_id) || 0) + 1);
  });

  return (clients || []).map((client: any) => ({
    client_name: client.name,
    company: client.company || "-",
    industry: client.industry || "-",
    status: client.status,
    project_count: projectCounts.get(client.id) || 0,
  }));
}

async function getActiveClients(orgId: string) {
  const { data: clients } = await supabase.from("clients").select("*").eq("organization_id", orgId).eq("status", "active");
  const { data: projects } = await supabase.from("projects").select("client_id, status").eq("organization_id", orgId).eq("status", "active");

  const { data: reportItems } = await supabase
    .from("daily_report_items")
    .select("project_id, hours, report:daily_reports!inner(organization_id, status)")
    .eq("report.organization_id", orgId)
    .in("report.status", ["submitted", "reviewed"]);

  const { data: allProjects } = await supabase.from("projects").select("id, client_id").eq("organization_id", orgId);
  const projectClientMap = new Map<string, string>();
  (allProjects || []).forEach((p: any) => { if (p.client_id) projectClientMap.set(p.id, p.client_id); });

  const clientHours = new Map<string, number>();
  (reportItems || []).forEach((item: any) => {
    const clientId = item.project_id ? projectClientMap.get(item.project_id) : null;
    if (clientId) clientHours.set(clientId, (clientHours.get(clientId) || 0) + Number(item.hours || 0));
  });

  const activeProjectCounts = new Map<string, number>();
  (projects || []).forEach((p: any) => {
    if (p.client_id) activeProjectCounts.set(p.client_id, (activeProjectCounts.get(p.client_id) || 0) + 1);
  });

  return (clients || []).map((client: any) => ({
    client_name: client.name,
    active_projects: activeProjectCounts.get(client.id) || 0,
    total_hours: `${(clientHours.get(client.id) || 0).toFixed(1)}h`,
    revenue: `$${((clientHours.get(client.id) || 0) * 100).toLocaleString()}`,
  }));
}

async function getInactiveClients(orgId: string) {
  const { data: clients } = await supabase.from("clients").select("*").eq("organization_id", orgId).eq("status", "inactive");
  const { data: projects } = await supabase.from("projects").select("client_id, name, updated_at").eq("organization_id", orgId).order("updated_at", { ascending: false });

  const clientProjects = new Map<string, any>();
  (projects || []).forEach((p: any) => { if (p.client_id && !clientProjects.has(p.client_id)) clientProjects.set(p.client_id, p); });

  return (clients || []).map((client: any) => {
    const lastProject = clientProjects.get(client.id);
    return {
      client_name: client.name,
      last_project: lastProject?.name || "None",
      last_active: lastProject?.updated_at ? format(parseISO(lastProject.updated_at), "MMM dd, yyyy") : "-",
      total_projects: (projects || []).filter((p: any) => p.client_id === client.id).length,
    };
  });
}

async function getClientProfile(orgId: string, filters: ReportFilterValues) {
  let q = supabase.from("clients").select("*").eq("organization_id", orgId);
  if (filters.client) q = q.eq("id", filters.client);
  const { data: clients } = await q;

  const { data: projects } = await supabase.from("projects").select("client_id, name, allocated_employees").eq("organization_id", orgId);

  const { data: reportItems } = await supabase
    .from("daily_report_items")
    .select("project_id, hours, report:daily_reports!inner(organization_id, status)")
    .eq("report.organization_id", orgId)
    .in("report.status", ["submitted", "reviewed"]);

  const { data: allProjects } = await supabase.from("projects").select("id, client_id").eq("organization_id", orgId);
  const projectClientMap = new Map<string, string>();
  (allProjects || []).forEach((p: any) => { if (p.client_id) projectClientMap.set(p.id, p.client_id); });

  const clientHours = new Map<string, number>();
  (reportItems || []).forEach((item: any) => {
    const clientId = item.project_id ? projectClientMap.get(item.project_id) : null;
    if (clientId) clientHours.set(clientId, (clientHours.get(clientId) || 0) + Number(item.hours || 0));
  });

  return (clients || []).map((client: any) => {
    const clientProjects = (projects || []).filter((p: any) => p.client_id === client.id);
    const teamMembers = clientProjects.reduce((sum: number, p: any) => sum + (p.allocated_employees || 0), 0);
    return {
      client_name: client.name,
      contact: client.email || client.phone || "-",
      projects: clientProjects.length,
      team_members: teamMembers,
      total_hours: `${(clientHours.get(client.id) || 0).toFixed(1)}h`,
    };
  });
}

async function getNewClients(orgId: string, startDate: string, endDate: string) {
  const { data: clients } = await supabase.from("clients").select("*").eq("organization_id", orgId).gte("created_at", startDate).lte("created_at", endDate);
  const { data: projects } = await supabase.from("projects").select("client_id, name, created_at").eq("organization_id", orgId).order("created_at", { ascending: true });

  const firstProjects = new Map<string, string>();
  (projects || []).forEach((p: any) => { if (p.client_id && !firstProjects.has(p.client_id)) firstProjects.set(p.client_id, p.name); });

  return (clients || []).map((client: any) => ({
    client_name: client.name,
    added_date: client.created_at ? format(parseISO(client.created_at), "MMM dd, yyyy") : "-",
    source: "Direct",
    first_project: firstProjects.get(client.id) || "None yet",
  }));
}

async function getTopClients(orgId: string) {
  const { data: clients } = await supabase.from("clients").select("*").eq("organization_id", orgId);
  const { data: projects } = await supabase.from("projects").select("id, client_id").eq("organization_id", orgId);

  const { data: reportItems } = await supabase
    .from("daily_report_items")
    .select("project_id, hours, report:daily_reports!inner(organization_id, status)")
    .eq("report.organization_id", orgId)
    .in("report.status", ["submitted", "reviewed"]);

  const projectClientMap = new Map<string, string>();
  (projects || []).forEach((p: any) => { if (p.client_id) projectClientMap.set(p.id, p.client_id); });

  const clientHours = new Map<string, number>();
  const projectCounts = new Map<string, number>();
  (reportItems || []).forEach((item: any) => {
    const clientId = item.project_id ? projectClientMap.get(item.project_id) : null;
    if (clientId) clientHours.set(clientId, (clientHours.get(clientId) || 0) + Number(item.hours || 0));
  });
  (projects || []).forEach((p: any) => { if (p.client_id) projectCounts.set(p.client_id, (projectCounts.get(p.client_id) || 0) + 1); });

  return (clients || [])
    .map((client: any) => ({ ...client, hours: clientHours.get(client.id) || 0, projects: projectCounts.get(client.id) || 0 }))
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 10)
    .map((client, index) => ({
      client_name: client.name,
      total_hours: `${client.hours.toFixed(1)}h`,
      project_count: client.projects,
      revenue: `$${(client.hours * 100).toLocaleString()}`,
      rank: index + 1,
    }));
}

async function getChurnedClients(orgId: string) {
  const { data: clients } = await supabase.from("clients").select("*").eq("organization_id", orgId).eq("status", "inactive");
  const { data: projects } = await supabase.from("projects").select("client_id, name, updated_at").eq("organization_id", orgId).order("updated_at", { ascending: false });

  const lastProjects = new Map<string, any>();
  (projects || []).forEach((p: any) => { if (p.client_id && !lastProjects.has(p.client_id)) lastProjects.set(p.client_id, p); });

  return (clients || []).map((client: any) => ({
    client_name: client.name,
    churn_date: client.updated_at ? format(parseISO(client.updated_at), "MMM dd, yyyy") : "-",
    reason: "No active projects",
    last_project: lastProjects.get(client.id)?.name || "None",
  }));
}

async function getUpsellReport(orgId: string, filters: ReportFilterValues) {
  let upsellQuery = supabase
    .from("upsells")
    .select("*, client:clients!upsells_client_id_fkey(id, name), project:projects!upsells_project_id_fkey(id, name)")
    .eq("organization_id", orgId);
  if (filters.client) upsellQuery = upsellQuery.eq("client_id", filters.client);

  const { data: upsells, error } = await upsellQuery;

  if (error || !upsells || upsells.length === 0) {
    let clientQuery = supabase.from("clients").select("*").eq("organization_id", orgId).eq("status", "active");
    if (filters.client) clientQuery = clientQuery.eq("id", filters.client);
    const { data: clients } = await clientQuery;

    if (!clients || clients.length === 0) return [{ client_name: "No active clients", opportunity: "-", upsell_type: "-", value: "-", status: "-" }];
    return clients.map((client: any) => ({
      client_name: client.name, opportunity: "Potential opportunity (no upsells logged)", upsell_type: "-", value: "-", status: "Not tracked",
    }));
  }

  return upsells.map((upsell: any) => ({
    client_name: upsell.client?.name || "Unknown",
    opportunity: upsell.title || upsell.description || "Upsell opportunity",
    upsell_type: upsell.type || "Service expansion",
    value: upsell.value ? `$${Number(upsell.value).toLocaleString()}` : "-",
    status: upsell.status || "Potential",
  }));
}

// ====== EMPLOYEES REPORTS ======

async function getIncidentsReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const { data: incidents } = await supabase.from("incidents").select("*").eq("organization_id", orgId).gte("created_at", startDate).lte("created_at", endDate);
  const { data: employees } = await supabase.from("employees").select("id, first_name, last_name, department").eq("organization_id", orgId);

  const employeeMap = new Map((employees || []).map((e: any) => [e.id, e]));
  let filteredIncidents = incidents || [];

  if (filters.department || filters.employee) {
    filteredIncidents = filteredIncidents.filter((incident: any) => {
      const emp = employeeMap.get(incident.reported_by);
      if (filters.department && emp?.department !== filters.department) return false;
      if (filters.employee && incident.reported_by !== filters.employee) return false;
      return true;
    });
  }

  return filteredIncidents.map((incident: any) => {
    const emp = employeeMap.get(incident.reported_by);
    return {
      employee_name: emp ? `${emp.first_name} ${emp.last_name}` : "Unknown",
      incident_type: incident.title,
      severity: incident.severity,
      status: incident.status,
      resolution: incident.resolved_at ? "Resolved" : "Pending",
    };
  });
}

async function getHeadcountReport(orgId: string, filters: ReportFilterValues) {
  let q = supabase.from("employees").select("*").eq("organization_id", orgId);
  if (filters.department) q = q.eq("department", filters.department as any);
  const { data: employees } = await q;

  const deptStats = new Map<string, any>();
  (employees || []).forEach((emp: any) => {
    const key = `${emp.department}-${emp.employee_role || "professional"}`;
    if (!deptStats.has(key)) {
      deptStats.set(key, { department: emp.department, role: emp.employee_role || "professional", headcount: 0, active: 0, on_leave: 0 });
    }
    const stats = deptStats.get(key);
    stats.headcount++;
    if (emp.status === "active") stats.active++;
    if (emp.status === "on_leave") stats.on_leave++;
  });

  return Array.from(deptStats.values());
}

async function getEmployeeSkillsReport(orgId: string, filters: ReportFilterValues) {
  const employees = await getEmployees(orgId, filters);
  if (employees.length === 0) return [{ employee_name: "No employees", skill: "-", category: "-", proficiency: "-" }];

  const { data: techStack } = await supabase.from("employee_tech_stack").select("employee_id, category, technologies, proficiency_level").in("employee_id", employees.map((e: any) => e.id));
  const empMap = new Map(employees.map((e: any) => [e.id, `${e.first_name} ${e.last_name}`]));

  if (!techStack || techStack.length === 0) {
    return employees.map((emp: any) => ({ employee_name: `${emp.first_name} ${emp.last_name}`, skill: "No skills assigned", category: "-", proficiency: "-" }));
  }

  const result: any[] = [];
  techStack.forEach((ts: any) => {
    const empName = empMap.get(ts.employee_id) || "Unknown";
    (ts.technologies || []).forEach((tech: string) => {
      result.push({ employee_name: empName, skill: tech, category: ts.category || "General", proficiency: (ts.proficiency_level || "Intermediate").charAt(0).toUpperCase() + (ts.proficiency_level || "intermediate").slice(1) });
    });
  });

  employees.forEach((emp: any) => {
    const hasSkills = techStack.some((ts: any) => ts.employee_id === emp.id && ts.technologies?.length > 0);
    if (!hasSkills) result.push({ employee_name: `${emp.first_name} ${emp.last_name}`, skill: "No skills assigned", category: "-", proficiency: "-" });
  });

  return result;
}

async function getEmployeesTrackingReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);
  const employeeStats = new Map<string, any>();

  attendance.forEach((record: any) => {
    const empId = record.employee_id;
    if (!employeeStats.has(empId)) {
      employeeStats.set(empId, { employee_name: `${record.employees.first_name} ${record.employees.last_name}`, total_hours: 0, days: 0, check_ins: [] as string[] });
    }
    const stats = employeeStats.get(empId);
    stats.days++;
    if (record.check_in) stats.check_ins.push(format(parseISO(record.check_in), "HH:mm"));
    if (record.check_in && record.check_out) stats.total_hours += differenceInMinutes(parseISO(record.check_out), parseISO(record.check_in)) / 60;
  });

  return Array.from(employeeStats.values()).map((stats) => {
    const avgCheckIn = stats.check_ins.length > 0
      ? stats.check_ins.reduce((sum: number, t: string) => { const [h, m] = t.split(":").map(Number); return sum + h * 60 + m; }, 0) / stats.check_ins.length
      : 0;
    const avgHour = Math.floor(avgCheckIn / 60);
    const avgMin = Math.round(avgCheckIn % 60);
    return {
      employee_name: stats.employee_name,
      login_pattern: avgCheckIn > 0 ? `Avg ${avgHour}:${avgMin.toString().padStart(2, "0")} AM` : "No data",
      avg_hours: stats.days > 0 ? `${(stats.total_hours / stats.days).toFixed(1)}h` : "0h",
      trend: stats.total_hours > stats.days * 7 ? "↑ Good" : "→ Average",
    };
  });
}

async function getCheckinCheckoutReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);
  return attendance.map((record: any) => ({
    employee_name: `${record.employees.first_name} ${record.employees.last_name}`,
    date: record.date ? format(parseISO(record.date), "MMM dd, yyyy") : "-",
    check_in: record.check_in ? format(parseISO(record.check_in), "hh:mm a") : "-",
    check_out: record.check_out ? format(parseISO(record.check_out), "hh:mm a") : "-",
    total_hours: record.check_in && record.check_out
      ? `${(differenceInMinutes(parseISO(record.check_out), parseISO(record.check_in)) / 60).toFixed(1)}h`
      : "-",
  }));
}

// ====== HR REPORTS ======

function formatEmployeeName(employee: any) {
  return `${employee.first_name} ${employee.last_name}`.trim();
}

function formatEmployeeStatus(status: string | null | undefined) {
  if (!status) return "-";
  return status
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getFormerEmployees(employees: any[]) {
  return employees.filter((employee) => ["terminated", "resigned", "inactive"].includes(employee.status));
}

async function getHRReport(orgId: string, reportType: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const employees = await getEmployees(orgId, filters);

  switch (reportType) {
    case "headcount":
    case "department-wise": {
      const grouped = employees.reduce((acc: Map<string, any>, employee: any) => {
        const department = employee.department || "unknown";
        if (!acc.has(department)) {
          acc.set(department, {
            department: department.toUpperCase(),
            total: 0,
            active: 0,
            inactive: 0,
            on_leave: 0,
          });
        }

        const stats = acc.get(department)!;
        stats.total += 1;
        if (employee.status === "active") stats.active += 1;
        if (employee.status === "inactive") stats.inactive += 1;
        if (employee.status === "on_leave") stats.on_leave += 1;

        return acc;
      }, new Map<string, any>());

      return Array.from(grouped.values()).sort((a, b) => a.department.localeCompare(b.department));
    }

    case "employee-status":
      return employees.map((employee: any) => ({
        employee_code: employee.employee_code,
        name: formatEmployeeName(employee),
        department: employee.department || "-",
        designation: employee.designation || "-",
        status: formatEmployeeStatus(employee.status),
        hire_date: employee.hire_date || "-",
      }));

    case "attendance-summary": {
      const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);

      return employees.map((employee: any) => {
        const employeeAttendance = attendance.filter((record: any) => record.employee_id === employee.id);
        return {
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          days_present: employeeAttendance.filter((record: any) => ["checked_in", "checked_out", "late"].includes(record.status)).length,
          days_late: employeeAttendance.filter((record: any) => record.status === "late").length,
          days_absent: employeeAttendance.filter((record: any) => record.status === "absent").length,
        };
      });
    }

    case "late-arrivals": {
      const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);
      const lateMap = new Map<string, number>();

      attendance.forEach((record: any) => {
        if (record.status === "late") {
          lateMap.set(record.employee_id, (lateMap.get(record.employee_id) || 0) + 1);
        }
      });

      return employees
        .filter((employee: any) => lateMap.has(employee.id))
        .map((employee: any) => ({
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          days_late: lateMap.get(employee.id) || 0,
        }));
    }

    case "stars-of-month": {
      const { data: stars } = await supabase
        .from("stars_of_month")
        .select("*, employee:employees!stars_of_month_employee_id_fkey(id, first_name, last_name, department), awarded_by_employee:employees!stars_of_month_awarded_by_fkey(first_name, last_name)")
        .eq("organization_id", orgId)
        .gte("month", startDate.substring(0, 7))
        .lte("month", endDate.substring(0, 7));

      const filteredStars = (stars || []).filter((star: any) => {
        if (filters.department && star.employee?.department !== filters.department) return false;
        if (filters.employee && star.employee?.id !== filters.employee) return false;
        return true;
      });

      return filteredStars.map((star: any) => ({
        month: star.month ? format(parseISO(`${star.month}-01`), "MMMM yyyy") : "-",
        employee_name: star.employee ? `${star.employee.first_name} ${star.employee.last_name}` : "Unknown",
        department: star.employee?.department || "-",
        awarded_by: star.awarded_by_employee ? `${star.awarded_by_employee.first_name} ${star.awarded_by_employee.last_name}` : "-",
        reason: star.reason || "-",
      }));
    }

    case "employment-type": {
      const { data: professionalInfo } = await supabase
        .from("employee_professional_info")
        .select("employee_id, employment_status")
        .in("employee_id", employees.map((employee: any) => employee.id));

      const employmentStatusMap = new Map((professionalInfo || []).map((item: any) => [item.employee_id, item.employment_status]));

      return employees.map((employee: any) => ({
        employee_code: employee.employee_code,
        name: formatEmployeeName(employee),
        department: employee.department || "-",
        status: formatEmployeeStatus(employmentStatusMap.get(employee.id) || employee.status),
      }));
    }

    case "leave-summary":
    case "leave-balance": {
      const { data: leaveQuotas } = await supabase
        .from("leave_quota")
        .select("*")
        .eq("organization_id", orgId)
        .in("employee_id", employees.map((employee: any) => employee.id));

      return employees.map((employee: any) => {
        const quota = (leaveQuotas || []).find((item: any) => item.employee_id === employee.id);
        const totalLeaves = (quota?.annual_leaves || 0) + (quota?.casual_leaves || 0) + (quota?.sick_leaves || 0);
        const usedLeaves = (quota?.used_annual || 0) + (quota?.used_casual || 0) + (quota?.used_sick || 0);

        return {
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          total_leaves: totalLeaves,
          used_leaves: usedLeaves,
          remaining_leaves: totalLeaves - usedLeaves,
          sick_leaves: quota?.sick_leaves || 0,
          casual_leaves: quota?.casual_leaves || 0,
        };
      });
    }

    case "penalty-summary": {
      const { data: penaltyData } = await supabase
        .from("penalties" as any)
        .select("*")
        .eq("organization_id", orgId)
        .eq("is_active", true);

      return (penaltyData || []).map((penalty: any) => ({
        name: penalty.name,
        type: penalty.penalty_type,
        deduction: penalty.deduction_amount ? `PKR ${penalty.deduction_amount}` : penalty.deduction_percentage ? `${penalty.deduction_percentage}%` : "-",
        threshold: penalty.late_threshold_minutes ? `${penalty.late_threshold_minutes} mins` : "-",
        status: penalty.is_active ? "Active" : "Inactive",
      }));
    }

    case "insurance-coverage": {
      const { data: perks } = await supabase
        .from("employee_perks")
        .select("employee_id, insurance_eligible")
        .in("employee_id", employees.map((employee: any) => employee.id));

      const perksMap = new Map((perks || []).map((item: any) => [item.employee_id, item.insurance_eligible]));

      return employees.map((employee: any) => ({
        employee_code: employee.employee_code,
        name: formatEmployeeName(employee),
        department: employee.department || "-",
        insurance_status: perksMap.get(employee.id) ? "Eligible" : "Not Eligible",
      }));
    }

    case "onboarding-progress": {
      const onboardingEmployees = employees.filter((employee: any) => {
        const inRange = !employee.hire_date || (employee.hire_date >= startDate && employee.hire_date <= endDate);
        return inRange && employee.onboarding_status && employee.onboarding_status !== "completed";
      });

      return onboardingEmployees.map((employee: any) => ({
        employee_code: employee.employee_code,
        name: formatEmployeeName(employee),
        department: employee.department || "-",
        onboarding_status: formatEmployeeStatus(employee.onboarding_status || "pending"),
        hire_date: employee.hire_date || "-",
      }));
    }

    default:
      return employees.map((employee: any) => ({
        employee_code: employee.employee_code,
        name: formatEmployeeName(employee),
        department: employee.department || "-",
        status: formatEmployeeStatus(employee.status),
      }));
  }
}

// ====== ACCOUNTS REPORTS ======
async function getAccountsReport(orgId: string, reportType: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  const employees = await getEmployees(orgId, filters);
  const attendance = await getAttendanceRecords(orgId, startDate, endDate, filters);

  const attendanceSummary = new Map<string, { present: number; absent: number; late: number; minutesWorked: number }>();

  attendance.forEach((record: any) => {
    if (!attendanceSummary.has(record.employee_id)) {
      attendanceSummary.set(record.employee_id, { present: 0, absent: 0, late: 0, minutesWorked: 0 });
    }

    const summary = attendanceSummary.get(record.employee_id)!;

    if (record.status === "absent") {
      summary.absent += 1;
    } else {
      summary.present += 1;
      if (record.status === "late") summary.late += 1;
    }

    if (record.check_in && record.check_out) {
      summary.minutesWorked += differenceInMinutes(parseISO(record.check_out), parseISO(record.check_in));
    }
  });

  switch (reportType) {
    case "adherence":
      return employees.map((employee: any) => {
        const summary = attendanceSummary.get(employee.id) || { present: 0, absent: 0, late: 0, minutesWorked: 0 };
        const totalDays = summary.present + summary.absent;

        return {
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          days_present: summary.present,
          days_late: summary.late,
          days_absent: summary.absent,
          adherence: totalDays > 0 ? `${Math.round((summary.present / totalDays) * 100)}%` : "0%",
        };
      });

    case "joining":
      return employees
        .filter((employee: any) => employee.hire_date && employee.hire_date >= startDate && employee.hire_date <= endDate)
        .map((employee: any) => ({
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          designation: employee.designation || "-",
          hire_date: employee.hire_date || "-",
          status: formatEmployeeStatus(employee.status),
        }));

    case "terminated":
      return employees
        .filter((employee: any) => employee.status === "terminated")
        .map((employee: any) => ({
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          designation: employee.designation || "-",
          termination_date: employee.termination_date || "-",
          exit_date: employee.exit_date || "-",
          reason: employee.termination_reason || "-",
        }));

    case "resigned":
      return employees
        .filter((employee: any) => employee.status === "resigned")
        .map((employee: any) => ({
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          designation: employee.designation || "-",
          termination_date: employee.termination_date || "-",
          exit_date: employee.exit_date || "-",
          reason: employee.termination_reason || "-",
        }));

    case "overtime":
      return employees.map((employee: any) => {
        const summary = attendanceSummary.get(employee.id) || { present: 0, absent: 0, late: 0, minutesWorked: 0 };
        const totalHours = summary.minutesWorked / 60;
        const regularHours = Math.min(totalHours, summary.present * 8);
        const overtimeHours = Math.max(0, totalHours - regularHours);

        return {
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          regular_hours: `${regularHours.toFixed(1)}h`,
          overtime_hours: `${overtimeHours.toFixed(1)}h`,
          total_hours: `${totalHours.toFixed(1)}h`,
        };
      });

    case "meal":
      return employees.map((employee: any) => {
        const summary = attendanceSummary.get(employee.id) || { present: 0, absent: 0, late: 0, minutesWorked: 0 };
        return {
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          days_present: summary.present,
          meal_count: summary.present,
          meal_status: summary.present > 0 ? "Eligible" : "No attendance",
        };
      });

    case "time-summary":
      return employees.map((employee: any) => {
        const summary = attendanceSummary.get(employee.id) || { present: 0, absent: 0, late: 0, minutesWorked: 0 };
        const totalDays = summary.present + summary.absent;
        return {
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          days_present: summary.present,
          days_absent: summary.absent,
          days_late: summary.late,
          attendance_rate: totalDays > 0 ? `${Math.round((summary.present / totalDays) * 100)}%` : "0%",
        };
      });

    case "permanent": {
      const { data: professionalInfo } = await supabase
        .from("employee_professional_info")
        .select("employee_id, employment_status")
        .in("employee_id", employees.map((employee: any) => employee.id));

      const professionalMap = new Map((professionalInfo || []).map((item: any) => [item.employee_id, item.employment_status]));

      return employees
        .filter((employee: any) => {
          const employmentStatus = professionalMap.get(employee.id);
          return employmentStatus === "permanent";
        })
        .map((employee: any) => ({
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          designation: employee.designation || "-",
          employment_status: "Permanent",
          hire_date: employee.hire_date || "-",
        }));
    }

    case "left":
      return getFormerEmployees(employees).map((employee: any) => ({
        employee_code: employee.employee_code,
        name: formatEmployeeName(employee),
        department: employee.department || "-",
        status: formatEmployeeStatus(employee.status),
        termination_date: employee.termination_date || "-",
        exit_date: employee.exit_date || "-",
        reason: employee.termination_reason || "-",
      }));

    case "ex-adherence":
      return getFormerEmployees(employees).map((employee: any) => {
        const summary = attendanceSummary.get(employee.id) || { present: 0, absent: 0, late: 0, minutesWorked: 0 };
        const totalDays = summary.present + summary.absent;

        return {
          employee_code: employee.employee_code,
          name: formatEmployeeName(employee),
          department: employee.department || "-",
          days_present: summary.present,
          days_late: summary.late,
          days_absent: summary.absent,
          adherence: totalDays > 0 ? `${Math.round((summary.present / totalDays) * 100)}%` : "0%",
        };
      });

    case "department": {
      const grouped = employees.reduce((acc: Map<string, any>, employee: any) => {
        const department = employee.department || "unknown";
        if (!acc.has(department)) {
          acc.set(department, {
            department: department.toUpperCase(),
            total_employees: 0,
            active: 0,
            on_leave: 0,
            inactive: 0,
            on_notice: 0,
            ex_employees: 0,
          });
        }

        const stats = acc.get(department)!;
        stats.total_employees += 1;
        if (employee.status === "active") stats.active += 1;
        if (employee.status === "on_leave") stats.on_leave += 1;
        if (employee.status === "inactive") stats.inactive += 1;
        if (employee.status === "on_notice_period") stats.on_notice += 1;
        if (["terminated", "resigned", "inactive"].includes(employee.status)) stats.ex_employees += 1;

        return acc;
      }, new Map<string, any>());

      return Array.from(grouped.values()).sort((a, b) => a.department.localeCompare(b.department));
    }

    default:
      return employees.map((employee: any) => ({
        employee_code: employee.employee_code,
        name: formatEmployeeName(employee),
        department: employee.department || "-",
        status: formatEmployeeStatus(employee.status),
      }));
  }
}

// Monthly summary helper (used by some pages directly)
async function getMonthlySummaryReport(orgId: string, startDate: string, endDate: string, filters: ReportFilterValues) {
  return getTimeSummaryReport(orgId, startDate, endDate, filters);
}
