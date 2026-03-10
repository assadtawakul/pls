import { useState, useMemo } from "react";
import { BadgeCheck, Loader2, Users, UserCheck, UserX, UserMinus, Clock, Coffee, MapPin, Laptop } from "lucide-react";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useEmployees } from "@/hooks/useEmployees";
import { useAttendance } from "@/hooks/useAttendance";
import { Badge } from "@/components/ui/badge";
import { format, parseISO, differenceInMinutes } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useUserOrganization } from "@/hooks/useUserOrganization";

export default function HREmployeeStatus() {
  const { employees, isLoading } = useEmployees();
  const { organization } = useUserOrganization();
  const today = format(new Date(), "yyyy-MM-dd");

  // Fetch today's attendance
  const { data: todayAttendance = [] } = useQuery({
    queryKey: ["today-attendance", organization?.id, today],
    queryFn: async () => {
      if (!organization?.id) return [];
      const { data } = await supabase
        .from("attendance")
        .select("*")
        .eq("organization_id", organization.id)
        .eq("date", today);
      return data || [];
    },
    enabled: !!organization?.id,
  });

  // Fetch today's leave requests
  const { data: todayLeaves = [] } = useQuery({
    queryKey: ["today-leaves", organization?.id, today],
    queryFn: async () => {
      if (!organization?.id) return [];
      const { data } = await supabase
        .from("requests")
        .select("requested_by, type")
        .eq("organization_id", organization.id)
        .eq("status", "approved")
        .in("type", ["leave", "wfh", "half_day"])
        .lte("start_date", today)
        .gte("end_date", today);
      return data || [];
    },
    enabled: !!organization?.id,
  });

  const attendanceMap = useMemo(() => {
    const map = new Map<string, any>();
    todayAttendance.forEach((a: any) => map.set(a.employee_id, a));
    return map;
  }, [todayAttendance]);

  const leaveMap = useMemo(() => {
    const map = new Map<string, string>();
    todayLeaves.forEach((l: any) => map.set(l.requested_by, l.type));
    return map;
  }, [todayLeaves]);

  // Compute real-time stats
  const activeEmployees = employees.filter(e => e.status === "active");
  const checkedInCount = todayAttendance.filter((a: any) => a.status === "checked_in").length;
  const onBreakCount = todayAttendance.filter((a: any) => a.status === "on_break").length;
  const checkedOutCount = todayAttendance.filter((a: any) => a.status === "checked_out").length;
  const lateCount = todayAttendance.filter((a: any) => a.status === "late").length;
  const wfhCount = todayLeaves.filter((l: any) => l.type === "wfh").length;
  const leaveCount = todayLeaves.filter((l: any) => l.type === "leave").length;
  const halfDayCount = todayLeaves.filter((l: any) => l.type === "half_day").length;
  const arrivedIds = new Set(todayAttendance.map((a: any) => a.employee_id));
  const leaveIds = new Set(todayLeaves.map((l: any) => l.requested_by));
  const notArrivedCount = activeEmployees.filter(e => !arrivedIds.has(e.id) && !leaveIds.has(e.id)).length;

  const getEmployeeStatus = (emp: any) => {
    const att = attendanceMap.get(emp.id);
    const leave = leaveMap.get(emp.id);
    if (leave === "wfh") return { label: "WFH", variant: "info" as const };
    if (leave === "leave") return { label: "ON LEAVE", variant: "warning" as const };
    if (leave === "half_day") return { label: "HALF DAY", variant: "warning" as const };
    if (att?.status === "checked_in") return { label: "CHECKED IN", variant: "success" as const };
    if (att?.status === "on_break") return { label: "ON BREAK", variant: "warning" as const };
    if (att?.status === "checked_out") return { label: "CHECKED OUT", variant: "muted" as const };
    if (att?.status === "late") return { label: "LATE", variant: "destructive" as const };
    return { label: "NOT ARRIVED", variant: "muted" as const };
  };

  const columns = [
    {
      key: "name",
      header: "Employee",
      render: (item: any) => (
        <AvatarCell 
          name={`${item.first_name} ${item.last_name}`} 
          subtitle={item.department?.toUpperCase()} 
        />
      ),
    },
    {
      key: "designation",
      header: "Designation",
      render: (item: any) => (
        <span className="text-sm">{item.designation || "-"}</span>
      ),
    },
    {
      key: "office_start",
      header: "Office Start",
      render: (item: any) => (
        <span className="text-sm text-muted-foreground">{item.office_start_time || "09:00"}</span>
      ),
    },
    {
      key: "check_in",
      header: "Checked In",
      render: (item: any) => {
        const att = attendanceMap.get(item.id);
        return (
          <span className="text-sm">
            {att?.check_in ? format(parseISO(att.check_in), "hh:mm a") : "-"}
          </span>
        );
      },
    },
    {
      key: "present_time",
      header: "Present Time",
      render: (item: any) => {
        const att = attendanceMap.get(item.id);
        if (!att?.check_in) return <span className="text-sm">-</span>;
        const end = att.check_out ? parseISO(att.check_out) : new Date();
        const mins = differenceInMinutes(end, parseISO(att.check_in)) - (att.break_duration || 0);
        const h = Math.floor(Math.max(0, mins) / 60);
        const m = Math.max(0, mins) % 60;
        return <span className="text-sm">{h}h {m}m</span>;
      },
    },
    {
      key: "today_status",
      header: "Today Status",
      render: (item: any) => {
        const s = getEmployeeStatus(item);
        return <StatusBadge status={s.label} variant={s.variant} />;
      },
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <BadgeCheck className="h-8 w-8 text-primary" />
          Employee Status
        </h1>
        <p className="text-muted-foreground">Real-time employee status for {format(new Date(), "MMMM d, yyyy")} (read-only)</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        <CleanStatCard label="Total Active" value={activeEmployees.length} icon={<Users className="h-5 w-5" />} />
        <CleanStatCard label="Checked In" value={checkedInCount} color="success" icon={<UserCheck className="h-5 w-5" />} />
        <CleanStatCard label="On Break" value={onBreakCount} color="warning" icon={<Coffee className="h-5 w-5" />} />
        <CleanStatCard label="Checked Out" value={checkedOutCount} color="muted" icon={<UserX className="h-5 w-5" />} />
        <CleanStatCard label="Late" value={lateCount} color="destructive" icon={<Clock className="h-5 w-5" />} />
        <CleanStatCard label="WFH" value={wfhCount} color="info" icon={<Laptop className="h-5 w-5" />} />
        <CleanStatCard label="On Leave" value={leaveCount} color="warning" icon={<UserMinus className="h-5 w-5" />} />
        <CleanStatCard label="Not Arrived" value={notArrivedCount} color="muted" icon={<UserX className="h-5 w-5" />} />
      </div>

      <CleanTable
        data={activeEmployees}
        columns={columns}
        searchable
        searchKey="first_name"
        searchPlaceholder="Search employees..."
        emptyMessage="No employees found"
      />
    </div>
  );
}
