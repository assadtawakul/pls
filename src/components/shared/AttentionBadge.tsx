import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface AttentionBadgeProps {
  count?: number;
  attention?: boolean;
  className?: string;
}

export function AttentionBadge({ count = 0, attention = false, className }: AttentionBadgeProps) {
  if (!count) return null;

  return (
    <Badge
      className={cn(
        "h-5 min-w-5 justify-center rounded-full px-1 text-[10px] font-semibold",
        attention
          ? "bg-accent text-accent-foreground animate-pulse"
          : "bg-primary/15 text-primary",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </Badge>
  );
}
