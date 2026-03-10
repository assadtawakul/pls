import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { 
  Calendar, 
  Users, 
  Building2,
  Clock,
  FolderKanban,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useProjectAssignments } from "@/hooks/useProjectAssignments";

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  start_date: string | null;
  end_date: string | null;
  progress: number | null;
  allocated_employees: number | null;
  created_at: string;
  client?: {
    id: string;
    name: string;
    company: string | null;
  } | null;
}

interface ProjectDetailModalProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusConfig: Record<string, { color: string; label: string; icon: typeof CheckCircle2 }> = {
  active: { color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20", label: "Active", icon: CheckCircle2 },
  planning: { color: "bg-blue-500/10 text-blue-600 border-blue-500/20", label: "Planning", icon: Clock },
  on_hold: { color: "bg-amber-500/10 text-amber-600 border-amber-500/20", label: "On Hold", icon: AlertCircle },
  completed: { color: "bg-primary/10 text-primary border-primary/20", label: "Completed", icon: CheckCircle2 },
  cancelled: { color: "bg-red-500/10 text-red-600 border-red-500/20", label: "Cancelled", icon: AlertCircle },
};

export function ProjectDetailModal({ project, open, onOpenChange }: ProjectDetailModalProps) {
  const { assignments, isLoading: assignmentsLoading } = useProjectAssignments(project?.id);

  if (!project) return null;

  const status = statusConfig[project.status] || statusConfig.planning;
  const StatusIcon = status.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-xl flex items-center gap-2">
                <FolderKanban className="h-5 w-5 text-primary" />
                {project.name}
              </DialogTitle>
              <DialogDescription className="mt-1">
                {project.description || "No description provided"}
              </DialogDescription>
            </div>
            <Badge className={status.color}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {status.label}
            </Badge>
          </div>
        </DialogHeader>

        <Tabs defaultValue="overview" className="mt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="team">Team ({assignments?.length || 0})</TabsTrigger>
            <TabsTrigger value="details">Details</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4 mt-4">
            {/* Progress */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <TrendingUp className="h-4 w-4" />
                  Progress
                </span>
                <span className="font-medium">{project.progress || 0}%</span>
              </div>
              <Progress value={project.progress || 0} className="h-2" />
            </div>

            <Separator />

            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                  <Users className="h-4 w-4" />
                  Team Size
                </div>
                <p className="text-2xl font-bold">{project.allocated_employees || 0}</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
                  <Calendar className="h-4 w-4" />
                  Duration
                </div>
                <p className="text-sm font-medium">
                  {project.start_date ? format(new Date(project.start_date), "MMM d, yyyy") : "Not set"}
                  {project.end_date && ` - ${format(new Date(project.end_date), "MMM d, yyyy")}`}
                </p>
              </div>
            </div>

            {/* Client Info */}
            {project.client && (
              <>
                <Separator />
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Client
                  </h4>
                  <div className="p-3 rounded-lg border bg-card">
                    <p className="font-medium">{project.client.name}</p>
                    {project.client.company && (
                      <p className="text-sm text-muted-foreground">{project.client.company}</p>
                    )}
                  </div>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="team" className="mt-4">
            {assignmentsLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : assignments && assignments.length > 0 ? (
              <div className="space-y-3">
                {assignments.map((assignment: any) => (
                  <div
                    key={assignment.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={assignment.employee?.avatar_url} />
                        <AvatarFallback>
                          {assignment.employee?.first_name?.[0] || "?"}
                          {assignment.employee?.last_name?.[0] || ""}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">
                          {assignment.employee?.first_name} {assignment.employee?.last_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {assignment.employee?.designation || "No designation"}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="capitalize">
                      {assignment.role?.replace("_", " ") || "Team Member"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mb-3 opacity-30" />
                <p>No team members assigned</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="details" className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">Project ID</h4>
                <p className="text-sm font-mono">{project.id.slice(0, 8)}...</p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">Status</h4>
                <Badge className={status.color}>{status.label}</Badge>
              </div>
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">Start Date</h4>
                <p className="text-sm">
                  {project.start_date 
                    ? format(new Date(project.start_date), "MMMM d, yyyy") 
                    : "Not set"}
                </p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1">End Date</h4>
                <p className="text-sm">
                  {project.end_date 
                    ? format(new Date(project.end_date), "MMMM d, yyyy") 
                    : "Not set"}
                </p>
              </div>
              <div className="col-span-2">
                <h4 className="text-sm font-medium text-muted-foreground mb-1">Created</h4>
                <p className="text-sm">
                  {format(new Date(project.created_at), "MMMM d, yyyy 'at' h:mm a")}
                </p>
              </div>
            </div>

            {project.description && (
              <>
                <Separator />
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-2">Description</h4>
                  <p className="text-sm bg-muted/50 p-3 rounded-lg">{project.description}</p>
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
