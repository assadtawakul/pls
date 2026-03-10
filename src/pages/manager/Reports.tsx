import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  BarChart3, 
  Clock, 
  Target, 
  Users, 
  Calendar,
  AlertTriangle,
  Activity,
  MessageSquare,
  TrendingUp,
  LucideIcon,
  FileText,
  Briefcase,
} from "lucide-react";
import { ReportCard } from "@/components/director/reports/ReportCard";
import { ReportModal } from "@/components/director/reports/ReportModal";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useManagerTeam } from "@/hooks/useManagerTeam";
import { useProjects } from "@/hooks/useProjects";
import { useProjectAssignments } from "@/hooks/useProjectAssignments";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

type ReportColor = "blue" | "emerald" | "teal" | "amber" | "rose" | "cyan" | "purple" | "indigo" | "orange" | "lime" | "pink" | "violet";

interface Report {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  color: ReportColor;
  columns: { header: string; key: string }[];
  availableFilters: ("department" | "employee" | "project" | "client" | "status")[];
}

interface ReportGroup {
  title: string;
  icon: LucideIcon;
  reports: Report[];
}

const reportGroups: ReportGroup[] = [
  {
    title: "Productivity / Adherence Reports",
    icon: BarChart3,
    reports: [
      { 
        id: "productivity-report",
        title: "Productivity Report", 
        description: "Team productivity metrics and trends", 
        icon: BarChart3, 
        color: "blue",
        columns: [
          { header: "Employee", key: "employee_name" },
          { header: "Productive Hours", key: "productive_hours" },
          { header: "Avg Daily Hours", key: "avg_daily_hours" },
          { header: "Productivity %", key: "productivity_percentage" },
        ],
        availableFilters: ["employee"],
      },
      { 
        id: "time-summary-report",
        title: "Time Summary", 
        description: "Detailed time tracking summary", 
        icon: Clock, 
        color: "teal",
        columns: [
          { header: "Employee", key: "employee_name" },
          { header: "Working Days", key: "working_days" },
          { header: "Present", key: "present_days" },
          { header: "Absent", key: "absent_days" },
          { header: "WFH", key: "wfh_days" },
        ],
        availableFilters: ["employee"],
      },
      { 
        id: "adherence-report",
        title: "Adherence Report", 
        description: "Team adherence to schedules", 
        icon: Target, 
        color: "emerald",
        columns: [
          { header: "Employee", key: "employee_name" },
          { header: "Late Days", key: "late_days" },
          { header: "Early Days", key: "early_days" },
          { header: "Missed Checkout", key: "missed_checkout" },
          { header: "Half Days", key: "half_days" },
        ],
        availableFilters: ["employee"],
      },
    ],
  },
  {
    title: "Projects Reports",
    icon: Activity,
    reports: [
      { 
        id: "project-activity-report",
        title: "Project Activity Report", 
        description: "Activity logs across projects", 
        icon: Activity, 
        color: "orange",
        columns: [
          { header: "Project", key: "project_name" },
          { header: "Employee", key: "employee_name" },
          { header: "Time Spent", key: "time_spent" },
          { header: "Activity Count", key: "activity_count" },
          { header: "Date", key: "date" },
        ],
        availableFilters: ["project", "employee"],
      },
    ],
  },
  {
    title: "Clients Reports",
    icon: TrendingUp,
    reports: [
      { 
        id: "upsell-report",
        title: "Upsell Report", 
        description: "Client upsell opportunities and status", 
        icon: TrendingUp, 
        color: "pink",
        columns: [
          { header: "Client", key: "client_name" },
          { header: "Project", key: "project_name" },
          { header: "Opportunity", key: "opportunity" },
          { header: "Status", key: "status" },
          { header: "Value", key: "value" },
        ],
        availableFilters: ["client"],
      },
    ],
  },
];

