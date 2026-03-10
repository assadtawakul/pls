import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CleanTable, StatusBadge } from "@/components/ui/clean-table";
import { useProjects } from "@/hooks/useProjects";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const STATUS_VARIANTS: Record<string, "success" | "warning" | "destructive" | "info" | "muted"> = {
  active: "success",
  planning: "info",
  on_hold: "warning",
  completed: "muted",
  cancelled: "destructive",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  planning: "Planning",
  on_hold: "On Hold",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function ProjectsOverview() {
  const { projects, isLoading } = useProjects();

  const activeProjects = projects.filter(
    (p) => p.status === "active" || p.status === "planning" || p.status === "on_hold"
  );

  const columns = [
    {
      key: "name",
      header: "Project",
      render: (item: typeof activeProjects[0]) => (
        <div>
          <p className="font-medium text-foreground">{item.name}</p>
          <p className="text-xs text-muted-foreground truncate max-w-[200px]">
            {item.description || "No description"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: typeof activeProjects[0]) => (
        <StatusBadge
          status={STATUS_LABELS[item.status] || item.status}
          variant={STATUS_VARIANTS[item.status] || "muted"}
        />
      ),
    },
    {
      key: "team",
      header: "Team",
      render: (item: typeof activeProjects[0]) => (
        <span className="text-sm text-muted-foreground">
          {item.allocated_employees || 0} / {item.capacity_required || 0}
        </span>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (item: typeof activeProjects[0]) => (
        <div className="flex items-center gap-3 min-w-[120px]">
          <Progress value={item.progress || 0} className="h-2 flex-1" />
          <span className="text-sm font-medium text-foreground w-10">
            {item.progress || 0}%
          </span>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <Card className="col-span-full lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">Active Projects</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-full lg:col-span-2">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold">Active Projects</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Project status and progress overview
            </p>
          </div>
          <Badge variant="secondary">{activeProjects.length} Projects</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <CleanTable
          data={activeProjects.slice(0, 5)}
          columns={columns}
          emptyMessage="No active projects"
        />
      </CardContent>
    </Card>
  );
}
