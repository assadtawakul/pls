import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProjects } from "@/hooks/useProjects";
import { useProjectAssignments } from "@/hooks/useProjectAssignments";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useEmployees } from "@/hooks/useEmployees";
import { format } from "date-fns";
import { FolderKanban, Eye, Users, Briefcase, Clock, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProjectDetailModal } from "@/components/manager/ProjectDetailModal";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";

const statusColors: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  active: "default",
  on_hold: "secondary",
  completed: "outline",
  cancelled: "destructive",
};

export default function ManagerProjects() {
  const { projects, isLoading: projectsLoading } = useProjects();
  const { assignments, isLoading: assignmentsLoading } = useProjectAssignments();
  const { employee } = useCurrentEmployee();
  const { employees } = useEmployees();
  
  const [selectedProject, setSelectedProject] = useState<typeof projects[0] | null>(null);
  const [activeTab, setActiveTab] = useState("my-projects");

  // Get projects where current user is Project Manager
  const myManagedProjects = useMemo(() => {
    if (!employee?.id || !assignments) return [];
    
    const myProjectIds = assignments
      .filter(a => a.employee_id === employee.id && a.role === "project_manager")
      .map(a => a.project_id);
    
    return projects.filter(p => myProjectIds.includes(p.id));
  }, [projects, assignments, employee?.id]);

  // Get team members for my projects
  const myProjectTeamMembers = useMemo(() => {
    const projectIds = new Set(myManagedProjects.map(p => p.id));
    return assignments.filter(a => projectIds.has(a.project_id) && a.employee_id !== employee?.id);
  }, [myManagedProjects, assignments, employee?.id]);

  // Get project IDs for querying daily reports
  const myProjectIds = useMemo(() => myManagedProjects.map(p => p.id), [myManagedProjects]);

  // Fetch team report items (daily reports for my projects)
  const { data: teamReportItems = [], isLoading: reportsLoading } = useQuery({
    queryKey: ["manager-team-reports", myProjectIds],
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

  // Calculate project stats
  const projectStats = useMemo(() => {
    const stats: Record<string, { totalHours: number; entries: number }> = {};
    
    teamReportItems.forEach((item: any) => {
      if (!stats[item.project_id]) {
        stats[item.project_id] = { totalHours: 0, entries: 0 };
      }
      stats[item.project_id].totalHours += item.hours || 0;
      stats[item.project_id].entries += 1;
    });

    return stats;
  }, [teamReportItems]);

  // Get employee by ID helper
  const getEmployee = (id: string) => employees.find(e => e.id === id);

  const isLoading = projectsLoading || assignmentsLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Projects</h1>
        <p className="text-muted-foreground">
          Manage projects where you are the Project Manager
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-primary/10">
                <Briefcase className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{myManagedProjects.length}</p>
                <p className="text-sm text-muted-foreground">My Projects</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-success/10">
                <FolderKanban className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {myManagedProjects.filter(p => p.status === "active").length}
                </p>
                <p className="text-sm text-muted-foreground">Active Projects</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-info/10">
                <Users className="h-6 w-6 text-info" />
              </div>
              <div>
                <p className="text-2xl font-bold">{myProjectTeamMembers.length}</p>
                <p className="text-sm text-muted-foreground">Team Members</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-warning/10">
                <Clock className="h-6 w-6 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{teamReportItems.length}</p>
                <p className="text-sm text-muted-foreground">Report Entries</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="my-projects">
            <Briefcase className="h-4 w-4 mr-2" />
            My Projects
          </TabsTrigger>
          <TabsTrigger value="team-reports">
            <Clock className="h-4 w-4 mr-2" />
            Team Reports
          </TabsTrigger>
          <TabsTrigger value="project-stats">
            <BarChart3 className="h-4 w-4 mr-2" />
            Project Stats
          </TabsTrigger>
          <TabsTrigger value="team">
            <Users className="h-4 w-4 mr-2" />
            Team
          </TabsTrigger>
        </TabsList>

        <TabsContent value="my-projects" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FolderKanban className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Projects I Manage</CardTitle>
              </div>
              <CardDescription>
                {myManagedProjects.length} project{myManagedProjects.length !== 1 ? "s" : ""} under your management
              </CardDescription>
            </CardHeader>
            <CardContent>
              {myManagedProjects.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium">No projects yet</p>
                  <p className="text-sm">You'll see projects here when you're assigned as Project Manager</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Project Name</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Team Size</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {myManagedProjects.map((project) => {
                      const teamSize = assignments.filter(a => a.project_id === project.id).length;
                      return (
                        <TableRow 
                          key={project.id} 
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => setSelectedProject(project)}
                        >
                          <TableCell className="font-medium">{project.name}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {format(new Date(project.created_at), "MMM d, yyyy")}
                          </TableCell>
                          <TableCell>
                            {project.end_date 
                              ? format(new Date(project.end_date), "MMM d, yyyy")
                              : "—"
                            }
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusColors[project.status] || "outline"}>
                              {project.status.replace("_", " ")}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{teamSize} members</Badge>
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedProject(project);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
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

        <TabsContent value="team-reports" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Team Daily Reports</CardTitle>
              </div>
              <CardDescription>
                Hours logged by team members on your projects
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reportsLoading ? (
                <div className="text-center py-8">Loading...</div>
              ) : teamReportItems.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium">No reports yet</p>
                  <p className="text-sm">Team members' daily reports will appear here</p>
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
                    {teamReportItems.slice(0, 50).map((item: any) => {
                      const project = projects.find(p => p.id === item.project_id);
                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-7 w-7">
                                <AvatarFallback className="text-xs">
                                  {item.report?.employee?.first_name?.[0]}{item.report?.employee?.last_name?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium text-sm">
                                  {item.report?.employee?.first_name} {item.report?.employee?.last_name}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{project?.name || item.project_name}</Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {item.report?.report_date 
                              ? format(new Date(item.report.report_date), "MMM d, yyyy")
                              : "—"
                            }
                          </TableCell>
                          <TableCell>
                            <span className="font-semibold">{item.hours}h</span>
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

        <TabsContent value="project-stats" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Project Statistics</CardTitle>
              </div>
              <CardDescription>
                Aggregated hours and activity per project
              </CardDescription>
            </CardHeader>
            <CardContent>
              {myManagedProjects.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium">No projects yet</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {myManagedProjects.map((project) => {
                    const stats = projectStats[project.id] || { totalHours: 0, entries: 0 };
                    const teamSize = assignments.filter(a => a.project_id === project.id).length;
                    return (
                      <Card key={project.id} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => setSelectedProject(project)}>
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">{project.name}</CardTitle>
                          <Badge variant={statusColors[project.status] || "outline"} className="w-fit">
                            {project.status.replace("_", " ")}
                          </Badge>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div>
                              <p className="text-xl font-bold text-primary">{stats.totalHours.toFixed(1)}</p>
                              <p className="text-xs text-muted-foreground">Hours</p>
                            </div>
                            <div>
                              <p className="text-xl font-bold">{stats.entries}</p>
                              <p className="text-xs text-muted-foreground">Entries</p>
                            </div>
                            <div>
                              <p className="text-xl font-bold">{teamSize}</p>
                              <p className="text-xs text-muted-foreground">Members</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="team" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Team Members</CardTitle>
              </div>
              <CardDescription>
                Members assigned to your projects
              </CardDescription>
            </CardHeader>
            <CardContent>
              {myProjectTeamMembers.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="font-medium">No team members yet</p>
                  <p className="text-sm">Team members will appear here when assigned to your projects</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Assigned</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {myProjectTeamMembers.map((assignment) => {
                      const emp = getEmployee(assignment.employee_id);
                      const project = projects.find(p => p.id === assignment.project_id);
                      return (
                        <TableRow key={assignment.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                  {emp?.first_name?.[0]}{emp?.last_name?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium">{emp?.first_name} {emp?.last_name}</p>
                                <p className="text-sm text-muted-foreground">{emp?.designation}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{project?.name || "—"}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="capitalize">
                              {assignment.role?.replace("_", " ") || "Member"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {format(new Date(assignment.assigned_at), "MMM d, yyyy")}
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
      </Tabs>

      {/* Project Detail Modal */}
      <ProjectDetailModal
        project={selectedProject}
        open={!!selectedProject}
        onOpenChange={(open) => !open && setSelectedProject(null)}
      />
    </div>
  );
}