export default function ManagerReports() {
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [activeTab, setActiveTab] = useState("subordinates");
  
  const { employee } = useCurrentEmployee();
  const { teamMembers: directReports } = useManagerTeam();
  const { projects } = useProjects();
  const { assignments } = useProjectAssignments();

  // Get projects where current user is PM
  const myManagedProjects = useMemo(() => {
    if (!employee?.id || !assignments) return [];
    const myProjectIds = assignments
      .filter(a => a.employee_id === employee.id && a.role === "project_manager")
      .map(a => a.project_id);
    return projects.filter(p => myProjectIds.includes(p.id));
  }, [projects, assignments, employee?.id]);

  const myProjectIds = useMemo(() => myManagedProjects.map(p => p.id), [myManagedProjects]);
  const directReportIds = useMemo(() => directReports.map(e => e.id), [directReports]);

  // Fetch subordinates' daily reports (full reports from direct reports)
  const { data: subordinateReports = [], isLoading: subReportsLoading } = useQuery({
    queryKey: ["manager-subordinate-reports", directReportIds],
    queryFn: async () => {
      if (directReportIds.length === 0) return [];
      const { data, error } = await supabase
        .from("daily_reports")
        .select(`
          *,
          employee:employees!daily_reports_employee_id_fkey(first_name, last_name, designation),
          items:daily_report_items(*)
        `)
        .in("employee_id", directReportIds)
        .order("report_date", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data || [];
    },
    enabled: directReportIds.length > 0,
  });

  // Fetch team reports (project-specific hours from all team members on PM's projects)
  const { data: teamReportItems = [], isLoading: teamReportsLoading } = useQuery({
    queryKey: ["manager-team-project-reports", myProjectIds],
    queryFn: async () => {
      if (myProjectIds.length === 0) return [];
      const { data, error } = await supabase
        .from("daily_report_items")
        .select(`
          *,
          report:daily_reports(employee_id, report_date, employee:employees!daily_reports_employee_id_fkey(first_name, last_name, designation))
        `)
        .in("project_id", myProjectIds)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
    enabled: myProjectIds.length > 0,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">
          Access reports for your subordinates and project teams
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="subordinates">
            <Users className="h-4 w-4 mr-2" />
            Subordinates Report
          </TabsTrigger>
          <TabsTrigger value="team">
            <Briefcase className="h-4 w-4 mr-2" />
            Team Reports
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <BarChart3 className="h-4 w-4 mr-2" />
            Analytics
          </TabsTrigger>
        </TabsList>

        {/* Subordinates Report - Full daily reports from direct reports */}
        <TabsContent value="subordinates" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Subordinates Daily Reports
              </CardTitle>
              <CardDescription>
                Full daily reports from your direct reports ({directReports.length} employees)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {subReportsLoading ? (
                <div className="text-center py-8">Loading...</div>
              ) : subordinateReports.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium">No reports yet</p>
                  <p className="text-sm">Daily reports from your direct reports will appear here</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Total Hours</TableHead>
                      <TableHead>Net Hours</TableHead>
                      <TableHead>Projects</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {subordinateReports.map((report: any) => (
                      <TableRow key={report.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-7 w-7">
                              <AvatarFallback className="text-xs">
                                {report.employee?.first_name?.[0]}{report.employee?.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm">
                                {report.employee?.first_name} {report.employee?.last_name}
                              </p>
                              <p className="text-xs text-muted-foreground">{report.employee?.designation}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{format(new Date(report.report_date), "MMM d, yyyy")}</TableCell>
                        <TableCell className="max-w-[200px] truncate">{report.title}</TableCell>
                        <TableCell><span className="font-semibold">{report.total_work_hours}h</span></TableCell>
                        <TableCell><span className="font-semibold text-primary">{report.net_work_hours}h</span></TableCell>
                        <TableCell>
                          <Badge variant="outline">{report.items?.length || 0} projects</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Team Reports - Project-specific hours from project teams */}
        <TabsContent value="team" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-primary" />
                Team Project Hours
              </CardTitle>
              <CardDescription>
                Project-specific hours from all team members on your {myManagedProjects.length} project(s)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {teamReportsLoading ? (
                <div className="text-center py-8">Loading...</div>
              ) : teamReportItems.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium">No project hours logged yet</p>
                  <p className="text-sm">Hours logged by team members on your projects will appear here</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Hours</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamReportItems.map((item: any) => {
                      const project = myManagedProjects.find(p => p.id === item.project_id);
                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-7 w-7">
                                <AvatarFallback className="text-xs">
                                  {item.report?.employee?.first_name?.[0]}{item.report?.employee?.last_name?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-medium text-sm">
                                {item.report?.employee?.first_name} {item.report?.employee?.last_name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{project?.name || item.project_name}</Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {item.report?.report_date ? format(new Date(item.report.report_date), "MMM d") : "—"}
                          </TableCell>
                          <TableCell>
                            <span className="font-semibold text-primary">{item.hours}h</span>
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate text-muted-foreground">
                            {item.description || "—"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analytics - Existing report cards */}
        <TabsContent value="analytics" className="mt-4 space-y-8">
          {reportGroups.map((group) => (
            <div key={group.title}>
              <div className="flex items-center gap-2 mb-4">
                <group.icon className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">{group.title}</h2>
                <Badge variant="secondary" className="ml-2">
                  {group.reports.length}
                </Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {group.reports.map((report) => (
                  <ReportCard
                    key={report.id}
                    title={report.title}
                    description={report.description}
                    icon={report.icon}
                    color={report.color}
                    onClick={() => setSelectedReport(report)}
                  />
                ))}
              </div>
            </div>
          ))}
        </TabsContent>
      </Tabs>

      {selectedReport && (
        <ReportModal
          open={!!selectedReport}
          onOpenChange={(open) => !open && setSelectedReport(null)}
          reportId={selectedReport.id}
          title={selectedReport.title}
          description={selectedReport.description}
          columns={selectedReport.columns}
          availableFilters={selectedReport.availableFilters}
        />
      )}
    </div>
  );
}
