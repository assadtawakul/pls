import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Megaphone, AlertTriangle, Info, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: "info" | "warning" | "critical";
  publish_date: string;
}

interface AnnouncementPopupProps {
  announcement: Announcement;
  open: boolean;
  onAcknowledge: () => void;
  isLoading?: boolean;
}

export function AnnouncementPopup({
  announcement,
  open,
  onAcknowledge,
  isLoading,
}: AnnouncementPopupProps) {
  const priorityConfig = {
    info: {
      icon: Info,
      badge: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      border: "border-l-blue-500",
      label: "Information",
    },
    warning: {
      icon: AlertTriangle,
      badge: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      border: "border-l-yellow-500",
      label: "Important",
    },
    critical: {
      icon: AlertCircle,
      badge: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      border: "border-l-red-500",
      label: "Critical",
    },
  };

  const config = priorityConfig[announcement.priority] || priorityConfig.info;
  const Icon = config.icon;

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        className={cn(
          "sm:max-w-lg border-l-4",
          config.border
        )}
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Megaphone className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="secondary" className={config.badge}>
                  <Icon className="h-3 w-3 mr-1" />
                  {config.label}
                </Badge>
              </div>
              <DialogTitle className="text-xl">{announcement.title}</DialogTitle>
            </div>
          </div>
          <DialogDescription className="sr-only">
            Organization announcement
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <p className="text-foreground whitespace-pre-wrap">{announcement.content}</p>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            Published on{" "}
            {new Date(announcement.publish_date).toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>

        <DialogFooter>
          <Button 
            onClick={onAcknowledge} 
            disabled={isLoading}
            className="w-full sm:w-auto"
          >
            {isLoading ? "Acknowledging..." : "I have read and understood"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
