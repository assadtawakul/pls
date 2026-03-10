import { Check, Lock, User, Laptop, Wallet, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export type OffboardingStage = "manager" | "it_admin" | "accounts" | "hr" | "completed";

interface StageInfo {
  key: OffboardingStage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  completedAt?: string | null;
  completedBy?: string | null;
}

interface OffboardingTimelineProps {
  currentStage: OffboardingStage;
  stages: {
    manager_completed_at?: string | null;
    manager_completed_by?: string | null;
    it_admin_completed_at?: string | null;
    it_admin_completed_by?: string | null;
    accounts_completed_at?: string | null;
    accounts_completed_by?: string | null;
    hr_completed_at?: string | null;
    hr_completed_by?: string | null;
  };
}

const stageConfig: { key: OffboardingStage; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "manager", label: "Manager", icon: User },
  { key: "it_admin", label: "IT/Admin", icon: Laptop },
  { key: "accounts", label: "Accounts", icon: Wallet },
  { key: "hr", label: "HR", icon: Users },
];

export function OffboardingTimeline({ currentStage, stages }: OffboardingTimelineProps) {
  const getStageStatus = (stageKey: OffboardingStage): "completed" | "current" | "pending" => {
    const stageOrder = ["manager", "it_admin", "accounts", "hr", "completed"];
    const currentIndex = stageOrder.indexOf(currentStage);
    const stageIndex = stageOrder.indexOf(stageKey);

    if (stageIndex < currentIndex || currentStage === "completed") {
      return "completed";
    } else if (stageIndex === currentIndex) {
      return "current";
    }
    return "pending";
  };

  const isStageCompleted = (stageKey: OffboardingStage): boolean => {
    switch (stageKey) {
      case "manager":
        return !!stages.manager_completed_at;
      case "it_admin":
        return !!stages.it_admin_completed_at;
      case "accounts":
        return !!stages.accounts_completed_at;
      case "hr":
        return !!stages.hr_completed_at;
      default:
        return false;
    }
  };

  return (
    <div className="w-full py-6">
      <div className="flex items-center justify-between">
        {stageConfig.map((stage, index) => {
          const status = getStageStatus(stage.key);
          const isCompleted = isStageCompleted(stage.key);
          const Icon = stage.icon;

          return (
            <div key={stage.key} className="flex flex-col items-center flex-1 relative">
              {/* Connector line */}
              {index < stageConfig.length - 1 && (
                <div
                  className={cn(
                    "absolute top-6 left-1/2 w-full h-0.5",
                    isCompleted ? "bg-primary" : "bg-muted"
                  )}
                />
              )}
              
              {/* Stage circle */}
              <div
                className={cn(
                  "relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all",
                  isCompleted && "bg-primary border-primary text-primary-foreground",
                  status === "current" && !isCompleted && "bg-primary/10 border-primary text-primary animate-pulse",
                  status === "pending" && "bg-muted border-muted-foreground/30 text-muted-foreground"
                )}
              >
                {isCompleted ? (
                  <Check className="h-5 w-5" />
                ) : status === "pending" ? (
                  <Lock className="h-4 w-4" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
              </div>

              {/* Stage label */}
              <span
                className={cn(
                  "mt-2 text-sm font-medium",
                  isCompleted && "text-primary",
                  status === "current" && !isCompleted && "text-primary",
                  status === "pending" && "text-muted-foreground"
                )}
              >
                {stage.label}
              </span>

              {/* Completion status */}
              <span className="text-xs text-muted-foreground mt-1">
                {isCompleted ? "Completed" : status === "current" ? "In Progress" : "Pending"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
