import { Users, FolderOpen, Clock, CheckCircle } from "lucide-react";
import { useEmployees } from "@/hooks/useEmployees";
import { useProjects } from "@/hooks/useProjects";
import { useAttendance } from "@/hooks/useAttendance";
import { StatsRow } from "@/components/ui/clean-stat-card";

export function DashboardStatsRow() {
  const { employees } = useEmployees();
  const { projects } = useProjects();
  const { stats } = useAttendance();

  const activeEmployees = employees.filter((e) => e.status === "active").length;
  const activeProjects = projects.filter((p) => p.status === "active" || p.status === "planning").length;
  const presentToday = stats.checkedIn + stats.onBreak;
  const completedProjects = projects.filter((p) => p.status === "completed").length;

  return (
    <StatsRow
      stats={[
        {
          label: "Total Employees",
          value: activeEmployees,
          icon: <Users className="h-4 w-4" />,
          color: "primary",
        },
        {
          label: "Active Projects",
          value: activeProjects,
          icon: <FolderOpen className="h-4 w-4" />,
          color: "info",
        },
        {
          label: "Present Today",
          value: presentToday,
          icon: <Clock className="h-4 w-4" />,
          color: "success",
        },
        {
          label: "Completed Projects",
          value: completedProjects,
          icon: <CheckCircle className="h-4 w-4" />,
          color: "muted",
        },
      ]}
    />
  );
}
