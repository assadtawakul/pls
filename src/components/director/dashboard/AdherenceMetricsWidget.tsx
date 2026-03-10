import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useAttendance } from "@/hooks/useAttendance";
import { Loader2, Clock, CalendarOff, AlertTriangle, Timer, FileX, LogOut, Zap, Calendar } from "lucide-react";

interface AdherenceMetricsProps {
  date?: string;
}

export function AdherenceMetrics({ date }: AdherenceMetricsProps) {
  const { stats, isLoading } = useAttendance(date);

  // Mock adherence data - in production this would come from aggregated database queries
  const adherenceData = {
    lateDays: stats.late,
    leaves: stats.informedLeave,
    nonWorkingDays: 0,
    lessThan8Hours: 4,
    halfDays: stats.halfDay,
    forgetCheckouts: 1,
    forgetReports: 0,
    earlyDay: stats.early,
  };

  if (isLoading) {
    return (
      <Card className="col-span-full lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">PL Adherence</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  // All 8 PL Adherence stat cards
  const adherenceItems = [
    { label: "Late Days", value: adherenceData.lateDays, color: "destructive" as const, icon: <Clock className="h-4 w-4" /> },
    { label: "Leaves", value: adherenceData.leaves, color: "info" as const, icon: <CalendarOff className="h-4 w-4" /> },
    { label: "Non Working Days", value: adherenceData.nonWorkingDays, color: "muted" as const, icon: <Calendar className="h-4 w-4" /> },
    { label: "< 8 Hours", value: adherenceData.lessThan8Hours, color: "warning" as const, icon: <Timer className="h-4 w-4" /> },
    { label: "Half Days", value: adherenceData.halfDays, color: "warning" as const, icon: <AlertTriangle className="h-4 w-4" /> },
    { label: "Forget Checkouts", value: adherenceData.forgetCheckouts, color: "destructive" as const, icon: <LogOut className="h-4 w-4" /> },
    { label: "Forget Reports", value: adherenceData.forgetReports, color: "muted" as const, icon: <FileX className="h-4 w-4" /> },
    { label: "Early Day", value: adherenceData.earlyDay, color: "success" as const, icon: <Zap className="h-4 w-4" /> },
  ];

  return (
    <Card className="col-span-full lg:col-span-2">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold">PL Adherence</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Compliance and attendance issues
            </p>
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>This month</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {adherenceItems.map((item) => (
            <CleanStatCard
              key={item.label}
              label={item.label}
              value={item.value}
              color={item.color}
              icon={item.icon}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
