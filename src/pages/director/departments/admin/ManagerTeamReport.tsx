import { useState } from "react";
import { Users, UserCog, FolderKanban, BarChart3 } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useEmployees } from "@/hooks/useEmployees";
import { useProjects } from "@/hooks/useProjects";
import { useProjectAssignments } from "@/hooks/useProjectAssignments";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchableEmployeeSelect } from "@/components/director/reports/SearchableEmployeeSelect";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function AdminManagerTeamReport() {
  const { employees, isLoading: employeesLoading } = useEmployees();
  const { projects, isLoading: projectsLoading } = useProjects();
  const { assignments, isLoading: assignmentsLoading } = useProjectAssignments();
  const [selectedManager, setSelectedManager] = useState<string | undefined>();

  const isLoading = employeesLoading || projectsLoading || assignmentsLoading;

  // Get managers
  const managers = employees?.filter(e => 
    e.employee_role === "project_manager" || 
    e.employee_role === "engagement_manager" ||
    e.employee_role === "team_lead"
  ) || [];

  // Manager options for dropdown (only managers)
  const managerOptions = managers.map(emp => ({
    id: emp.id,
    name: `${emp.first_name} ${emp.last_name}`,
    department: emp.department,
  }));

  // Build manager -> team mapping
  const managerTeams = managers.map(manager => {
    // Get projects where this manager is assigned
    const managerProjects = assignments?.filter(a => a.employee_id === manager.id) || [];
    const projectIds = managerProjects.map(p => p.project_id);
    
    // Get team members on those projects
    const teamAssignments = assignments?.filter(a => 
      projectIds.includes(a.project_id) && a.employee_id !== manager.id
    ) || [];
    
    const teamMemberIds = [...new Set(teamAssignments.map(a => a.employee_id))];
    const teamMembers = employees?.filter(e => teamMemberIds.includes(e.id)) || [];
    
    // Get project details
    const projectDetails = projects?.filter(p => projectIds.includes(p.id)) || [];

    return {
      manager,
      teamMembers,
      projects: projectDetails,
      teamSize: teamMembers.length,
      projectCount: projectDetails.length,
    };
  }).sort((a, b) => b.teamSize - a.teamSize);

  // Filter by selected manager
  const filteredTeams = selectedManager
    ? managerTeams.filter(t => t.manager.id === selectedManager)
    : managerTeams;

  const totalTeamMembers = filteredTeams.reduce((sum, m) => sum + m.teamSize, 0);

  return (
    <DepartmentPage
      title="Manager Team Report"
      description="View team breakdown by manager"
      icon={UserCog}
      department="admin"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Managers</p>
                  <p className="text-2xl font-bold">{managers.length}</p>
                </div>
                <UserCog className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Team Members</p>
                  <p className="text-2xl font-bold text-blue-600">{totalTeamMembers}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Projects</p>
                  <p className="text-2xl font-bold text-green-600">
                    {projects?.filter(p => p.status === "active").length || 0}
                  </p>
                </div>
                <FolderKanban className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Team Size</p>
                  <p className="text-2xl font-bold">
                    {managers.length ? (totalTeamMembers / managers.length).toFixed(1) : 0}
                  </p>
                </div>
                <BarChart3 className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <SearchableEmployeeSelect
                employees={managerOptions}
                value={selectedManager}
                onValueChange={setSelectedManager}
                placeholder="Filter by manager..."
              />
            </div>
          </CardContent>
        </Card>

        {/* Manager Teams Accordion */}
        <Card>
          <CardHeader>
            <CardTitle>Manager Team Breakdown ({filteredTeams.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : filteredTeams.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No managers found
              </div>
            ) : (
              <Accordion type="single" collapsible className="w-full">
                {filteredTeams.map((item) => (
                  <AccordionItem key={item.manager.id} value={item.manager.id}>
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center justify-between w-full pr-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={item.manager.avatar_url || ""} />
                            <AvatarFallback>
                              {item.manager.first_name[0]}{item.manager.last_name[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="text-left">
                            <p className="font-medium">
                              {item.manager.first_name} {item.manager.last_name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {item.manager.designation || item.manager.employee_role?.replace("_", " ")}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Badge variant="outline">{item.teamSize} members</Badge>
                          <Badge variant="outline">{item.projectCount} projects</Badge>
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="pl-12 space-y-4">
                        {/* Projects */}
                        {item.projects.length > 0 && (
                          <div>
                            <h5 className="text-sm font-medium mb-2">Projects</h5>
                            <div className="flex flex-wrap gap-2">
                              {item.projects.map(project => (
                                <Badge key={project.id} variant="secondary">
                                  {project.name}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Team Members */}
                        {item.teamMembers.length > 0 && (
                          <div>
                            <h5 className="text-sm font-medium mb-2">Team Members</h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {item.teamMembers.map(member => (
                                <div key={member.id} className="flex items-center gap-2 p-2 bg-muted/50 rounded-md">
                                  <Avatar className="h-6 w-6">
                                    <AvatarFallback className="text-xs">
                                      {member.first_name[0]}{member.last_name[0]}
                                    </AvatarFallback>
                                  </Avatar>
                                  <span className="text-sm">
                                    {member.first_name} {member.last_name}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {item.teamMembers.length === 0 && item.projects.length === 0 && (
                          <p className="text-sm text-muted-foreground">No team members or projects assigned</p>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </CardContent>
        </Card>
      </div>
    </DepartmentPage>
  );
}
