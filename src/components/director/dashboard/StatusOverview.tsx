import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useAttendance } from "@/hooks/useAttendance";
import { useEmployees } from "@/hooks/useEmployees";
import { 
  Users, 
  UserCheck, 
  Coffee, 
  Clock, 
  UserX, 
  LogOut,
  Home,
  CalendarOff,
  AlertCircle,
  Zap,
  FlaskConical,
  UserMinus
} from "lucide-react";
import { Loader2 } from "lucide-react";
import { DateFilter, DepartmentFilter } from "@/components/ui/date-filter";

export function StatusOverview() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [department, setDepartment] = useState("all");
  
  const dateStr = selectedDate.toISOString().split("T")[0];
  const { attendance, isLoading: attendanceLoading } = useAttendance(dateStr);
  const { employees, isLoading: employeesLoading } = useEmployees();

  const isLoading = attendanceLoading || employeesLoading;
  
  // Filter employees by department and active status
  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      const isActive = e.status === "active";
      const matchesDept = department === "all" || e.department === department;
      return isActive && matchesDept;
    });
  }, [employees, department]);
  
  // Get filtered employee IDs for attendance filtering
  const filteredEmployeeIds = useMemo(() => {
    return new Set(filteredEmployees.map(e => e.id));
  }, [filteredEmployees]);
  
  // Filter attendance data by department
  const filteredAttendance = useMemo(() => {
    if (department === "all") return attendance;
    return attendance.filter(a => filteredEmployeeIds.has(a.employee_id));
  }, [attendance, department, filteredEmployeeIds]);
  
  const activeEmployeeCount = filteredEmployees.length;
  
  // Calculate stats from filtered attendance
  const stats = useMemo(() => {
    return {
      checkedIn: filteredAttendance.filter((a) => a.status === "checked_in").length,
      onBreak: filteredAttendance.filter((a) => a.status === "on_break").length,
      late: filteredAttendance.filter((a) => a.status === "late").length,
      early: filteredAttendance.filter((a) => a.status === "early").length,
      informedLeave: filteredAttendance.filter((a) => a.status === "informed_leave").length,
      wfh: filteredAttendance.filter((a) => a.status === "wfh").length,
      halfDay: filteredAttendance.filter((a) => a.status === "half_day").length,
      notArrived: filteredAttendance.filter((a) => a.status === "not_arrived").length,
      checkedOut: filteredAttendance.filter((a) => a.status === "checked_out").length,
      idle: filteredAttendance.filter((a) => a.status === "idle").length,
    };
  }, [filteredAttendance]);

  // Calculate R&D count - employees with no attendance record (not arrived)
  const employeesWithAttendance = useMemo(() => {
    return new Set(filteredAttendance.map(a => a.employee_id));
  }, [filteredAttendance]);
  
  const notArrivedCount = useMemo(() => {
    return filteredEmployees.filter(e => !employeesWithAttendance.has(e.id)).length;
  }, [filteredEmployees, employeesWithAttendance]);
  
  const getPercentage = (value: number) => {
    if (activeEmployeeCount === 0) return 0;
    return Math.round((value / activeEmployeeCount) * 100);
  };

  if (isLoading) {
    return (
      <Card className="col-span-full lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">PL Current Status</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  // All 12 PL Current Status categories with accurate filtered stats
  const statusItems = [
    { label: "Checked In", value: stats.checkedIn, color: "success" as const, icon: <UserCheck className="h-4 w-4" /> },
    { label: "On Break", value: stats.onBreak, color: "warning" as const, icon: <Coffee className="h-4 w-4" /> },
    { label: "Checked Out", value: stats.checkedOut, color: "muted" as const, icon: <LogOut className="h-4 w-4" /> },
    { label: "Late", value: stats.late, color: "destructive" as const, icon: <Clock className="h-4 w-4" /> },
    { label: "Idle", value: stats.idle, color: "info" as const, icon: <AlertCircle className="h-4 w-4" /> },
    { label: "Early", value: stats.early, color: "primary" as const, icon: <Zap className="h-4 w-4" /> },
    { label: "Informed Leaves", value: stats.informedLeave, color: "warning" as const, icon: <CalendarOff className="h-4 w-4" /> },
    { label: "Working From Home", value: stats.wfh, color: "info" as const, icon: <Home className="h-4 w-4" /> },
    { label: "On Half Days", value: stats.halfDay, color: "warning" as const, icon: <UserMinus className="h-4 w-4" /> },
    { label: "Hasn't Arrived", value: stats.notArrived + notArrivedCount, color: "destructive" as const, icon: <UserX className="h-4 w-4" /> },
    { label: "R&D", value: 0, color: "primary" as const, icon: <FlaskConical className="h-4 w-4" /> },
    { label: "My All Team", value: activeEmployeeCount, color: "primary" as const, icon: <Users className="h-4 w-4" /> },
  ];

  return (
    <Card className="col-span-full lg:col-span-2">
      <CardHeader className="pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg font-semibold">PL Current Status</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Real-time attendance overview
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DepartmentFilter value={department} onChange={setDepartment} />
            <DateFilter date={selectedDate} onDateChange={setSelectedDate} />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          <span>{activeEmployeeCount} employees</span>
          {department !== "all" && (
            <span className="text-primary">• {department.toUpperCase()}</span>
          )}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {statusItems.map((item) => (
            <CleanStatCard
              key={item.label}
              label={item.label}
              value={item.value}
              percentage={getPercentage(item.value)}
              color={item.color}
              icon={item.icon}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
