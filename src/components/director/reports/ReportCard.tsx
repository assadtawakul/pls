import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  color: "blue" | "emerald" | "teal" | "amber" | "rose" | "cyan" | "purple" | "indigo" | "orange" | "lime" | "pink" | "violet";
  onClick: () => void;
}

const colorStyles = {
  blue: {
    bg: "bg-gradient-to-br from-blue-500/10 via-blue-500/5 to-transparent",
    border: "border-blue-500/20 hover:border-blue-500/40",
    icon: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    hover: "hover:shadow-blue-500/10",
  },
  emerald: {
    bg: "bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent",
    border: "border-emerald-500/20 hover:border-emerald-500/40",
    icon: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    hover: "hover:shadow-emerald-500/10",
  },
  teal: {
    bg: "bg-gradient-to-br from-teal-500/10 via-teal-500/5 to-transparent",
    border: "border-teal-500/20 hover:border-teal-500/40",
    icon: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
    hover: "hover:shadow-teal-500/10",
  },
  amber: {
    bg: "bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent",
    border: "border-amber-500/20 hover:border-amber-500/40",
    icon: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    hover: "hover:shadow-amber-500/10",
  },
  rose: {
    bg: "bg-gradient-to-br from-rose-500/10 via-rose-500/5 to-transparent",
    border: "border-rose-500/20 hover:border-rose-500/40",
    icon: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    hover: "hover:shadow-rose-500/10",
  },
  cyan: {
    bg: "bg-gradient-to-br from-cyan-500/10 via-cyan-500/5 to-transparent",
    border: "border-cyan-500/20 hover:border-cyan-500/40",
    icon: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
    hover: "hover:shadow-cyan-500/10",
  },
  purple: {
    bg: "bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent",
    border: "border-purple-500/20 hover:border-purple-500/40",
    icon: "bg-purple-500/15 text-purple-600 dark:text-purple-400",
    hover: "hover:shadow-purple-500/10",
  },
  indigo: {
    bg: "bg-gradient-to-br from-indigo-500/10 via-indigo-500/5 to-transparent",
    border: "border-indigo-500/20 hover:border-indigo-500/40",
    icon: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
    hover: "hover:shadow-indigo-500/10",
  },
  orange: {
    bg: "bg-gradient-to-br from-orange-500/10 via-orange-500/5 to-transparent",
    border: "border-orange-500/20 hover:border-orange-500/40",
    icon: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
    hover: "hover:shadow-orange-500/10",
  },
  lime: {
    bg: "bg-gradient-to-br from-lime-500/10 via-lime-500/5 to-transparent",
    border: "border-lime-500/20 hover:border-lime-500/40",
    icon: "bg-lime-500/15 text-lime-600 dark:text-lime-400",
    hover: "hover:shadow-lime-500/10",
  },
  pink: {
    bg: "bg-gradient-to-br from-pink-500/10 via-pink-500/5 to-transparent",
    border: "border-pink-500/20 hover:border-pink-500/40",
    icon: "bg-pink-500/15 text-pink-600 dark:text-pink-400",
    hover: "hover:shadow-pink-500/10",
  },
  violet: {
    bg: "bg-gradient-to-br from-violet-500/10 via-violet-500/5 to-transparent",
    border: "border-violet-500/20 hover:border-violet-500/40",
    icon: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
    hover: "hover:shadow-violet-500/10",
  },
};

export function ReportCard({ title, description, icon: Icon, color, onClick }: ReportCardProps) {
  const styles = colorStyles[color];

  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative w-full text-left rounded-xl border p-4 transition-all duration-200",
        "hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]",
        styles.bg,
        styles.border,
        styles.hover
      )}
    >
      <div className="flex items-start gap-3">
        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", styles.icon)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm text-foreground group-hover:text-foreground/90 truncate">
            {title}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
            {description}
          </p>
        </div>
      </div>
    </button>
  );
}
