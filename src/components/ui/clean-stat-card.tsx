import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface CleanStatCardProps {
  label: string;
  value: number | string;
  percentage?: number;
  color?: "success" | "warning" | "destructive" | "info" | "muted" | "primary";
  icon?: ReactNode;
  className?: string;
}

const colorStyles = {
  success: {
    bg: "bg-gradient-to-br from-success/10 via-success/5 to-transparent",
    border: "border-success/30",
    icon: "text-success bg-success/15",
    badge: "bg-success/15 text-success",
  },
  warning: {
    bg: "bg-gradient-to-br from-warning/10 via-warning/5 to-transparent",
    border: "border-warning/30",
    icon: "text-warning bg-warning/15",
    badge: "bg-warning/15 text-warning",
  },
  destructive: {
    bg: "bg-gradient-to-br from-destructive/10 via-destructive/5 to-transparent",
    border: "border-destructive/30",
    icon: "text-destructive bg-destructive/15",
    badge: "bg-destructive/15 text-destructive",
  },
  info: {
    bg: "bg-gradient-to-br from-info/10 via-info/5 to-transparent",
    border: "border-info/30",
    icon: "text-info bg-info/15",
    badge: "bg-info/15 text-info",
  },
  muted: {
    bg: "bg-gradient-to-br from-muted via-muted/50 to-transparent",
    border: "border-border/50",
    icon: "text-muted-foreground bg-muted",
    badge: "bg-muted text-muted-foreground",
  },
  primary: {
    bg: "bg-gradient-to-br from-primary/10 via-primary/5 to-transparent",
    border: "border-primary/30",
    icon: "text-primary bg-primary/15",
    badge: "bg-primary/15 text-primary",
  },
};

export function CleanStatCard({ 
  label, 
  value, 
  percentage, 
  color = "muted", 
  icon,
  className 
}: CleanStatCardProps) {
  const styles = colorStyles[color];
  
  return (
    <div className={cn(
      "rounded-xl p-4 border transition-all hover:shadow-sm",
      styles.bg,
      styles.border,
      className
    )}>
      <div className="flex items-start justify-between mb-3">
        {icon && (
          <div className={cn("p-2 rounded-lg", styles.icon)}>
            {icon}
          </div>
        )}
        {percentage !== undefined && (
          <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", styles.badge)}>
            {percentage}%
          </span>
        )}
      </div>
      <div className="space-y-1">
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

// Stats row component - like LemonSqueezy's subscriber stats with dividers
interface StatsRowProps {
  stats: Array<{
    label: string;
    value: number | string;
    icon?: ReactNode;
    color?: keyof typeof colorStyles;
  }>;
  className?: string;
}

export function StatsRow({ stats, className }: StatsRowProps) {
  return (
    <div className={cn(
      "flex divide-x divide-border/60 rounded-xl border border-border/60 bg-gradient-to-b from-card to-muted/20 overflow-hidden",
      className
    )}>
      {stats.map((stat, index) => (
        <div key={index} className="flex-1 py-5 px-6 transition-colors hover:bg-muted/30">
          <div className="flex items-center gap-2 mb-1">
            {stat.icon && (
              <span className={cn("text-muted-foreground", stat.color && colorStyles[stat.color]?.icon?.split(' ')[0])}>
                {stat.icon}
              </span>
            )}
            <span className="text-2xl font-bold text-foreground tracking-tight">
              {stat.value}
            </span>
          </div>
          <div className="text-sm text-muted-foreground">
            {stat.label}
          </div>
        </div>
      ))}
    </div>
  );
}

interface StatusItemProps {
  label: string;
  value: number;
  color?: keyof typeof colorStyles;
}

export function StatusItem({ label, value, color = "muted" }: StatusItemProps) {
  const styles = colorStyles[color];
  return (
    <div className="flex items-center justify-between py-3 border-b border-border/40 last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={cn("text-sm font-semibold px-2 py-0.5 rounded-md", styles.badge)}>
        {value}
      </span>
    </div>
  );
}
