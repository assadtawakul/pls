import { useState, useMemo } from "react";
import { Calendar as CalendarIcon, Clock, FolderKanban, TrendingUp, BarChart3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, subMonths, eachDayOfInterval, isWeekend, getDay } from "date-fns";
import { cn } from "@/lib/utils";

type QuickFilter = "this_week" | "this_month" | "last_month" | "custom";

export default function EmployeeTimesheet() {
  const { employee } = useCurrentEmployee();
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("this_month");
  const [dateRange, setDateRange] = useState({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const handleQuickFilter = (filter: QuickFilter) => {
    setQuickFilter(filter);
    const today = new Date();
    switch (filter) {
      case "this_week":
        setDateRange({ from: startOfWeek(today, { weekStartsOn: 1 }), to: endOfWeek(today, { weekStartsOn: 1 }) });
        break;
      case "this_month":
        setDateRange({ from: startOfMonth(today), to: endOfMonth(today) });
        break;
      case "last_month":
        const lm = subMonths(today, 1);
        setDateRange({ from: startOfMonth(lm), to: endOfMonth(lm) });
        break;
    }
  };

  // Fetch attendance
  const { data: attendance = [], isLoading: attLoading } = useQuery({
    queryKey: ["timesheet-attendance", employee?.id, format(dateRange.from, "yyyy-MM-dd"), format(dateRange.to, "yyyy-MM-dd")],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data } = await supabase
        .from("attendance")
        .select("*")
        .eq("employee_id", employee.id)
        .gte("date", format(dateRange.from, "yyyy-MM-dd"))
        .lte("date", format(dateRange.to, "yyyy-MM-dd"))
        .order("date", { ascending: false });
      return data || [];
    },
    enabled: !!employee?.id,
  });

  // Fetch daily report items
  const { data: reportItems = [], isLoading: itemsLoading } = useQuery({
    queryKey: ["timesheet-report-items", employee?.id, format(dateRange.from, "yyyy-MM-dd"), format(dateRange.to, "yyyy-MM-dd")],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data } = await supabase
        .from("daily_report_items")
        .select("*, report:daily_reports!inner(report_date, employee_id)")
        .eq("report.employee_id", employee.id)
        .gte("report.report_date", format(dateRange.from, "yyyy-MM-dd"))
        .lte("report.report_date", format(dateRange.to, "yyyy-MM-dd"));
      return data || [];
    },
    enabled: !!employee?.id,
  });

  // Aggregate attendance by date
  const attendanceByDate = useMemo(() => {
    const map = new Map<string, { checkIn: string | null; checkOut: string | null; breakMin: number; workedHours: number; sessions: number }>();
    for (const r of attendance) {
      const existing = map.get(r.date);
      const cin = r.check_in ? new Date(r.check_in) : null;
      const cout = r.check_out ? new Date(r.check_out) : null;
      const sessionHours = cin && cout ? (cout.getTime() - cin.getTime()) / 3600000 : cin ? (Date.now() - cin.getTime()) / 3600000 : 0;

      if (!existing) {
        map.set(r.date, {
          checkIn: r.check_in,
          checkOut: r.check_out,
          breakMin: r.break_duration || 0,
          workedHours: sessionHours,
          sessions: 1,
        });
      } else {
        if (r.check_in && (!existing.checkIn || r.check_in < existing.checkIn)) existing.checkIn = r.check_in;
        if (r.check_out && (!existing.checkOut || r.check_out > existing.checkOut)) existing.checkOut = r.check_out;
        existing.breakMin += r.break_duration || 0;
        existing.workedHours += sessionHours;
        existing.sessions += 1;
      }
    }
    return map;
  }, [attendance]);

  // Aggregate report items by date
  const reportByDate = useMemo(() => {
    const map = new Map<string, { totalHours: number; projects: string[] }>();
    for (const item of reportItems) {
      const date = (item as any).report?.report_date;
      if (!date) continue;
      const existing = map.get(date);
      if (!existing) {
        map.set(date, { totalHours: item.hours, projects: [item.project_name] });
      } else {
        existing.totalHours += item.hours;
        if (!existing.projects.includes(item.project_name)) existing.projects.push(item.project_name);
      }
    }
    return map;
  }, [reportItems]);

  // Build daily rows
  const allDates = useMemo(() => {
    const days = eachDayOfInterval({ start: dateRange.from, end: dateRange.to })
      .filter(d => !isWeekend(d) && d <= new Date())
      .map(d => format(d, "yyyy-MM-dd"));
    return days.sort((a, b) => b.localeCompare(a));
  }, [dateRange]);

  // Stats
  const stats = useMemo(() => {
    let totalWorked = 0;
    let totalLogged = 0;
    let workingDays = 0;
    for (const date of allDates) {
      workingDays++;
      const att = attendanceByDate.get(date);
      if (att) totalWorked += Math.max(0, att.workedHours - att.breakMin / 60);
      const rep = reportByDate.get(date);
      if (rep) totalLogged += rep.totalHours;
    }
    return {
      workingDays,
      totalWorked: totalWorked.toFixed(1),
      totalLogged: totalLogged.toFixed(1),
      avgDaily: workingDays > 0 ? (totalLogged / workingDays).toFixed(1) : "0",
    };
  }, [allDates, attendanceByDate, reportByDate]);

  // Weekly bar chart
  const weeklyData = useMemo(() => {
    const today = new Date();
    const ws = startOfWeek(today, { weekStartsOn: 1 });
    const we = endOfWeek(today, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start: ws, end: we });
    return days.map(d => {
      const dateStr = format(d, "yyyy-MM-dd");
      const rep = reportByDate.get(dateStr);
      return { day: format(d, "EEE"), hours: rep?.totalHours || 0 };
    });
  }, [reportByDate]);

  const totalWeeklyHours = weeklyData.reduce((s, d) => s + d.hours, 0);
  const isLoading = attLoading || itemsLoading;

  // Selected date detail items
  const selectedDateItems = useMemo(() => {
    if (!selectedDate) return [];
    return reportItems.filter((item: any) => item.report?.report_date === selectedDate);
  }, [selectedDate, reportItems]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Timesheet</h1>
        <p className="text-muted-foreground">View your logged work hours and project time</p>
      </div>

      {/* Date Range Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={quickFilter} onValueChange={(v) => handleQuickFilter(v as QuickFilter)}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="this_week">This Week</SelectItem>
            <SelectItem value="this_month">This Month</SelectItem>
            <SelectItem value="last_month">Last Month</SelectItem>
            <SelectItem value="custom">Custom</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2"><CalendarIcon className="h-4 w-4" />{format(dateRange.from, "MMM d")}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateRange.from} onSelect={(d) => d && (setDateRange(prev => ({ ...prev, from: d })), setQuickFilter("custom"))} className={cn("p-3 pointer-events-auto")} />
            </PopoverContent>
          </Popover>
          <span className="text-muted-foreground text-sm">to</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2"><CalendarIcon className="h-4 w-4" />{format(dateRange.to, "MMM d")}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateRange.to} onSelect={(d) => d && (setDateRange(prev => ({ ...prev, to: d })), setQuickFilter("custom"))} className={cn("p-3 pointer-events-auto")} />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Working Days</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{stats.workingDays}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Hours Worked</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalWorked}h</div><p className="text-xs text-muted-foreground">from attendance</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Hours Logged</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-primary">{stats.totalLogged}h</div><p className="text-xs text-muted-foreground">from daily reports</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Avg Daily Hours</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{stats.avgDaily}h</div></CardContent></Card>
      </div>

      {/* Weekly Insights */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base"><TrendingUp className="h-4 w-4" />Weekly Insights</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end justify-between gap-2 h-20">
            {weeklyData.map((day, idx) => {
              const maxHours = Math.max(...weeklyData.map(d => d.hours), 8);
              const height = day.hours > 0 ? (day.hours / maxHours) * 64 : 4;
              return (
                <div key={day.day} className="flex flex-col items-center gap-1 flex-1">
                  <div className={cn("w-full rounded-t transition-all", day.hours > 0 ? "bg-primary/60" : "bg-muted")} style={{ height: `${height}px` }} />
                  <span className="text-xs text-muted-foreground">{day.day}</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <div className="flex items-center gap-4">
              <div><p className="text-sm text-muted-foreground">Weekly Total</p><p className="text-lg font-semibold">{totalWeeklyHours.toFixed(1)}h</p></div>
            </div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{totalWeeklyHours >= 40 ? "On track" : `${(40 - totalWeeklyHours).toFixed(0)}h to goal`}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Daily Breakdown Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5" />Daily Breakdown</CardTitle>
          <CardDescription>{format(dateRange.from, "MMM d")} – {format(dateRange.to, "MMM d, yyyy")}</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? <Skeleton className="h-48" /> : allDates.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">No working days in this period</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Check In</TableHead>
                  <TableHead>Check Out</TableHead>
                  <TableHead>Hours Worked</TableHead>
                  <TableHead>Hours Logged</TableHead>
                  <TableHead>Projects</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allDates.map(dateStr => {
                  const att = attendanceByDate.get(dateStr);
                  const rep = reportByDate.get(dateStr);
                  const netWorked = att ? Math.max(0, att.workedHours - att.breakMin / 60) : 0;
                  return (
                    <TableRow
                      key={dateStr}
                      className={cn("cursor-pointer", selectedDate === dateStr && "bg-muted/50")}
                      onClick={() => setSelectedDate(dateStr === selectedDate ? null : dateStr)}
                    >
                      <TableCell className="font-medium">{format(new Date(dateStr), "EEE, MMM d")}</TableCell>
                      <TableCell>{att?.checkIn ? format(new Date(att.checkIn), "h:mm a") : "—"}</TableCell>
                      <TableCell>{att?.checkOut ? format(new Date(att.checkOut), "h:mm a") : "—"}</TableCell>
                      <TableCell>{netWorked > 0 ? `${netWorked.toFixed(1)}h` : "—"}</TableCell>
                      <TableCell className="font-semibold">{rep ? `${rep.totalHours.toFixed(1)}h` : "—"}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {rep?.projects.map(p => <Badge key={p} variant="outline" className="text-xs">{p}</Badge>) || <span className="text-muted-foreground text-sm">—</span>}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Selected Date Detail */}
      {selectedDate && selectedDateItems.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><FolderKanban className="h-5 w-5" />{format(new Date(selectedDate), "EEEE, MMMM d, yyyy")}</CardTitle>
            <CardDescription>{selectedDateItems.length} project entries</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {selectedDateItems.map((item: any) => (
                <div key={item.id} className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><FolderKanban className="h-5 w-5 text-primary" /></div>
                    <div>
                      <p className="font-medium">{item.project_name}</p>
                      <p className="text-sm text-muted-foreground">{item.description || "No description"}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono"><Clock className="h-3 w-3 mr-1" />{item.hours}h</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
