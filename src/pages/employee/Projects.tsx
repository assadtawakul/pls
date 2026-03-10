import { useState } from "react";
import { FolderKanban, Calendar, Users, Clock, CheckCircle2, Loader2, AlertCircle, User } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { format } from "date-fns";
import { useEmployeeProjects } from "@/hooks/useProjectAssignments";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { ProjectDetailModal } from "@/components/manager/ProjectDetailModal";

const statusConfig = {
  active: { label: "Active", color: "bg-emerald-500", variant: "default" as const },
  planning: { label: "Planning", color: "bg-blue-500", variant: "secondary" as const },
  on_hold: { label: "On Hold", color: "bg-amber-500", variant: "outline" as const },
  completed: { label: "Completed", color: "bg-primary", variant: "default" as const },
  cancelled: { label: "Cancelled", color: "bg-destructive", variant: "destructive" as const },
};

export default function EmployeeProjects() {
  const [activeTab, setActiveTab] = useState("all");
  const { employee: currentEmployee, isLoading: employeeLoading } = useCurrentEmployee();
  const { projects, isLoading: projectsLoading, error } = useEmployeeProjects(currentEmployee?.id);
  const [selectedProject, setSelectedProject] = useState<any>(null);

  const isLoading = employeeLoading || projectsLoading;

  const filteredProjects = projects?.filter((assignment) => {
    if (activeTab === "all") return true;
    return assignment.project?.status === activeTab;
  }) || [];

  const projectCounts = {
    all: projects?.length || 0,
    active: projects?.filter((p) => p.project?.status === "active").length || 0,
    completed: projects?.filter((p) => p.project?.status === "completed").length || 0,
    planning: projects?.filter((p) => p.project?.status === "planning").length || 0,
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!currentEmployee && !isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <User className="h-12 w-12 mb-4 opacity-30" />
        <p className="text-lg font-medium">Employee Profile Not Found</p>
        <p className="text-sm text-muted-foreground">Please contact HR to set up your profile</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-destructive">
        <AlertCircle className="h-12 w-12 mb-4" />
        <p>Error loading projects</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Projects</h1>
        <p className="text-muted-foreground">View projects assigned to you</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary/15">
                <FolderKanban className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{projectCounts.all}</p>
                <p className="text-sm text-muted-foreground">Total Projects</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-emerald-500/15">
                <Clock className="h-5 w-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{projectCounts.active}</p>
                <p className="text-sm text-muted-foreground">Active</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-blue-500/15">
                <Calendar className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{projectCounts.planning}</p>
                <p className="text-sm text-muted-foreground">Planning</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary/15">
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{projectCounts.completed}</p>
                <p className="text-sm text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All ({projectCounts.all})</TabsTrigger>
          <TabsTrigger value="active">Active ({projectCounts.active})</TabsTrigger>
          <TabsTrigger value="planning">Planning ({projectCounts.planning})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({projectCounts.completed})</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {filteredProjects.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <FolderKanban className="h-12 w-12 mb-4 opacity-30" />
                <p className="text-lg font-medium">No projects found</p>
                <p className="text-sm">You don't have any {activeTab !== "all" ? activeTab : ""} projects assigned</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((assignment) => {
                const project = assignment.project;
                if (!project) return null;

                const status = statusConfig[project.status as keyof typeof statusConfig] || statusConfig.planning;

                return (
                  <Card 
                    key={assignment.id} 
                    className="hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => setSelectedProject(project)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <CardTitle className="text-lg">{project.name}</CardTitle>
                          <CardDescription className="line-clamp-2">
                            {project.description || "No description"}
                          </CardDescription>
                        </div>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Role Badge */}
                      <Badge variant="outline" className="capitalize">
                        {assignment.role?.replace("_", " ") || "Team Member"}
                      </Badge>

                      {/* Progress */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-medium">{project.progress || 0}%</span>
                        </div>
                        <Progress value={project.progress || 0} className="h-2" />
                      </div>

                      {/* Dates */}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-4 w-4" />
                          <span>
                            {project.start_date
                              ? format(new Date(project.start_date), "MMM d, yyyy")
                              : "No start date"}
                          </span>
                        </div>
                        {project.end_date && (
                          <>
                            <span>→</span>
                            <span>{format(new Date(project.end_date), "MMM d, yyyy")}</span>
                          </>
                        )}
                      </div>

                      {/* Team Size */}
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>{project.allocated_employees || 0} team members</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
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
