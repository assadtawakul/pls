import { format, parse } from "date-fns";
import { Megaphone, Calendar, Star, Trophy, CheckCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAnnouncements } from "@/hooks/useAnnouncements";
import { useAnnouncementAcknowledgments } from "@/hooks/useAnnouncementAcknowledgments";
import { Skeleton } from "@/components/ui/skeleton";

export default function EmployeeAnnouncements() {
  const { announcements, isLoading } = useAnnouncements();
  const { acknowledgedIds } = useAnnouncementAcknowledgments();

  // Filter to only show active announcements
  const activeAnnouncements = announcements?.filter(a => a.is_active) || [];

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "critical":
        return <Badge variant="destructive">Critical</Badge>;
      case "warning":
        return <Badge variant="outline" className="border-yellow-500 text-yellow-600">Important</Badge>;
      default:
        return <Badge variant="secondary">Info</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Announcements</h1>
        <p className="text-muted-foreground">Stay updated with organization announcements</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="h-5 w-5" />
            Latest Announcements
          </CardTitle>
          <CardDescription>Important updates from your organization</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : activeAnnouncements.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Megaphone className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">No announcements yet</p>
              <p className="text-sm text-muted-foreground">Check back later for updates</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeAnnouncements.map((announcement) => {
                const isAcknowledged = acknowledgedIds.includes(announcement.id);
                return (
                  <div
                    key={announcement.id}
                    className="border rounded-lg p-4 space-y-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold">{announcement.title}</h3>
                          {getPriorityBadge(announcement.priority)}
                          {isAcknowledged && (
                            <Badge variant="outline" className="text-green-600 border-green-500">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Read
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {announcement.content}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      Published{" "}
                      {new Date(announcement.publish_date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                      {announcement.expiry_date && (
                        <span className="ml-2">
                          • Expires{" "}
                          {new Date(announcement.expiry_date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
