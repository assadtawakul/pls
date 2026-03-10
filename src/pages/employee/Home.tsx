import { useState, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { Clock, Coffee, CheckCircle2, Building2, TreePalm, Stethoscope, Umbrella, Edit3 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useEmployeeAttendance } from "@/hooks/useEmployeeAttendance";
import { useEmployeeLeaveQuota } from "@/hooks/useEmployeeLeaveQuota";
import { DAILY_TAG_TYPES } from "@/hooks/useEmployeeDailyTags";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfMonth, subMonths, endOfMonth } from "date-fns";
import { cn, getPanelLabel, isEarlyDay, isLateCheckIn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getEmployeeRoleLabel } from "@/lib/employee-role-labels";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  checked_in: { label: "Checked In", color: "text-emerald-600" },
  checked_out: { label: "Checked Out", color: "text-muted-foreground" },
  on_break: { label: "On Break", color: "text-amber-600" },
  late: { label: "Late", color: "text-destructive" },
  absent: { label: "Not Checked In", color: "text-muted-foreground" },
};

const getRemoteStatusLabel = (status: string, source: string) => {
  if ((status === "checked_in" || status === "on_break") && source === "remote_office") return "Checked in Remotely (Office)";
  if ((status === "checked_in" || status === "on_break") && source === "remote_home") return "Checked in Remotely (Home)";
  return null;
};

