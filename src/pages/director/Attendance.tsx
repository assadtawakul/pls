import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { DateFilter, DepartmentFilter } from "@/components/ui/date-filter";
import { useAttendance } from "@/hooks/useAttendance";
import { useEmployees } from "@/hooks/useEmployees";
import { Loader2, Users, UserCheck, Coffee, Clock, UserX, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import type { Database } from "@/integrations/supabase/types";

type AttendanceStatus = Database["public"]["Enums"]["attendance_status"];

const STATUS_VARIANTS: Record<string, "success" | "warning" | "destructive" | "info" | "muted"> = {
  checked_in: "success",
  on_break: "warning",
  late: "destructive",
  idle: "info",
  checked_out: "muted",
  absent: "destructive",
};

const STATUS_LABELS: Record<string, string> = {
  checked_in: "Checked In",
  on_break: "On Break",
  late: "Late",
  idle: "Idle",
  checked_out: "Checked Out",
  absent: "Absent",
};

const DEPARTMENT_LABELS: Record<string, string> = {
  ops: "Operations",
  hr: "HR",
  accounts: "Accounts",
  finance: "Finance",
};

export default function DirectorAttendance() {
  const { toast } = useToast();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [department, setDepartment] = useState("all");
  const [processingId, setProcessingId] = useState<string | null>(null);
  
  const dateStr = selectedDate.toISOString().split("T")[0];
  const { stats, attendance, isLoading: attendanceLoading, checkIn, checkOut, updateStatus } = useAttendance(dateStr);
  const { employees, isLoading: employeesLoading } = useEmployees();

  const isLoading = attendanceLoading || employeesLoading;
  
  const activeEmployees = employees.filter((e) => {
    const isActive = e.status === "active";
    const matchesDept = department === "all" || e.department === department;
    return isActive && matchesDept;
  });
  
  const getPercentage = (value: number) => {
    if (activeEmployees.length === 0) return 0;
    return Math.round((value / activeEmployees.length) * 100);
  };

  // Merge employee data with attendance
  const employeeData = activeEmployees.map((employee) => {
    const record = attendance.find((a) => a.employee_id === employee.id);
    return {
      ...employee,
      fullName: `${employee.first_name} ${employee.last_name}`,
      attendanceStatus: record?.status || "absent",
      checkInTime: record?.check_in
        ? new Date(record.check_in).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : "-",
      checkOutTime: record?.check_out
        ? new Date(record.check_out).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : "-",
      attendanceId: record?.id,
    };
  });

  const handleCheckIn = async (employeeId: string) => {
    setProcessingId(employeeId);
    try {
      await checkIn.mutateAsync(employeeId);
      toast({ title: "Checked In", description: "Employee has been checked in." });
    } catch {
      toast({ title: "Error", description: "Failed to check in.", variant: "destructive" });
    } finally {
      setProcessingId(null);
    }
  };

  const handleCheckOut = async (employeeId: string) => {
    setProcessingId(employeeId);
    try {
      await checkOut.mutateAsync(employeeId);
      toast({ title: "Checked Out", description: "Employee has been checked out." });
    } catch {
      toast({ title: "Error", description: "Failed to check out.", variant: "destructive" });
    } finally {
      setProcessingId(null);
    }
  };

  const handleStatusChange = async (employeeId: string, status: AttendanceStatus) => {
    setProcessingId(employeeId);
    try {
      await updateStatus.mutateAsync({ employeeId, status });
      toast({ title: "Status Updated", description: `Status changed to ${STATUS_LABELS[status]}` });
    } catch {
      toast({ title: "Error", description: "Failed to update status.", variant: "destructive" });
    } finally {
      setProcessingId(null);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Employee",
      render: (item: typeof employeeData[0]) => (
        <AvatarCell
          name={item.fullName}
          subtitle={item.designation || item.employee_code}
        />
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (item: typeof employeeData[0]) => (
        <Badge variant="outline" className="font-normal">
          {DEPARTMENT_LABELS[item.department] || item.department}
        </Badge>
      ),
    },
    {
      key: "checkInTime",
      header: "Check In",
    },
    {
      key: "checkOutTime",
      header: "Check Out",
    },
    {
      key: "status",
      header: "Status",
      render: (item: typeof employeeData[0]) => (
        <Select
          value={item.attendanceStatus}
          onValueChange={(value) => handleStatusChange(item.id, value as AttendanceStatus)}
          disabled={processingId === item.id}
        >
          <SelectTrigger className="w-[130px] h-8 bg-card">
            <SelectValue>
              <StatusBadge
                status={STATUS_LABELS[item.attendanceStatus] || item.attendanceStatus}
                variant={STATUS_VARIANTS[item.attendanceStatus] || "muted"}
              />
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="bg-popover">
            <SelectItem value="checked_in">Checked In</SelectItem>
            <SelectItem value="on_break">On Break</SelectItem>
            <SelectItem value="late">Late</SelectItem>
            <SelectItem value="idle">Idle</SelectItem>
            <SelectItem value="checked_out">Checked Out</SelectItem>
            <SelectItem value="absent">Absent</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item: typeof employeeData[0]) => (
        <div className="flex gap-2">
          {item.attendanceStatus === "absent" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleCheckIn(item.id)}
              disabled={processingId === item.id}
            >
              {processingId === item.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Check In"
              )}
            </Button>
          ) : item.attendanceStatus !== "checked_out" ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleCheckOut(item.id)}
              disabled={processingId === item.id}
            >
              {processingId === item.id ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Check Out"
              )}
            </Button>
          ) : (
            <span className="text-sm text-muted-foreground">Completed</span>
          )}
        </div>
      ),
    },
  ];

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
          <h1 className="text-2xl font-bold text-foreground">Attendance Management</h1>
          <p className="text-muted-foreground">Monitor and manage employee attendance</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DepartmentFilter value={department} onChange={setDepartment} />
          <DateFilter date={selectedDate} onDateChange={setSelectedDate} />
        </div>
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <CleanStatCard
          label="Checked In"
          value={stats.checkedIn}
          percentage={getPercentage(stats.checkedIn)}
          color="success"
          icon={<UserCheck className="h-4 w-4" />}
        />
        <CleanStatCard
          label="On Break"
          value={stats.onBreak}
          percentage={getPercentage(stats.onBreak)}
          color="warning"
          icon={<Coffee className="h-4 w-4" />}
        />
        <CleanStatCard
          label="Late"
          value={stats.late}
          percentage={getPercentage(stats.late)}
          color="destructive"
          icon={<Clock className="h-4 w-4" />}
        />
        <CleanStatCard
          label="Idle"
          value={stats.idle}
          percentage={getPercentage(stats.idle)}
          color="info"
          icon={<Clock className="h-4 w-4" />}
        />
        <CleanStatCard
          label="Checked Out"
          value={stats.checkedOut}
          percentage={getPercentage(stats.checkedOut)}
          color="muted"
          icon={<LogOut className="h-4 w-4" />}
        />
        <CleanStatCard
          label="Absent"
          value={stats.absent}
          percentage={getPercentage(stats.absent)}
          color="destructive"
          icon={<UserX className="h-4 w-4" />}
        />
      </div>

      {/* Employee Table */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-semibold">Employee Attendance</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {selectedDate.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span>{activeEmployees.length} employees</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <CleanTable
            data={employeeData}
            columns={columns}
            searchable
            searchPlaceholder="Search employees..."
            searchKey="fullName"
            emptyMessage="No employees found"
          />
        </CardContent>
      </Card>
    </div>
  );
}
