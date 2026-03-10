import { useState, useMemo } from "react";
import { FileText, Calendar, Clock, CheckCircle, Search, Eye, Filter, BarChart3, Target, TrendingUp, PieChart as PieChartIcon } from "lucide-react";
import { ReportDetailModal } from "@/components/employee/ReportDetailModal";
import { getCheckInStatus } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { useDailyReports } from "@/hooks/useDailyReports";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useEmployeeGoals } from "@/hooks/useEmployeeGoals";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, subMonths, eachDayOfInterval, isWeekend, isBefore, isAfter, startOfDay } from "date-fns";
import { cn } from "@/lib/utils";

const statusColors: Record<string, string> = {
  submitted: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  reviewed: "bg-green-500/10 text-green-600 border-green-500/20",
  draft: "bg-muted text-muted-foreground border-muted",
};

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(142, 76%, 36%)",
  "hsl(221, 83%, 53%)",
  "hsl(45, 93%, 47%)",
  "hsl(280, 65%, 60%)",
  "hsl(0, 84%, 60%)",
  "hsl(180, 70%, 45%)",
  "hsl(330, 65%, 55%)",
  "hsl(200, 70%, 50%)",
  "hsl(30, 80%, 55%)",
];

type QuickFilter = "this_week" | "this_month" | "last_month" | "custom";

