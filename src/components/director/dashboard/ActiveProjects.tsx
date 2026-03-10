import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Users, Loader2 } from "lucide-react";
import { useProjects } from "@/hooks/useProjects";

function getStatusVariant(status: string): "default" | "secondary" | "outline" | "destructive" {
  switch (status) {
    case "active":
      return "default";
    case "on_hold":
      return "secondary";
    case "completed":
      return "outline";
    default:
      return "outline";
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "active":
      return "Active";
    case "on_hold":
      return "On Hold";
    case "completed":
      return "Completed";
    case "planning":
      return "Planning";
    case "cancelled":
      return "Cancelled";
    default:
      return status;
  }
}

export function ActiveProjects() {
  const { projects, isLoading } = useProjects();

  // Show only active and planning projects
  const activeProjects = projects.filter(
    (p) => p.status === "active" || p.status === "planning" || p.status === "on_hold"
  );

  if (isLoading) {
    return (
      <Card className="col-span-full">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">Active Projects</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-32">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-full">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold">
              Active Projects
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              Project status and progress overview
            </p>
          </div>
          <Badge variant="outline" className="text-sm">
            {activeProjects.length} Projects
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {activeProjects.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No active projects yet
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeProjects.map((project) => (
              <Card key={project.id} className="bg-muted/30">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <h4 className="font-semibold text-foreground truncate pr-2">
                      {project.name}
                    </h4>
                    <Badge variant={getStatusVariant(project.status)}>
                      {getStatusLabel(project.status)}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3 truncate">
                    {project.description || "No description"}
                  </p>
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      {project.allocated_employees || 0} / {project.capacity_required || 0} members
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium text-foreground">
                        {project.progress || 0}%
                      </span>
                    </div>
                    <Progress value={project.progress || 0} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
