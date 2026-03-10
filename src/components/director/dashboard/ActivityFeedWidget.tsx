import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useActivityFeed } from "@/hooks/useActivityFeed";
import { Loader2, Activity, UserPlus, FolderOpen, AlertTriangle, Clock, LogIn, LogOut, FileText, Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  employee_joined: <UserPlus className="h-4 w-4" />,
  employee_added: <UserPlus className="h-4 w-4" />,
  project_started: <FolderOpen className="h-4 w-4" />,
  project_milestone: <FolderOpen className="h-4 w-4" />,
  attendance_alert: <AlertTriangle className="h-4 w-4" />,
  client_added: <UserPlus className="h-4 w-4" />,
  check_in: <LogIn className="h-4 w-4" />,
  check_out: <LogOut className="h-4 w-4" />,
  report_submitted: <FileText className="h-4 w-4" />,
  announcement: <Bell className="h-4 w-4" />,
  default: <Activity className="h-4 w-4" />,
};

const ACTIVITY_COLORS: Record<string, string> = {
  employee_joined: "bg-primary/10 text-primary",
  employee_added: "bg-primary/10 text-primary",
  project_started: "bg-info/10 text-info",
  project_milestone: "bg-success/10 text-success",
  attendance_alert: "bg-destructive/10 text-destructive",
  client_added: "bg-info/10 text-info",
  check_in: "bg-success/10 text-success",
  check_out: "bg-muted text-muted-foreground",
  report_submitted: "bg-info/10 text-info",
  announcement: "bg-warning/10 text-warning",
  default: "bg-muted text-muted-foreground",
};

export function ActivityFeedWidget() {
  const { activities, isLoading } = useActivityFeed(10);

  if (isLoading) {
    return (
      <Card className="col-span-full lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">Activity Feed</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-full lg:col-span-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold">Activity Feed</CardTitle>
            <p className="text-sm text-muted-foreground">Recent organization events</p>
          </div>
          <Badge variant="outline" className="text-xs">
            Live
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[280px] pr-4">
          {activities.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No recent activity
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => {
                const icon = ACTIVITY_ICONS[activity.activity_type] || ACTIVITY_ICONS.default;
                const colorClass = ACTIVITY_COLORS[activity.activity_type] || ACTIVITY_COLORS.default;

                return (
                  <div key={activity.id} className="flex items-start gap-3">
                    <div className={`flex-shrink-0 p-2 rounded-full ${colorClass}`}>
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground line-clamp-2">{activity.description}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