export default function EmployeeReports() {
  const { myReports, isLoading } = useDailyReports();
  const { employee } = useCurrentEmployee();
  const { organization } = useUserOrganization();
  const { kpis, feedbackComments, isLoading: kpiLoading } = useEmployeeGoals();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [dateFilter, setDateFilter] = useState("all");

  // Shared date range for analytical tabs
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("this_month");
  const [dateRange, setDateRange] = useState({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });

  // Fetch employee's office start time
  const { data: profInfo } = useQuery({
    queryKey: ["employee-prof-info-reports", employee?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("employee_professional_info")
        .select("office_start_time")
        .eq("employee_id", employee!.id)
        .maybeSingle();
      return data;
    },
    enabled: !!employee?.id,
  });
  const officeStartTime = profInfo?.office_start_time || "09:00";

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
        const lastMonth = subMonths(today, 1);
        setDateRange({ from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) });
        break;
    }
  };

  // --- My Reports tab ---
  const filteredReports = useMemo(() => {
    let reports = myReports;
    if (searchTerm) {
      reports = reports.filter((report) =>
        report.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        format(new Date(report.report_date), "MMMM d, yyyy").toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (dateFilter !== "all") {
      const now = new Date();
      let startDate: Date;
      let endDate: Date | null = null;
      switch (dateFilter) {
        case "thisWeek": startDate = startOfWeek(now, { weekStartsOn: 1 }); break;
        case "thisMonth": startDate = startOfMonth(now); break;
        case "lastMonth":
          startDate = startOfMonth(subMonths(now, 1));
          endDate = endOfMonth(subMonths(now, 1));
          break;
        default: return reports;
      }
      reports = reports.filter((r) => {
        const reportDate = startOfDay(new Date(r.report_date));
        const afterStart = !isBefore(reportDate, startOfDay(startDate));
        const beforeEnd = endDate ? !isAfter(reportDate, startOfDay(endDate)) : true;
        return afterStart && beforeEnd;
      });
    }
    return reports;
  }, [myReports, searchTerm, dateFilter]);

  // --- Time Summary tab ---
  const { data: attendanceData, isLoading: attendanceLoading } = useQuery({
    queryKey: ["employee-attendance-range", employee?.id, dateRange.from, dateRange.to],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data, error } = await supabase
        .from("attendance")
        .select("*")
        .eq("employee_id", employee.id)
        .gte("date", format(dateRange.from, "yyyy-MM-dd"))
        .lte("date", format(dateRange.to, "yyyy-MM-dd"))
        .order("date", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!employee?.id,
  });

  // --- Productivity tab ---
  const { data: reportItems, isLoading: itemsLoading } = useQuery({
    queryKey: ["report-items-range", employee?.id, dateRange.from, dateRange.to],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data, error } = await supabase
        .from("daily_report_items")
        .select("*, report:daily_reports!inner(report_date, employee_id)")
        .eq("report.employee_id", employee.id)
        .gte("report.report_date", format(dateRange.from, "yyyy-MM-dd"))
        .lte("report.report_date", format(dateRange.to, "yyyy-MM-dd"));
      if (error) throw error;
      return data || [];
    },
    enabled: !!employee?.id,
  });

  // Pie chart data for productivity
  const productivityPieData = useMemo(() => {
    if (!reportItems) return [];
    const projectMap: Record<string, number> = {};
    reportItems.forEach((item: any) => {
      const name = item.project_name || "Unknown";
      projectMap[name] = (projectMap[name] || 0) + item.hours;
    });
    return Object.entries(projectMap).map(([name, hours]) => ({ name, value: Number(hours.toFixed(1)) }));
  }, [reportItems]);

  const totalProductivityHours = productivityPieData.reduce((sum, d) => sum + d.value, 0);

  // --- Adherence tab ---
  const { data: dailyReportDates } = useQuery({
    queryKey: ["employee-reports-range", employee?.id, dateRange.from, dateRange.to],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data } = await supabase
        .from("daily_reports")
        .select("report_date")
        .eq("employee_id", employee.id)
        .gte("report_date", format(dateRange.from, "yyyy-MM-dd"))
        .lte("report_date", format(dateRange.to, "yyyy-MM-dd"));
      return data || [];
    },
    enabled: !!employee?.id,
  });

  const reportDatesSet = new Set(dailyReportDates?.map(r => r.report_date) || []);
  const workingDays = eachDayOfInterval({ start: dateRange.from, end: dateRange.to }).filter(day => !isWeekend(day) && day <= new Date());
  const attendedDays = attendanceData?.filter(a => ["checked_in", "checked_out", "half_day"].includes(a.status)).length || 0;
  const absentDays = attendanceData?.filter(a => a.status === "absent").length || 0;
  const lateDays = attendanceData?.filter(a => a.check_in && getCheckInStatus(new Date(a.check_in), officeStartTime) === "late").length || 0;
  const adherencePercentage = workingDays.length > 0 ? Math.round((attendedDays / workingDays.length) * 100) : 0;

  const totalReports = myReports.length;
  const totalHours = myReports.reduce((sum, r) => sum + r.total_work_hours, 0);
  const avgHours = totalReports > 0 ? (totalHours / totalReports).toFixed(1) : "0";

  // Date range picker component
  const DateRangePicker = () => (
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
            <Button variant="outline" size="sm" className="gap-2"><Calendar className="h-4 w-4" />{format(dateRange.from, "MMM d")}</Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <CalendarPicker mode="single" selected={dateRange.from} onSelect={(d) => d && (setDateRange(prev => ({ ...prev, from: d })), setQuickFilter("custom"))} className={cn("p-3 pointer-events-auto")} />
          </PopoverContent>
        </Popover>
        <span className="text-muted-foreground text-sm">to</span>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2"><Calendar className="h-4 w-4" />{format(dateRange.to, "MMM d")}</Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <CalendarPicker mode="single" selected={dateRange.to} onSelect={(d) => d && (setDateRange(prev => ({ ...prev, to: d })), setQuickFilter("custom"))} className={cn("p-3 pointer-events-auto")} />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">View reports and analytics</p>
      </div>

      <Tabs defaultValue="my-reports">
        <TabsList className="flex-wrap">
          <TabsTrigger value="my-reports">My Reports</TabsTrigger>
          <TabsTrigger value="time-summary">Time Summary</TabsTrigger>
          <TabsTrigger value="productivity">Productivity</TabsTrigger>
          <TabsTrigger value="adherence">Adherence</TabsTrigger>
          <TabsTrigger value="kpi">KPI Adherence</TabsTrigger>
        </TabsList>

        {/* ========== MY REPORTS ========== */}
        <TabsContent value="my-reports" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Reports</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{totalReports}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Hours Logged</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{totalHours}h</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Avg Hours/Report</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{avgHours}h</div></CardContent></Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" />My Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search reports..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <Select value={dateFilter} onValueChange={setDateFilter}>
                    <SelectTrigger className="w-[150px]"><SelectValue placeholder="All Time" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="thisWeek">This Week</SelectItem>
                      <SelectItem value="thisMonth">This Month</SelectItem>
                      <SelectItem value="lastMonth">Last Month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isLoading ? (
                <div className="space-y-3"><Skeleton className="h-16" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div>
              ) : filteredReports.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">{searchTerm ? "No reports match your search" : "No reports submitted yet"}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReports.map((report) => (
                    <div key={report.id} className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center"><Calendar className="h-5 w-5 text-primary" /></div>
                        <div>
                          <p className="font-medium">{report.title}</p>
                          <p className="text-sm text-muted-foreground">{format(new Date(report.report_date), "EEEE, MMMM d, yyyy")}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-semibold flex items-center gap-1"><Clock className="h-4 w-4 text-muted-foreground" />{report.net_work_hours}h</p>
                          <p className="text-xs text-muted-foreground">{report.break_minutes ? `${report.break_minutes}m break` : "No break"}</p>
                        </div>
                        <Badge variant="outline" className={statusColors[report.status || "submitted"]}>{report.status || "submitted"}</Badge>
                        <Button variant="ghost" size="icon" onClick={() => setSelectedReport(report)}><Eye className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ========== TIME SUMMARY ========== */}
        <TabsContent value="time-summary" className="space-y-4">
          <DateRangePicker />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Clock className="h-5 w-5" />Time Summary</CardTitle>
              <CardDescription>{format(dateRange.from, "MMM d")} – {format(dateRange.to, "MMM d, yyyy")}</CardDescription>
            </CardHeader>
            <CardContent>
              {attendanceLoading ? <Skeleton className="h-48" /> : !attendanceData?.length ? (
                <div className="py-12 text-center text-muted-foreground">No attendance records for this period</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Check In</TableHead>
                      <TableHead>Check Out</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Break</TableHead>
                      <TableHead>Net Hours</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendanceData.map((a) => {
                      const cin = a.check_in ? new Date(a.check_in) : null;
                      const cout = a.check_out ? new Date(a.check_out) : null;
                      const totalH = cin && cout ? ((cout.getTime() - cin.getTime()) / 3600000) : 0;
                      const breakH = (a.break_duration || 0) / 60;
                      const netH = Math.max(0, totalH - breakH);
                      return (
                        <TableRow key={a.id}>
                          <TableCell className="font-medium">{format(new Date(a.date), "EEE, MMM d")}</TableCell>
                          <TableCell>{cin ? format(cin, "h:mm a") : "—"}</TableCell>
                          <TableCell>{cout ? format(cout, "h:mm a") : "—"}</TableCell>
                          <TableCell>{totalH ? `${totalH.toFixed(1)}h` : "—"}</TableCell>
                          <TableCell>{a.break_duration ? `${a.break_duration}m` : "—"}</TableCell>
                          <TableCell className="font-semibold">{netH ? `${netH.toFixed(1)}h` : "—"}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ========== PRODUCTIVITY ========== */}
        <TabsContent value="productivity" className="space-y-4">
          <DateRangePicker />
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><PieChartIcon className="h-5 w-5" />Time Distribution</CardTitle>
                <CardDescription>{totalProductivityHours.toFixed(1)}h total</CardDescription>
              </CardHeader>
              <CardContent>
                {itemsLoading ? <Skeleton className="h-[280px]" /> : productivityPieData.length === 0 ? (
                  <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">No data for this period</div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={productivityPieData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={2} dataKey="value" label={({ name, value }) => `${((value / totalProductivityHours) * 100).toFixed(0)}%`} labelLine={false}>
                        {productivityPieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(value: number) => `${value}h`} />
                      <Legend layout="vertical" align="left" verticalAlign="bottom" wrapperStyle={{ fontSize: "11px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" />Detailed Log</CardTitle>
              </CardHeader>
              <CardContent>
                {itemsLoading ? <Skeleton className="h-48" /> : !reportItems?.length ? (
                  <div className="py-12 text-center text-muted-foreground">No report items for this period</div>
                ) : (
                  <div className="max-h-[400px] overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Project</TableHead>
                          <TableHead>Time</TableHead>
                          <TableHead>Description</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportItems.map((item: any) => (
                          <TableRow key={item.id}>
                            <TableCell className="whitespace-nowrap">{format(new Date(item.report.report_date), "MMM d")}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[productivityPieData.findIndex(p => p.name === item.project_name) % PIE_COLORS.length] }} />
                                {item.project_name}
                              </div>
                            </TableCell>
                            <TableCell className="font-medium">{item.hours}h</TableCell>
                            <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">{item.description || "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ========== ADHERENCE ========== */}
        <TabsContent value="adherence" className="space-y-4">
          <DateRangePicker />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Adherence Rate</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{adherencePercentage}%</div><Progress value={adherencePercentage} className="mt-2" /></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2"><CheckCircle className="h-4 w-4 text-emerald-500" />Present</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-emerald-600">{attendedDays}</div><p className="text-sm text-muted-foreground">of {workingDays.length} working days</p></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Absent</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-destructive">{absentDays}</div></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Late Arrivals</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-amber-600">{lateDays}</div></CardContent></Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5" />Daily Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {attendanceLoading ? <Skeleton className="h-48" /> : !attendanceData?.length ? (
                <div className="py-12 text-center text-muted-foreground">No attendance records</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Check In</TableHead>
                      <TableHead>Check Out</TableHead>
                      <TableHead>Hours</TableHead>
                      <TableHead>Tags</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendanceData.map((r) => {
                      const cin = r.check_in ? new Date(r.check_in) : null;
                      const cout = r.check_out ? new Date(r.check_out) : null;
                      const hrs = cin && cout ? ((cout.getTime() - cin.getTime()) / 3600000).toFixed(1) : "—";
                      const tags: { label: string; variant: "default" | "secondary" | "destructive" | "outline" }[] = [];
                      if (cin) {
                        const cinStatus = getCheckInStatus(cin, officeStartTime);
                        if (cinStatus === "early") tags.push({ label: "Early", variant: "default" });
                        else if (cinStatus === "late") tags.push({ label: "Late", variant: "destructive" });
                      }
                      if (cin && !cout && new Date(r.date) < new Date(new Date().toDateString())) tags.push({ label: "Forgot Checkout", variant: "destructive" });
                      if (cin && !reportDatesSet.has(r.date) && new Date(r.date) < new Date(new Date().toDateString())) tags.push({ label: "Forgot to Submit Report", variant: "destructive" });

                      const isLate = cin && getCheckInStatus(cin, officeStartTime) === "late";
                      const statusLabel = isLate ? "Late" : r.status === "checked_in" || r.status === "checked_out" ? "Present" : r.status;

                      return (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium">{format(new Date(r.date), "EEE, MMM d")}</TableCell>
                          <TableCell><Badge variant={isLate ? "destructive" : "default"}>{statusLabel}</Badge></TableCell>
                          <TableCell>{cin ? format(cin, "h:mm a") : "—"}</TableCell>
                          <TableCell>{cout ? format(cout, "h:mm a") : "—"}</TableCell>
                          <TableCell>{hrs !== "—" ? `${hrs}h` : "—"}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {tags.map((tag, i) => <Badge key={i} variant={tag.variant} className="text-xs">{tag.label}</Badge>)}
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
        </TabsContent>

        {/* ========== KPI ADHERENCE ========== */}
        <TabsContent value="kpi" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Target className="h-5 w-5" />KPI Adherence</CardTitle>
              <CardDescription>Your designation KPIs and performance feedback</CardDescription>
            </CardHeader>
            <CardContent>
              {kpiLoading ? <Skeleton className="h-48" /> : kpis.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">
                  <Target className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>No KPIs defined for your designation</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>KPI</TableHead>
                        <TableHead className="text-right">Weight</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {kpis.map((kpi) => (
                        <TableRow key={kpi.id}>
                          <TableCell className="font-medium">{kpi.kpi_name}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant="secondary">{kpi.weight}%</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {feedbackComments.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold">Manager Feedback History</h3>
                      {feedbackComments.map((fb) => (
                        <div key={fb.id} className="p-3 rounded-lg border bg-muted/30">
                          <div className="flex items-center justify-between mb-1">
                            <Badge variant="outline">{fb.cycle_month}</Badge>
                            {fb.rolled_out_at && <span className="text-xs text-muted-foreground">{format(new Date(fb.rolled_out_at), "MMM d, yyyy")}</span>}
                          </div>
                          <p className="text-sm text-muted-foreground">{fb.comments}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Report Detail Modal */}
      <ReportDetailModal selectedReport={selectedReport} onClose={() => setSelectedReport(null)} statusColors={statusColors} />
    </div>
  );
}
