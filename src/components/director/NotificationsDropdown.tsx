import { useMemo, useState } from "react";
import { Bell, Check, CheckCheck, ExternalLink, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AttentionBadge } from "@/components/shared/AttentionBadge";
import { useNotifications } from "@/hooks/useNotifications";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const normalizeActionTarget = (target?: string | null) => {
  if (!target) return null;

  if (target.startsWith("http://") || target.startsWith("https://")) {
    return target;
  }

  return target.startsWith("/") ? target : `/${target}`;
};

export function NotificationsDropdown() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    notifications,
    unreadCount,
    actionableUnreadCount,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    refetch,
  } = useNotifications();
  const [activeAction, setActiveAction] = useState<string | null>(null);

  const items = useMemo(
    () =>
      notifications.map((notification) => ({
        ...notification,
        openTarget: normalizeActionTarget(
          notification.parsedActionPayload.openRoute || notification.target_route || notification.action_url,
        ),
      })),
    [notifications],
  );

  const openNotification = async (notification: (typeof items)[number]) => {
    if (!notification.read_at) {
      await markAsRead.mutateAsync(notification.id);
    }

    if (!notification.openTarget) return;

    if (notification.openTarget.startsWith("http://") || notification.openTarget.startsWith("https://")) {
      window.open(notification.openTarget, "_blank", "noopener,noreferrer");
      return;
    }

    navigate(notification.openTarget);
  };

  const handleInlineAction = async (
    notification: (typeof items)[number],
    action: "approve" | "reject",
  ) => {
    const actionUrl = action === "approve"
      ? notification.parsedActionPayload.approveUrl
      : notification.parsedActionPayload.rejectUrl;

    if (!actionUrl) return;

    const actionKey = `${notification.id}-${action}`;
    setActiveAction(actionKey);

    try {
      const response = await fetch(actionUrl, { method: "GET" });
      const html = await response.text();
      const succeeded = response.ok && html.toLowerCase().includes("success");

      if (!succeeded) {
        throw new Error("The action could not be completed.");
      }

      await archiveNotification.mutateAsync(notification.id);
      await refetch();

      toast({
        title: action === "approve" ? "Approved" : "Rejected",
        description: `${notification.title} has been updated.`,
      });
    } catch (error) {
      toast({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Please try from the module page.",
        variant: "destructive",
      });
    } finally {
      setActiveAction(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative overflow-visible hover:bg-muted/50">
          <Bell className={cn("h-5 w-5", actionableUnreadCount > 0 && "animate-pulse text-primary")} />
          <AttentionBadge
            count={unreadCount}
            attention={actionableUnreadCount > 0}
            className="absolute -right-1 -top-1"
          />
          <span className="sr-only">Notifications</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[26rem] p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <DropdownMenuLabel className="p-0 font-semibold">Notifications</DropdownMenuLabel>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs"
            onClick={() => markAllAsRead.mutate()}
            disabled={!unreadCount || markAllAsRead.isPending}
          >
            <CheckCheck className="mr-1.5 h-3.5 w-3.5" />
            Mark all read
          </Button>
        </div>
        <DropdownMenuSeparator />

        {items.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">No notifications yet</div>
        ) : (
          <div className="max-h-[28rem] overflow-y-auto">
            {items.map((notification) => {
              const isBusy = activeAction?.startsWith(notification.id);
              const isUnread = !notification.read_at;
              const canReview = !!notification.parsedActionPayload.approveUrl || !!notification.parsedActionPayload.rejectUrl;

              return (
                <div
                  key={notification.id}
                  className={cn(
                    "border-b border-border/50 px-4 py-3 last:border-b-0",
                    isUnread && "bg-primary/5",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1 h-2.5 w-2.5 rounded-full bg-primary opacity-0 transition-opacity data-[unread=true]:opacity-100" data-unread={isUnread} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className={cn("text-sm font-medium", isUnread ? "text-foreground" : "text-muted-foreground")}>{notification.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                          </p>
                        </div>
                        {isUnread && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 shrink-0"
                            onClick={() => markAsRead.mutate(notification.id)}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span className="sr-only">Mark as read</span>
                          </Button>
                        )}
                      </div>

                      <p className="text-sm text-muted-foreground">{notification.message}</p>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {canReview && (
                          <>
                            {notification.parsedActionPayload.approveUrl && (
                              <Button
                                size="sm"
                                className="h-8"
                                onClick={() => handleInlineAction(notification, "approve")}
                                disabled={isBusy}
                              >
                                {activeAction === `${notification.id}-approve` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Approve"}
                              </Button>
                            )}
                            {notification.parsedActionPayload.rejectUrl && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8"
                                onClick={() => handleInlineAction(notification, "reject")}
                                disabled={isBusy}
                              >
                                {activeAction === `${notification.id}-reject` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Reject"}
                              </Button>
                            )}
                          </>
                        )}

                        {notification.openTarget && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8"
                            onClick={() => openNotification(notification)}
                          >
                            <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                            {notification.action_label || "Open"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