export default function EmployeeHome() {
  const location = useLocation();
  const { user } = useAuth();
  const { employee } = useCurrentEmployee();
  const { toast } = useToast();
  const {
    attendance,
    status,
    totalHours,
    netHours,
    breakTime,
    breakMinutes,
    checkInTime,
    isLoading,
    updateBreakDuration,
    attendanceSource,
  } = useEmployeeAttendance();
  const { remaining, total, used, isLoading: leaveLoading } = useEmployeeLeaveQuota();

  const [breakEditOpen, setBreakEditOpen] = useState(false);
  const [editBreakValue, setEditBreakValue] = useState("");

  // Fetch office start time
  const { data: profInfo } = useQuery({
    queryKey: ["employee-prof-info", employee?.id],
    queryFn: async () => {
      if (!employee?.id) return null;
      const { data } = await supabase
        .from("employee_professional_info")
        .select("office_start_time")
        .eq("employee_id", employee.id)
        .maybeSingle();
      return data;
    },
    enabled: !!employee?.id,
  });

  // Default to previous month
  const lastMonth = subMonths(new Date(), 1);
  const [tagFrom, setTagFrom] = useState<Date>(startOfMonth(lastMonth));
  const [tagTo, setTagTo] = useState<Date>(endOfMonth(lastMonth));

  // Fetch attendance records for tag date range
  const { data: tagAttendance, isLoading: tagsLoading } = useQuery({
    queryKey: ["home-tag-attendance", employee?.id, format(tagFrom, "yyyy-MM-dd"), format(tagTo, "yyyy-MM-dd")],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data, error } = await supabase
        .from("attendance")
        .select("*")
        .eq("employee_id", employee.id)
        .gte("date", format(tagFrom, "yyyy-MM-dd"))
        .lte("date", format(tagTo, "yyyy-MM-dd"));
      if (error) throw error;
      return data || [];
    },
    enabled: !!employee?.id,
  });

  // Fetch daily reports with items for tag date range
  const { data: tagReports } = useQuery({
    queryKey: ["home-tag-reports", employee?.id, format(tagFrom, "yyyy-MM-dd"), format(tagTo, "yyyy-MM-dd")],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data } = await supabase
        .from("daily_reports")
        .select("report_date, id, daily_report_items(hours)")
        .eq("employee_id", employee.id)
        .gte("report_date", format(tagFrom, "yyyy-MM-dd"))
        .lte("report_date", format(tagTo, "yyyy-MM-dd"));
      return data || [];
    },
    enabled: !!employee?.id,
  });

  // Fetch stored tags
  const { data: storedTags } = useQuery({
    queryKey: ["home-tag-stored", employee?.id, format(tagFrom, "yyyy-MM-dd"), format(tagTo, "yyyy-MM-dd")],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data } = await supabase
        .from("employee_daily_tags")
        .select("tag_date, tag_type")
        .eq("employee_id", employee.id)
        .gte("tag_date", format(tagFrom, "yyyy-MM-dd"))
        .lte("tag_date", format(tagTo, "yyyy-MM-dd"));
      return data || [];
    },
    enabled: !!employee?.id,
  });

  // Compute tag counts
  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const seen = new Set<string>();

    // 1. Count stored (persisted) tags first
    if (storedTags) {
      for (const tag of storedTags) {
        const key = `${tag.tag_date}:${tag.tag_type}`;
        if (!seen.has(key)) {
          seen.add(key);
          counts[tag.tag_type] = (counts[tag.tag_type] || 0) + 1;
        }
      }
    }

    if (!tagAttendance) return counts;

    // Group attendance records by date
    const dateMap = new Map<string, any[]>();
    for (const record of tagAttendance) {
      if (!dateMap.has(record.date)) dateMap.set(record.date, []);
      dateMap.get(record.date)!.push(record);
    }

    const reportDates = new Set(tagReports?.map(r => r.report_date) || []);
    
    // Build report hours map
    const reportHoursMap = new Map<string, number>();
    if (tagReports) {
      for (const report of tagReports) {
        const items = (report as any).daily_report_items || [];
        const totalH = items.reduce((sum: number, item: any) => sum + (item.hours || 0), 0);
        reportHoursMap.set(report.report_date, (reportHoursMap.get(report.report_date) || 0) + totalH);
      }
    }

    const today = new Date(new Date().toDateString());
    const startTime = profInfo?.office_start_time || "09:00";

    for (const [date, rounds] of dateMap) {
      const recordDate = new Date(date);
      const isPastDay = recordDate < today;
      const checkIns = rounds.filter(r => r.check_in).map(r => new Date(r.check_in));
      const earliestCheckIn = checkIns.length > 0 ? new Date(Math.min(...checkIns.map(d => d.getTime()))) : null;
      const allClosed = rounds.every(r => r.status === "checked_out" || !r.check_in);
      const hasReport = reportDates.has(date);
      const loggedHours = reportHoursMap.get(date) || 0;

      // Early Day
      if (earliestCheckIn && isEarlyDay(earliestCheckIn, startTime)) {
        const key = `${date}:early_day`;
        if (!seen.has(key)) { seen.add(key); counts["early_day"] = (counts["early_day"] || 0) + 1; }
      }

      // Late
      if (earliestCheckIn && isLateCheckIn(earliestCheckIn, startTime)) {
        const key = `${date}:late`;
        if (!seen.has(key)) { seen.add(key); counts["late"] = (counts["late"] || 0) + 1; }
      }

      const missedCheckout = earliestCheckIn && !allClosed && isPastDay;
      const missedReport = earliestCheckIn && !hasReport && isPastDay;

      // Forgot to Wrap-up (both missed)
      if (missedCheckout && missedReport) {
        const key = `${date}:forgot_wrapup`;
        if (!seen.has(key)) { seen.add(key); counts["forgot_wrapup"] = (counts["forgot_wrapup"] || 0) + 1; }
      } else {
        // Forgot Checkout only
        if (missedCheckout) {
          const key = `${date}:forgot_checkout`;
          if (!seen.has(key)) { seen.add(key); counts["forgot_checkout"] = (counts["forgot_checkout"] || 0) + 1; }
        }
        // No Report only
        if (missedReport && !missedCheckout) {
          const key = `${date}:no_report`;
          if (!seen.has(key)) { seen.add(key); counts["no_report"] = (counts["no_report"] || 0) + 1; }
        }
      }

      // Half Day
      if (rounds.some(r => r.status === "half_day")) {
        const key = `${date}:half_day`;
        if (!seen.has(key)) { seen.add(key); counts["half_day"] = (counts["half_day"] || 0) + 1; }
      }

      // Hours-based tags (from logged project hours)
      if (hasReport && isPastDay) {
        if (loggedHours < 4) {
          const key = `${date}:non_working_day`;
          if (!seen.has(key)) { seen.add(key); counts["non_working_day"] = (counts["non_working_day"] || 0) + 1; }
        } else if (loggedHours < 8) {
          const key = `${date}:incomplete_hours`;
          if (!seen.has(key)) { seen.add(key); counts["incomplete_hours"] = (counts["incomplete_hours"] || 0) + 1; }
        }
      }

      // Forgot to Check-in (source is remote_office)
      if (rounds.some((r: any) => r.source === "remote_office")) {
        const key = `${date}:forgot_checkin`;
        if (!seen.has(key)) { seen.add(key); counts["forgot_checkin"] = (counts["forgot_checkin"] || 0) + 1; }
      }
    }

    return counts;
  }, [tagAttendance, tagReports, storedTags, profInfo?.office_start_time]);

  const officeStartTime = profInfo?.office_start_time
    ? format(new Date(`2000-01-01T${profInfo.office_start_time}`), "h:mm a")
    : "9:00 AM";

  const roleLabel = getEmployeeRoleLabel(employee?.employee_role);
  const panelLabel = getPanelLabel(location.pathname);

  const remoteLabel = getRemoteStatusLabel(status, attendanceSource);
  const statusInfo = STATUS_LABELS[status] || STATUS_LABELS.absent;

  const getTagStyle = (tagType: string) => {
    const found = DAILY_TAG_TYPES.find((t) => t.value === tagType);
    return found?.color || "bg-muted text-muted-foreground";
  };

  const getTagLabel = (tagType: string) => {
    const found = DAILY_TAG_TYPES.find((t) => t.value === tagType);
    return found?.label || tagType;
  };

  const handleBreakEdit = async () => {
    const mins = parseInt(editBreakValue, 10);
    if (isNaN(mins) || mins < 0) {
      toast({ title: "Invalid value", description: "Please enter a valid number of minutes", variant: "destructive" });
      return;
    }
    try {
      await updateBreakDuration.mutateAsync(mins);
      toast({ title: "Break time updated", description: `Break duration set to ${mins} minutes` });
      setBreakEditOpen(false);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">Welcome back!</h1>
          <Badge variant="secondary" className="text-sm">
            {panelLabel}
          </Badge>
        </div>
        <p className="text-muted-foreground">
          {employee?.designation || roleLabel || user?.email} - Here's your dashboard overview
        </p>
      </div>

      {/* Top Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Office Start Time */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Office Start Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{officeStartTime}</span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">Mon - Fri</p>
          </CardContent>
        </Card>

        {/* Today's Status */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today's Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {status === "on_break" ? (
                <Coffee className={`h-5 w-5 ${statusInfo.color}`} />
              ) : status === "checked_in" ? (
                <CheckCircle2 className={`h-5 w-5 ${statusInfo.color}`} />
              ) : (
                <Clock className={`h-5 w-5 ${statusInfo.color}`} />
              )}
              <span className={`text-xl font-bold ${statusInfo.color}`}>
                {isLoading ? "Loading..." : (remoteLabel || statusInfo.label)}
              </span>
            </div>
            {checkInTime && (
              <p className="text-sm text-muted-foreground mt-1">
                Since {format(checkInTime, "h:mm a")}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Total Hours */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Hours Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{totalHours}</span>
            </div>
            {attendance?.check_in && (
              <p className="text-sm text-muted-foreground mt-1">Net: {netHours}</p>
            )}
          </CardContent>
        </Card>

        {/* Break Time with Edit */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              Break Time
              {(status === "checked_in" || status === "on_break") && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={() => {
                    setEditBreakValue(String(breakMinutes || 0));
                    setBreakEditOpen(true);
                  }}
                >
                  <Edit3 className="h-3 w-3 mr-1" />
                  Edit
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Coffee className="h-5 w-5 text-amber-500" />
              <span className="text-2xl font-bold">{breakTime}</span>
            </div>
            {status === "on_break" && (
              <p className="text-sm text-amber-600 mt-1">Currently on break</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Break Edit Dialog */}
      <Dialog open={breakEditOpen} onOpenChange={setBreakEditOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Edit Break Time</DialogTitle>
            <DialogDescription>Set your break duration in minutes. This will be tracked as a manual break edit.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-2">
              <Label>Break Duration (minutes)</Label>
              <Input
                type="number"
                min="0"
                value={editBreakValue}
                onChange={(e) => setEditBreakValue(e.target.value)}
                placeholder="e.g. 30"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBreakEditOpen(false)}>Cancel</Button>
            <Button onClick={handleBreakEdit} disabled={updateBreakDuration.isPending}>
              {updateBreakDuration.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Leave Quota - Single Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Leave Quota ({new Date().getFullYear()})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <TreePalm className="h-4 w-4" /> Annual Leave
              </div>
              <div className="text-2xl font-bold">{remaining.annual} <span className="text-sm font-normal text-muted-foreground">remaining</span></div>
              <div className="flex gap-4 text-sm text-muted-foreground">
                <span>Total: {total.annual}</span>
                <span>Used: {used.annual}</span>
              </div>
            </div>
            <div className="space-y-1 md:border-l md:pl-6 border-border">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Stethoscope className="h-4 w-4" /> Sick Leave
              </div>
              <div className="text-2xl font-bold">{remaining.sick} <span className="text-sm font-normal text-muted-foreground">remaining</span></div>
              <div className="flex gap-4 text-sm text-muted-foreground">
                <span>Total: {total.sick}</span>
                <span>Used: {used.sick}</span>
              </div>
            </div>
            <div className="space-y-1 md:border-l md:pl-6 border-border">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Umbrella className="h-4 w-4" /> Casual Leave
              </div>
              <div className="text-2xl font-bold">{remaining.casual} <span className="text-sm font-normal text-muted-foreground">remaining</span></div>
              <div className="flex gap-4 text-sm text-muted-foreground">
                <span>Total: {total.casual}</span>
                <span>Used: {used.casual}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Adherence Tags Section */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle>Adherence Tags</CardTitle>
              <CardDescription>Tag summary for the selected period</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-9 justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(tagFrom, "MMM d, yyyy")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={tagFrom}
                    onSelect={(d) => d && setTagFrom(d)}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
              <span className="text-muted-foreground text-sm">to</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-9 justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(tagTo, "MMM d, yyyy")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    selected={tagTo}
                    onSelect={(d) => d && setTagTo(d)}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {tagsLoading ? (
            <p className="text-sm text-muted-foreground">Loading tags...</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {DAILY_TAG_TYPES.map((tagDef) => {
                const count = tagCounts[tagDef.value] || 0;
                return (
                  <div
                    key={tagDef.value}
                    className={cn(
                      "flex items-center justify-between rounded-lg border px-4 py-3",
                      tagDef.color
                    )}
                  >
                    <span className="text-sm font-medium">{tagDef.label}</span>
                    <Badge variant="secondary" className="ml-2 text-sm font-bold min-w-[28px] justify-center">
                      {count}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
