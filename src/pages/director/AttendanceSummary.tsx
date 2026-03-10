import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CleanStatCard, StatusItem } from "@/components/ui/clean-stat-card";
import { DateFilter, DepartmentFilter } from "@/components/ui/date-filter";
import { useAttendance } from "@/hooks/useAttendance";
import { useEmployees } from "@/hooks/useEmployees";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend
} from "recharts";
import { Loader2, TrendingUp, TrendingDown, Users, Clock, Calendar } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, eachDayOfInterval, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";

export default function AttendanceSummary() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [department, setDepartment] = useState("all");
  const [view, setView] = useState<"weekly" | "monthly">("weekly");
  
  const { organization } = useUserOrganization();
  const { employees, isLoading: employeesLoading } = useEmployees();

  // Calculate date interval based on view
  const dateInterval = useMemo(() => {
    return view === "weekly" 
      ? { start: startOfWeek(selectedDate), end: endOfWeek(selectedDate) }
      : { start: startOfMonth(selectedDate), end: endOfMonth(selectedDate) };
  }, [view, selectedDate]);

  const days = useMemo(() => eachDayOfInterval(dateInterval), [dateInterval]);
  
  // Fetch real attendance data for the date range
  const { data: trendData, isLoading: trendLoading } = useQuery({
    queryKey: ["attendance-trends", organization?.id, view, format(selectedDate, "yyyy-MM-dd"), department],
    queryFn: async () => {
      if (!organization?.id) return [];

      const startDate = format(dateInterval.start, "yyyy-MM-dd");
      const endDate = format(dateInterval.end, "yyyy-MM-dd");

      const { data: attendanceData, error } = await supabase
        .from("attendance")
        .select("date, status, employee_id")
        .eq("organization_id", organization.id)
        .gte("date", startDate)
        .lte("date", endDate);

      if (error) throw error;

      // Get employee IDs filtered by department if needed
      const filteredEmployeeIds = department === "all"
        ? employees.filter(e => e.status === "active").map(e => e.id)
        : employees.filter(e => e.status === "active" && e.department === department).map(e => e.id);

      const filteredEmployeeIdSet = new Set(filteredEmployeeIds);

      // Group attendance by date
      const attendanceByDate: Record<string, typeof attendanceData> = {};
      attendanceData?.forEach(a => {
        if (filteredEmployeeIdSet.has(a.employee_id)) {
          if (!attendanceByDate[a.date]) attendanceByDate[a.date] = [];
          attendanceByDate[a.date].push(a);
        }
      });

      return days.map((day) => {
        const dateStr = format(day, "yyyy-MM-dd");
        const dayAttendance = attendanceByDate[dateStr] || [];
        
        const presentStatuses = ["checked_in", "checked_out", "on_break", "wfh"];
        
        return {
          date: format(day, "MMM d"),
          shortDate: format(day, "EEE"),
          present: dayAttendance.filter(a => presentStatuses.includes(a.status)).length,
          late: dayAttendance.filter(a => a.status === "late").length,
          absent: dayAttendance.filter(a => a.status === "absent").length,
          onLeave: dayAttendance.filter(a => a.status === "informed_leave").length,
        };
      });
    },
    enabled: !!organization?.id && !employeesLoading,
  });

  // Fetch department comparison data
  const { data: departmentData } = useQuery({
    queryKey: ["department-attendance", organization?.id, format(selectedDate, "yyyy-MM-dd")],
    queryFn: async () => {
      if (!organization?.id) return [];

      const startDate = format(dateInterval.start, "yyyy-MM-dd");
      const endDate = format(dateInterval.end, "yyyy-MM-dd");

      const { data: attendanceData } = await supabase
        .from("attendance")
        .select("employee_id, status")
        .eq("organization_id", organization.id)
        .gte("date", startDate)
        .lte("date", endDate);

      const departments = ["ops", "hr", "accounts", "finance"];
      const presentStatuses = ["checked_in", "checked_out", "on_break", "wfh"];

      return departments.map(dept => {
        const deptEmployees = employees.filter(e => e.department === dept && e.status === "active");
        const deptEmployeeIds = new Set(deptEmployees.map(e => e.id));
        
        const deptAttendance = attendanceData?.filter(a => deptEmployeeIds.has(a.employee_id)) || [];
        const presentCount = deptAttendance.filter(a => presentStatuses.includes(a.status)).length;
        
        const totalPossible = deptEmployees.length * days.length;
        const rate = totalPossible > 0 ? Math.round((presentCount / totalPossible) * 100) : 0;

        return {
          name: dept.charAt(0).toUpperCase() + dept.slice(1),
          rate,
          employees: deptEmployees.length,
        };
      });
    },
    enabled: !!organization?.id && !employeesLoading,
  });

  const isLoading = employeesLoading || trendLoading;
  
  const activeEmployees = employees.filter((e) => {
    const isActive = e.status === "active";
    const matchesDept = department === "all" || e.department === department;
    return isActive && matchesDept;
  });

  // Calculate summary stats from real data
  const chartData = trendData || [];
  const totalPresent = chartData.reduce((acc, d) => acc + d.present, 0);
  const totalLate = chartData.reduce((acc, d) => acc + d.late, 0);
  const totalAbsent = chartData.reduce((acc, d) => acc + d.absent, 0);
  const totalOnLeave = chartData.reduce((acc, d) => acc + d.onLeave, 0);
  const totalPossible = activeEmployees.length * days.length;
  const avgAttendance = totalPossible > 0 ? Math.round((totalPresent / totalPossible) * 100) : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Attendance Summary</h1>
          <p className="text-muted-foreground">Trends and analytics for attendance</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DepartmentFilter value={department} onChange={setDepartment} />
          <DateFilter date={selectedDate} onDateChange={setSelectedDate} />
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <CleanStatCard
          label="Avg. Attendance Rate"
          value={`${avgAttendance}%`}
          color="success"
          icon={<TrendingUp className="h-4 w-4" />}
        />
        <CleanStatCard
          label="Total Present"
          value={totalPresent}
          color="primary"
          icon={<Users className="h-4 w-4" />}
        />
        <CleanStatCard
          label="Total Late"
          value={totalLate}
          color="warning"
          icon={<Clock className="h-4 w-4" />}
        />
        <CleanStatCard
          label="Total Absent"
          value={totalAbsent}
          color="destructive"
          icon={<TrendingDown className="h-4 w-4" />}
        />
      </div>

      {/* Chart Tabs */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold">Attendance Trends</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {view === "weekly" ? "This week's" : "This month's"} attendance breakdown
              </p>
            </div>
            <Tabs value={view} onValueChange={(v) => setView(v as "weekly" | "monthly")}>
              <TabsList>
                <TabsTrigger value="weekly">Weekly</TabsTrigger>
                <TabsTrigger value="monthly">Monthly</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorLate" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--warning))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--warning))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey={view === "weekly" ? "shortDate" : "date"} 
                  className="text-xs fill-muted-foreground"
                />
                <YAxis className="text-xs fill-muted-foreground" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius)",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="present"
                  stroke="hsl(var(--primary))"
                  fillOpacity={1}
                  fill="url(#colorPresent)"
                  name="Present"
                />
                <Area
                  type="monotone"
                  dataKey="late"
                  stroke="hsl(var(--warning))"
                  fillOpacity={1}
                  fill="url(#colorLate)"
                  name="Late"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Breakdown Bar Chart */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold">Daily Breakdown</CardTitle>
            <p className="text-sm text-muted-foreground">Attendance by status per day</p>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData.slice(0, 7)}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="shortDate" className="text-xs fill-muted-foreground" />
                  <YAxis className="text-xs fill-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="present" name="Present" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="late" name="Late" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="absent" name="Absent" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Adherence Issues */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold">Adherence Issues</CardTitle>
            <p className="text-sm text-muted-foreground">Attendance problems for the period</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <StatusItem label="Late Arrivals" value={totalLate} color="warning" />
              <StatusItem label="Absences" value={totalAbsent} color="destructive" />
              <StatusItem label="On Leave" value={totalOnLeave} color="info" />
              <StatusItem label="Total Records" value={chartData.reduce((acc, d) => acc + d.present + d.late + d.absent + d.onLeave, 0)} color="muted" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Department Comparison */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-lg font-semibold">Department Comparison</CardTitle>
          <p className="text-sm text-muted-foreground">Attendance rates by department</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {(departmentData || []).map((dept) => (
              <div key={dept.name} className="p-4 rounded-lg border border-border bg-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground">{dept.name}</span>
                  <Badge variant={dept.rate >= 90 ? "default" : "secondary"}>
                    {dept.rate}%
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{dept.employees} employees</p>
                <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${dept.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
