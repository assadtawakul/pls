import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAttendance } from "@/hooks/useAttendance";
import { Loader2 } from "lucide-react";

const CHART_COLORS = {
  checked_in: "hsl(var(--chart-1))",
  on_break: "hsl(var(--chart-3))",
  late: "hsl(var(--chart-5))",
  idle: "hsl(var(--chart-4))",
  checked_out: "hsl(var(--chart-2))",
  absent: "hsl(var(--destructive))",
};

const STATUS_LABELS: Record<string, string> = {
  checked_in: "Checked In",
  on_break: "On Break",
  late: "Late",
  idle: "Idle",
  checked_out: "Checked Out",
  absent: "Absent",
};

export function AttendanceSnapshot() {
  const { stats, isLoading } = useAttendance();

  const attendanceData = [
    { name: "Checked In", value: stats.checkedIn, color: CHART_COLORS.checked_in },
    { name: "On Break", value: stats.onBreak, color: CHART_COLORS.on_break },
    { name: "Late", value: stats.late, color: CHART_COLORS.late },
    { name: "Idle", value: stats.idle, color: CHART_COLORS.idle },
    { name: "Checked Out", value: stats.checkedOut, color: CHART_COLORS.checked_out },
    { name: "Absent", value: stats.absent, color: CHART_COLORS.absent },
  ].filter((item) => item.value > 0);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">Attendance Snapshot</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[360px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">
          Attendance Snapshot
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Real-time employee status distribution
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-[280px]">
          {attendanceData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={attendanceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {attendanceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius)",
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))" }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => (
                    <span className="text-sm text-foreground">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No attendance data for today
            </div>
          )}
        </div>
        <div className="mt-4 text-center">
          <p className="text-2xl font-bold text-foreground">{stats.total}</p>
          <p className="text-sm text-muted-foreground">Total Records</p>
        </div>
      </CardContent>
    </Card>
  );
}
