import { Megaphone, Loader2, Bell, AlertTriangle, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAnnouncements } from "@/hooks/useAnnouncements";
import { CleanStatCard } from "@/components/ui/clean-stat-card";

type Priority = "info" | "warning" | "critical";

const priorityConfig: Record<Priority, { label: string; icon: typeof Info; variant: "default" | "secondary" | "destructive" }> = {
  info: { label: "Info", icon: Info, variant: "default" },
  warning: { label: "Warning", icon: AlertTriangle, variant: "secondary" },
  critical: { label: "Critical", icon: Bell, variant: "destructive" },
};

export default function DirectorAnnouncements() {
  const { announcements, isLoading } = useAnnouncements();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const activeAnnouncements = announcements.filter(a => a.is_active);
  const activeCount = activeAnnouncements.length;
  const criticalCount = announcements.filter((a) => a.priority === "critical").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Announcements</h1>
        <p className="text-muted-foreground">View organization announcements</p>
      </div>

      {/* Info banner */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-3">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Note:</span> Announcements are managed by the HR department. Contact HR to create or modify announcements.
          </p>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <CleanStatCard label="Total" value={announcements.length} icon={<Megaphone className="h-5 w-5" />} />
        <CleanStatCard label="Active" value={activeCount} color="success" icon={<Bell className="h-5 w-5" />} />
        <CleanStatCard label="Critical" value={criticalCount} color="destructive" icon={<AlertTriangle className="h-5 w-5" />} />
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {activeAnnouncements.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No active announcements at this time.
            </CardContent>
          </Card>
        ) : (
          activeAnnouncements.map((announcement) => {
            const PriorityIcon = priorityConfig[announcement.priority as Priority]?.icon || Info;
            return (
              <Card key={announcement.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <PriorityIcon className={`h-5 w-5 ${
                        announcement.priority === "critical" ? "text-destructive" :
                        announcement.priority === "warning" ? "text-warning" : "text-primary"
                      }`} />
                      <div>
                        <CardTitle className="text-lg">{announcement.title}</CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {new Date(announcement.created_at).toLocaleDateString()}
                          {announcement.expiry_date && ` • Expires: ${new Date(announcement.expiry_date).toLocaleDateString()}`}
                        </p>
                      </div>
                    </div>
                    <Badge variant={priorityConfig[announcement.priority as Priority]?.variant || "default"}>
                      {announcement.priority}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{announcement.content}</p>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
