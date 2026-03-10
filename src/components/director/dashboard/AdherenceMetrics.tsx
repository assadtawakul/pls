import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAttendance } from "@/hooks/useAttendance";
import { Loader2 } from "lucide-react";

const COLORS = {
  late: "hsl(38 92% 50%)",
  absent: "hsl(0 84% 60%)",
  onBreak: "hsl(199 89% 48%)",
  checkedIn: "hsl(142 71% 45%)",
};

export function AdherenceMetrics() {
  const { stats, isLoading } = useAttendance();

  const adherenceData = [
    { name: "Checked In", value: stats.checkedIn, color: COLORS.checkedIn },
    { name: "On Break", value: stats.onBreak, color: COLORS.onBreak },
    { name: "Late", value: stats.late, color: COLORS.late },
    { name: "Absent", value: stats.absent, color: COLORS.absent },
  ].filter((item) => item.value > 0);

  const totalPresent = stats.checkedIn + stats.onBreak + stats.late;
  const adherenceRate = stats.total > 0 ? Math.round((totalPresent / stats.total) * 100) : 0;

  if (isLoading) {
    return (
      <Card className="col-span-full lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">Adherence Metrics</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[360px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-full lg:col-span-2">
      <CardHeader className="pb-4">
        <div>
          <CardTitle className="text-lg font-semibold">Adherence Metrics</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Today's attendance patterns
          </p>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[200px]">
          {adherenceData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={adherenceData} layout="vertical" barCategoryGap="20%">
                <XAxis
                  type="number"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={85}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "12px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
                  cursor={{ fill: "hsl(var(--muted) / 0.3)" }}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {adherenceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              No attendance data for today
            </div>
          )}
        </div>
        
        {/* Stats summary with gradient backgrounds */}
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20 p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{adherenceRate}%</p>
            <p className="text-xs text-muted-foreground mt-1">Attendance Rate</p>
          </div>
          <div className="rounded-xl bg-gradient-to-br from-success/10 via-success/5 to-transparent border border-success/20 p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{totalPresent}<span className="text-sm font-normal text-muted-foreground">/{stats.total}</span></p>
            <p className="text-xs text-muted-foreground mt-1">Present Today</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
