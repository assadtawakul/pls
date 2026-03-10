import { useState } from "react";
import { Users, UserCheck, UserX, Clock, Coffee, Search, Home, Calendar, AlertCircle, LogIn, LogOut, Zap, DoorOpen } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAttendance } from "@/hooks/useAttendance";
import { useEmployees } from "@/hooks/useEmployees";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchableEmployeeSelect } from "@/components/director/reports/SearchableEmployeeSelect";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type StatusFilter = "all" | "checked_in" | "on_break" | "checked_out" | "late" | "early" | "informed_leave" | "wfh" | "half_day" | "not_arrived" | "absent";

const statusConfig: { key: StatusFilter; label: string; icon: React.ComponentType<{ className?: string }>; color: string; badgeClass: string }[] = [
  { key: "all", label: "All Employees", icon: Users, color: "text-muted-foreground", badgeClass: "bg-muted text-foreground" },
  { key: "checked_in", label: "Checked In", icon: LogIn, color: "text-green-600", badgeClass: "bg-green-500/10 text-green-600 border-green-500/20" },
  { key: "on_break", label: "On Break", icon: Coffee, color: "text-orange-600", badgeClass: "bg-orange-500/10 text-orange-600 border-orange-500/20" },
  { key: "checked_out", label: "Checked Out", icon: LogOut, color: "text-slate-600", badgeClass: "bg-slate-500/10 text-slate-600 border-slate-500/20" },
  { key: "late", label: "Late", icon: Clock, color: "text-red-600", badgeClass: "bg-red-500/10 text-red-600 border-red-500/20" },
  { key: "early", label: "Early", icon: Zap, color: "text-blue-600", badgeClass: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  { key: "informed_leave", label: "Informed Leaves", icon: Calendar, color: "text-purple-600", badgeClass: "bg-purple-500/10 text-purple-600 border-purple-500/20" },
  { key: "wfh", label: "Working From Home", icon: Home, color: "text-cyan-600", badgeClass: "bg-cyan-500/10 text-cyan-600 border-cyan-500/20" },
  { key: "half_day", label: "On Half Days", icon: Clock, color: "text-yellow-600", badgeClass: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" },
  { key: "not_arrived", label: "Not Arrived", icon: AlertCircle, color: "text-rose-600", badgeClass: "bg-rose-500/10 text-rose-600 border-rose-500/20" },
  { key: "absent", label: "Absent", icon: UserX, color: "text-red-700", badgeClass: "bg-red-600/10 text-red-700 border-red-600/20" },
];

export default function FrontDeskEmployeeStatus() {
  const { employees, isLoading: employeesLoading } = useEmployees();
  const { attendance, stats, isLoading: attendanceLoading } = useAttendance();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState<string | undefined>();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const today = format(new Date(), "yyyy-MM-dd");
  const todayAttendance = attendance?.filter(a => a.date === today) || [];

  const isLoading = employeesLoading || attendanceLoading;

  const getStatusBadge = (status: string) => {
    const config = statusConfig.find(s => s.key === status);
    if (config) {
      return <Badge className={config.badgeClass}>{config.label}</Badge>;
    }
    return <Badge variant="outline">{status}</Badge>;
  };

  // Join attendance with employee data
  const attendanceWithEmployee = todayAttendance.map(att => {
    const emp = employees?.find(e => e.id === att.employee_id);
    return { ...att, employee: emp };
  });

  // Filter by search query, selected employee, and status
  const filteredAttendance = attendanceWithEmployee.filter(record => {
    const matchesSearch = searchQuery === "" || 
      `${record.employee?.first_name} ${record.employee?.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.employee?.employee_code.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesEmployee = !selectedEmployee || record.employee_id === selectedEmployee;
    const matchesStatus = statusFilter === "all" || record.status === statusFilter;
    
    return matchesSearch && matchesEmployee && matchesStatus;
  });

  // Employee options for dropdown
  const employeeOptions = employees?.map(emp => ({
    id: emp.id,
    name: `${emp.first_name} ${emp.last_name}`,
    department: emp.department,
  })) || [];

  // Compute status counts
  const statusCounts: Record<StatusFilter, number> = {
    all: todayAttendance.length,
    checked_in: stats.checkedIn,
    on_break: stats.onBreak,
    checked_out: stats.checkedOut,
    late: stats.late,
    early: stats.early,
    informed_leave: stats.informedLeave,
    wfh: stats.wfh,
    half_day: stats.halfDay,
    not_arrived: stats.notArrived,
    absent: stats.absent,
  };

  return (
    <DepartmentPage
      title="Employee Status"
      description="Real-time attendance and employee status overview"
      icon={DoorOpen}
      department="front_desk"
    >
      <div className="space-y-6">
        {/* Status Filter Tabs */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-2">
              {statusConfig.map((status) => {
                const Icon = status.icon;
                const isActive = statusFilter === status.key;
                const count = statusCounts[status.key];
                return (
                  <button
                    key={status.key}
                    onClick={() => setStatusFilter(status.key)}
                    className={cn(
                      "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all border",
                      isActive
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {status.label}
                    <span className={cn(
                      "px-1.5 py-0.5 rounded-full text-xs",
                      isActive ? "bg-primary-foreground/20 text-primary-foreground" : "bg-background"
                    )}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards - First Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {statusConfig.slice(1, 6).map((status) => {
            const Icon = status.icon;
            const count = statusCounts[status.key];
            return (
              <Card 
                key={status.key} 
                className={cn("cursor-pointer transition-all hover:shadow-md", statusFilter === status.key && "ring-2 ring-primary")}
                onClick={() => setStatusFilter(status.key)}
              >
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{status.label}</p>
                      <p className={cn("text-2xl font-bold", status.color)}>{count}</p>
                    </div>
                    <Icon className={cn("h-8 w-8", status.color)} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Stats Cards - Second Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {statusConfig.slice(6).map((status) => {
            const Icon = status.icon;
            const count = statusCounts[status.key];
            return (
              <Card 
                key={status.key} 
                className={cn("cursor-pointer transition-all hover:shadow-md", statusFilter === status.key && "ring-2 ring-primary")}
                onClick={() => setStatusFilter(status.key)}
              >
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">{status.label}</p>
                      <p className={cn("text-2xl font-bold", status.color)}>{count}</p>
                    </div>
                    <Icon className={cn("h-8 w-8", status.color)} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or code..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <SearchableEmployeeSelect
                employees={employeeOptions}
                value={selectedEmployee}
                onValueChange={setSelectedEmployee}
                placeholder="Filter by employee..."
              />
            </div>
          </CardContent>
        </Card>

        {/* Attendance Table */}
        <Card>
          <CardHeader>
            <CardTitle>Today's Attendance - {format(new Date(), "PPP")}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map(i => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Check In</TableHead>
                    <TableHead>Check Out</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAttendance.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        No attendance records for today
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAttendance.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium">
                          {record.employee?.first_name} {record.employee?.last_name}
                        </TableCell>
                        <TableCell className="capitalize">
                          {record.employee?.department || "-"}
                        </TableCell>
                        <TableCell>
                          {record.check_in ? format(new Date(record.check_in), "hh:mm a") : "-"}
                        </TableCell>
                        <TableCell>
                          {record.check_out ? format(new Date(record.check_out), "hh:mm a") : "-"}
                        </TableCell>
                        <TableCell>{getStatusBadge(record.status)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DepartmentPage>
  );
}
