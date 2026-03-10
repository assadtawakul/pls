import { useState, useMemo } from "react";
import { BarChart3, Calendar as CalendarIcon, Clock, CheckCircle2, XCircle, AlertCircle, Tag } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useEmployeeLeaveQuota } from "@/hooks/useEmployeeLeaveQuota";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, subMonths, eachDayOfInterval, isWeekend } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { isEarlyDay, isLateCheckIn } from "@/lib/utils";

type QuickFilter = "this_week" | "this_month" | "last_month" | "custom";
type TagFilter = "all" | "late" | "early_day" | "forgot_checkout" | "no_report" | "forgot_wrapup" | "incomplete_hours" | "non_working_day" | "manual_break" | "forgot_checkin" | "half_day" | "leave";

export default function EmployeeAdherence() {
  const { employee, isLoading: employeeLoading } = useCurrentEmployee();
  const { organization } = useUserOrganization();
  const { total, used, remaining } = useEmployeeLeaveQuota();
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("this_month");
  const [tagFilter, setTagFilter] = useState<TagFilter>("all");
  const [dateRange, setDateRange] = useState({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });

  // Fetch employee's office start time
  const { data: profInfo } = useQuery({
    queryKey: ["employee-prof-info", employee?.id],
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

  const { data: attendance, isLoading: attendanceLoading } = useQuery({
    queryKey: ["employee-attendance-range", employee?.id, dateRange.from, dateRange.to],
    queryFn: async () => {
      if (!employee?.id || !organization?.id) return [];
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
    enabled: !!employee?.id && !!organization?.id,
  });

  // Fetch daily reports with items to get logged project hours
  const { data: dailyReports } = useQuery({
    queryKey: ["employee-reports-range", employee?.id, dateRange.from, dateRange.to],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data } = await supabase
        .from("daily_reports")
        .select("report_date, id, daily_report_items(hours)")
        .eq("employee_id", employee.id)
        .gte("report_date", format(dateRange.from, "yyyy-MM-dd"))
        .lte("report_date", format(dateRange.to, "yyyy-MM-dd"));
      return data || [];
    },
    enabled: !!employee?.id,
  });

  // Fetch stored tags from employee_daily_tags
  const { data: storedTags } = useQuery({
    queryKey: ["adherence-stored-tags", employee?.id, format(dateRange.from, "yyyy-MM-dd"), format(dateRange.to, "yyyy-MM-dd")],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data } = await supabase
        .from("employee_daily_tags")
        .select("tag_date, tag_type")
        .eq("employee_id", employee.id)
        .gte("tag_date", format(dateRange.from, "yyyy-MM-dd"))
        .lte("tag_date", format(dateRange.to, "yyyy-MM-dd"));
      return data || [];
    },
    enabled: !!employee?.id,
  });

  const reportDates = new Set(dailyReports?.map(r => r.report_date) || []);

  // Map of report_date -> total logged project hours
  const reportHoursByDate = useMemo(() => {
    const map = new Map<string, number>();
    if (dailyReports) {
      for (const report of dailyReports) {
        const items = (report as any).daily_report_items || [];
        const totalHours = items.reduce((sum: number, item: any) => sum + (item.hours || 0), 0);
        map.set(report.report_date, (map.get(report.report_date) || 0) + totalHours);
      }
    }
    return map;
  }, [dailyReports]);
  
  const storedTagsByDate = useMemo(() => {
    const map = new Map<string, Set<string>>();
    if (storedTags) {
      for (const tag of storedTags) {
        if (!map.has(tag.tag_date)) map.set(tag.tag_date, new Set());
        map.get(tag.tag_date)!.add(tag.tag_type);
      }
    }
    return map;
  }, [storedTags]);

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

  // Group attendance by date to handle multi-round
  const attendanceByDate = useMemo(() => {
    if (!attendance) return [];
    const dateMap = new Map<string, any[]>();
    for (const r of attendance) {
      if (!dateMap.has(r.date)) dateMap.set(r.date, []);
      dateMap.get(r.date)!.push(r);
    }
    return Array.from(dateMap.entries()).map(([date, rounds]) => {
      const earliestCheckIn = rounds
        .filter(r => r.check_in)
        .sort((a, b) => new Date(a.check_in).getTime() - new Date(b.check_in).getTime())[0]?.check_in || null;
      const latestCheckOut = rounds
        .filter(r => r.check_out)
        .sort((a, b) => new Date(b.check_out).getTime() - new Date(a.check_out).getTime())[0]?.check_out || null;
      const totalBreak = rounds.reduce((s, r) => s + (r.break_duration || 0), 0);
      const statuses = rounds.map(r => r.status);
      const status = statuses.includes("checked_in") || statuses.includes("on_break")
        ? "checked_in"
        : statuses.includes("checked_out") ? "checked_out" : statuses[0];
      const allClosed = rounds.every(r => r.status === "checked_out" || !r.check_in);
      return { date, check_in: earliestCheckIn, check_out: latestCheckOut, break_duration: totalBreak, status, rounds: rounds.length, allClosed };
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [attendance]);

  const workingDays = eachDayOfInterval({ start: dateRange.from, end: dateRange.to })
    .filter(day => !isWeekend(day) && day <= new Date());
  
  const attendedDays = attendanceByDate.filter(a => a.status === "checked_in" || a.status === "checked_out" || a.status === "half_day").length;
  const absentDays = attendanceByDate.filter(a => a.status === "absent").length;
  const lateDays = attendanceByDate.filter(a => {
    if (!a.check_in) return false;
    return isLateCheckIn(new Date(a.check_in), officeStartTime);
  }).length;

  const adherencePercentage = workingDays.length > 0 ? Math.round((attendedDays / workingDays.length) * 100) : 0;

  const isLoading = employeeLoading || attendanceLoading;

  // Count lates in the current month for fine calculation
  const lateCountThisMonth = useMemo(() => {
    const monthStart = format(startOfMonth(new Date()), "yyyy-MM-dd");
    const monthEnd = format(endOfMonth(new Date()), "yyyy-MM-dd");
    let count = 0;
    for (const record of attendanceByDate) {
      if (record.date >= monthStart && record.date <= monthEnd && record.check_in) {
        if (isLateCheckIn(new Date(record.check_in), officeStartTime)) count++;
      }
    }
    return count;
  }, [attendanceByDate, officeStartTime]);

  // Track late index per month for fine display
  const lateIndexByDate = useMemo(() => {
    // Group by month, count lates in order
    const monthMap = new Map<string, { date: string; index: number }[]>();
    const sorted = [...attendanceByDate].sort((a, b) => a.date.localeCompare(b.date));
    for (const record of sorted) {
      if (!record.check_in) continue;
      if (!isLateCheckIn(new Date(record.check_in), officeStartTime)) continue;
      const month = record.date.substring(0, 7);
      if (!monthMap.has(month)) monthMap.set(month, []);
      const arr = monthMap.get(month)!;
      arr.push({ date: record.date, index: arr.length + 1 });
    }
    const result = new Map<string, number>();
    for (const entries of monthMap.values()) {
      for (const entry of entries) {
        result.set(entry.date, entry.index);
      }
    }
    return result;
  }, [attendanceByDate, officeStartTime]);

  const getAdherenceTags = (record: any) => {
    const tags: { label: string; variant: "default" | "secondary" | "destructive" | "outline" }[] = [];
    const dateStr = record.date;
    const storedForDate = storedTagsByDate.get(dateStr);
    const isPastDay = new Date(record.date) < new Date(new Date().toDateString());
    const loggedHours = reportHoursByDate.get(dateStr) || 0;
    const hasReport = reportDates.has(dateStr);
    const missedCheckout = record.check_in && !record.check_out && !record.allClosed && isPastDay;
    const missedReport = record.check_in && !hasReport && isPastDay;

    // Early Day (30+ min before office start)
    if (record.check_in && isEarlyDay(new Date(record.check_in), officeStartTime)) {
      tags.push({ label: "Early Day", variant: "default" });
    }

    // Late (with fine logic)
    if (record.check_in && isLateCheckIn(new Date(record.check_in), officeStartTime)) {
      const lateIdx = lateIndexByDate.get(dateStr) || 0;
      if (lateIdx > 2) {
        tags.push({ label: `Late (500 fine)`, variant: "destructive" });
      } else {
        tags.push({ label: "Late", variant: "destructive" });
      }
    }

    // Forgot to Wrap-up: BOTH missed checkout AND missed report
    if (missedCheckout && missedReport) {
      tags.push({ label: "Forgot to Wrap-up (500 fine)", variant: "destructive" });
    } else {
      // Forgot Checkout only (checkout missed but report submitted)
      if (missedCheckout) {
        tags.push({ label: "Forgot Checkout", variant: "destructive" });
      } else if (storedForDate?.has("forgot_checkout")) {
        tags.push({ label: "Forgot Checkout", variant: "secondary" });
      }

      // No Report only (report missed but checkout done)
      if (missedReport && !missedCheckout) {
        tags.push({ label: "Forgot to Submit Report", variant: "destructive" });
      } else if (storedForDate?.has("no_report") && !missedReport) {
        tags.push({ label: "Forgot to Submit Report", variant: "secondary" });
      }
    }

    // Stored forgot_wrapup tag (resolved)
    if (!missedCheckout && !missedReport && storedForDate?.has("forgot_wrapup")) {
      tags.push({ label: "Forgot to Wrap-up (500 fine)", variant: "secondary" });
    }

    if (record.status === "half_day") {
      tags.push({ label: "Half Day", variant: "secondary" });
    }

    // Hours-based tags using logged project hours
    if (hasReport && isPastDay) {
      if (loggedHours < 4) {
        tags.push({ label: "Non-Working Day", variant: "destructive" });
      } else if (loggedHours < 8) {
        tags.push({ label: "Incomplete Working Hours", variant: "secondary" });
      }
    }

    // Manual break stored tag
    if (storedForDate?.has("manual_break")) {
      tags.push({ label: "Manual Breaks", variant: "outline" });
    }

    // Forgot to Check-in: source is remote_office
    const roundsForDate = attendance?.filter(a => a.date === dateStr) || [];
    if (roundsForDate.some(r => r.source === "remote_office")) {
      tags.push({ label: "Forgot to Check-in", variant: "destructive" });
    } else if (storedForDate?.has("forgot_checkin")) {
      tags.push({ label: "Forgot to Check-in", variant: "secondary" });
    }

    return tags;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Adherence</h1>
          <p className="text-muted-foreground">Track your attendance and schedule adherence</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Adherence</h1>
        <p className="text-muted-foreground">Track your attendance and schedule adherence</p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <Select value={quickFilter} onValueChange={(v) => handleQuickFilter(v as QuickFilter)}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Select period" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="this_week">This Week</SelectItem>
            <SelectItem value="this_month">This Month</SelectItem>
            <SelectItem value="last_month">Last Month</SelectItem>
            <SelectItem value="custom">Custom Range</SelectItem>
          </SelectContent>
        </Select>
        <Select value={tagFilter} onValueChange={(v) => setTagFilter(v as TagFilter)}>
          <SelectTrigger className="w-[220px]"><Tag className="h-4 w-4 mr-2" /><SelectValue placeholder="Filter by tag" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Records</SelectItem>
            <SelectItem value="late">Late</SelectItem>
            <SelectItem value="early_day">Early Day</SelectItem>
            <SelectItem value="forgot_checkout">Forgot Checkout</SelectItem>
            <SelectItem value="no_report">Forgot to Submit Report</SelectItem>
            <SelectItem value="forgot_wrapup">Forgot to Wrap-up</SelectItem>
            <SelectItem value="incomplete_hours">Incomplete Working Hours</SelectItem>
            <SelectItem value="non_working_day">Non-Working Day</SelectItem>
            <SelectItem value="manual_break">Manual Breaks</SelectItem>
            <SelectItem value="forgot_checkin">Forgot to Check-in</SelectItem>
            <SelectItem value="half_day">Half Day</SelectItem>
            <SelectItem value="leave">Leave</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2"><CalendarIcon className="h-4 w-4" />{format(dateRange.from, "MMM d, yyyy")}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateRange.from} onSelect={(d) => d && (setDateRange({ ...dateRange, from: d }), setQuickFilter("custom"))} />
            </PopoverContent>
          </Popover>
          <span className="text-muted-foreground">to</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="gap-2"><CalendarIcon className="h-4 w-4" />{format(dateRange.to, "MMM d, yyyy")}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar mode="single" selected={dateRange.to} onSelect={(d) => d && (setDateRange({ ...dateRange, to: d }), setQuickFilter("custom"))} />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Adherence Rate</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">{adherencePercentage}%</div><Progress value={adherencePercentage} className="mt-2" /></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" />Present Days</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-emerald-600">{attendedDays}</div><p className="text-sm text-muted-foreground">of {workingDays.length} working days</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2"><XCircle className="h-4 w-4 text-destructive" />Absent Days</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-destructive">{absentDays}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2"><AlertCircle className="h-4 w-4 text-amber-500" />Late Arrivals</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold text-amber-600">{lateDays}</div>{lateCountThisMonth > 2 && <p className="text-xs text-destructive mt-1">Fine: {(lateCountThisMonth - 2) * 500} ({lateCountThisMonth - 2} × 500, 2 allowed)</p>}{lateCountThisMonth > 0 && lateCountThisMonth <= 2 && <p className="text-xs text-muted-foreground mt-1">{2 - lateCountThisMonth} more allowed this month</p>}</CardContent></Card>
      </div>

      {/* Leave Quota Summary - only shown when "leave" filter is selected */}
      {tagFilter === "leave" && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Leave Quota Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">Annual Leave</p>
                <p className="text-lg font-bold">{remaining.annual} <span className="text-sm font-normal text-muted-foreground">/ {total.annual} remaining</span></p>
                <Progress value={total.annual > 0 ? (used.annual / total.annual) * 100 : 0} className="h-1.5 mt-1" />
              </div>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">Sick Leave</p>
                <p className="text-lg font-bold">{remaining.sick} <span className="text-sm font-normal text-muted-foreground">/ {total.sick} remaining</span></p>
                <Progress value={total.sick > 0 ? (used.sick / total.sick) * 100 : 0} className="h-1.5 mt-1" />
              </div>
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">Casual Leave</p>
                <p className="text-lg font-bold">{remaining.casual} <span className="text-sm font-normal text-muted-foreground">/ {total.casual} remaining</span></p>
                <Progress value={total.casual > 0 ? (used.casual / total.casual) * 100 : 0} className="h-1.5 mt-1" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5" />Attendance History</CardTitle><CardDescription>Daily breakdown for {format(dateRange.from, "MMM d")} - {format(dateRange.to, "MMM d, yyyy")}</CardDescription></CardHeader>
        <CardContent>
          {(() => {
            const TAG_LABEL_MAP: Record<TagFilter, string> = {
              all: "", late: "Late", early_day: "Early Day", forgot_checkout: "Forgot Checkout",
              no_report: "Forgot to Submit Report", forgot_wrapup: "Forgot to Wrap-up", incomplete_hours: "Incomplete Working Hours",
              non_working_day: "Non-Working Day", manual_break: "Manual Breaks", forgot_checkin: "Forgot to Check-in", half_day: "Half Day",
              leave: "On Leave",
            };
            
            // Compute tags for all records and filter
            const recordsWithTags = attendanceByDate.map(r => ({ ...r, tags: getAdherenceTags(r) }));
            const filteredRecords = tagFilter === "all" 
              ? recordsWithTags 
              : tagFilter === "leave"
              ? recordsWithTags.filter(r => r.status === "leave")
              : recordsWithTags.filter(r => r.tags.some(t => t.label.startsWith(TAG_LABEL_MAP[tagFilter])));

            // Summary calculations
            const summary = {
              late: 0, lateFine: 0, earlyDay: 0, forgotCheckout: 0, noReport: 0,
              forgotWrapup: 0, wrapupFine: 0, forgotCheckin: 0, nonWorkingDay: 0,
              incompleteHours: 0, halfDay: 0, manualBreak: 0,
            };
            // Use all records (not filtered) for summary
            for (const r of recordsWithTags) {
              for (const tag of r.tags) {
                if (tag.label.startsWith("Late")) summary.late++;
                if (tag.label === "Early Day") summary.earlyDay++;
                if (tag.label === "Forgot Checkout") summary.forgotCheckout++;
                if (tag.label === "Forgot to Submit Report") summary.noReport++;
                if (tag.label.startsWith("Forgot to Wrap-up")) { summary.forgotWrapup++; summary.wrapupFine += 500; }
                if (tag.label === "Forgot to Check-in") summary.forgotCheckin++;
                if (tag.label === "Non-Working Day") summary.nonWorkingDay++;
                if (tag.label.startsWith("Incomplete Working Hours")) summary.incompleteHours++;
                if (tag.label === "Half Day") summary.halfDay++;
                if (tag.label === "Manual Breaks") summary.manualBreak++;
                if (tag.label === "Late (500 fine)") summary.lateFine += 500;
              }
            }
            const grandTotalFine = summary.lateFine + summary.wrapupFine;
            const halfDayLeaves = Math.floor(summary.halfDay / 2);

            return (
              <>
                {filteredRecords.length > 0 ? (
                  <Table>
                    <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Tags</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {filteredRecords.map((r) => (
                        <TableRow key={r.date}>
                          <TableCell className="font-medium">
                            {format(new Date(r.date), "EEE, MMM d")}
                            {r.rounds > 1 && <span className="ml-1 text-xs text-muted-foreground">({r.rounds} sessions)</span>}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {r.tags.map((tag, i) => (
                                <Badge key={i} variant={tag.variant} className="text-xs">{tag.label}</Badge>
                              ))}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                    <BarChart3 className="h-12 w-12 mb-4 opacity-30" />
                    <p>No attendance records found for this period</p>
                  </div>
                )}

                {/* Summary Card */}
                {recordsWithTags.length > 0 && (
                  <div className="mt-6 border rounded-lg p-4 bg-muted/30">
                    <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><BarChart3 className="h-4 w-4" />Adherence Summary</h3>
                    <div className="space-y-1.5 text-sm">
                      {summary.late > 0 && (
                        <div className="flex items-center justify-between py-1 border-b border-border/50">
                          <span className="text-muted-foreground">Late Arrivals: <span className="font-medium text-foreground">{summary.late}</span> <span className="text-xs">(2 allowed)</span></span>
                          <span className="text-destructive font-medium">penalty: {summary.lateFine > 0 ? summary.lateFine : "—"}</span>
                        </div>
                      )}
                      {summary.forgotWrapup > 0 && (
                        <div className="flex items-center justify-between py-1 border-b border-border/50">
                          <span className="text-muted-foreground">Forgot to Wrap-up: <span className="font-medium text-foreground">{summary.forgotWrapup}</span></span>
                          <span className="text-destructive font-medium">penalty: {summary.wrapupFine}</span>
                        </div>
                      )}
                      {summary.halfDay > 0 && (
                        <div className="flex items-center justify-between py-1 border-b border-border/50">
                          <span className="text-muted-foreground">Half Days: <span className="font-medium text-foreground">{summary.halfDay}</span></span>
                          <span className="text-destructive font-medium">penalty: {halfDayLeaves} leave(s)</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-2 font-semibold">
                        <span>Grand Total Fines</span>
                        <span className="text-destructive">{grandTotalFine}</span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </CardContent>
      </Card>
    </div>
  );
}
