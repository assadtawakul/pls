import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { useEmployees } from "@/hooks/useEmployees";
import { useAttendance } from "@/hooks/useAttendance";
import { Loader2, RotateCcw, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DEPARTMENT_LABELS: Record<string, string> = {
  ops: "Operations",
  hr: "HR",
  accounts: "Accounts",
  finance: "Finance",
};

const STATUS_VARIANTS: Record<string, "success" | "warning" | "destructive" | "info" | "muted"> = {
  checked_in: "success",
  on_break: "warning",
  late: "destructive",
  idle: "info",
  checked_out: "muted",
  absent: "destructive",
  wfh: "info",
  half_day: "warning",
  informed_leave: "warning",
  early: "success",
  not_arrived: "destructive",
};

const STATUS_LABELS: Record<string, string> = {
  checked_in: "Checked In",
  on_break: "On Break",
  late: "Late",
  idle: "Idle",
  checked_out: "Checked Out",
  absent: "Absent",
  wfh: "WFH",
  half_day: "Half Day",
  informed_leave: "On Leave",
  early: "Early",
  not_arrived: "Not Arrived",
};

const DATE_RANGE_OPTIONS = [
  { value: "7", label: "Last 7 Days" },
  { value: "15", label: "Last 15 Days" },
  { value: "30", label: "Last 30 Days" },
];

const ROLE_OPTIONS = [
  { value: "all", label: "All Roles" },
  { value: "engagement_manager", label: "Engagement Manager" },
  { value: "project_manager", label: "Project Manager" },
  { value: "trainee_project_manager", label: "Trainee PM" },
  { value: "developer", label: "Developer" },
  { value: "hr", label: "HR" },
];

export function EngagementOverview() {
  const { employees, isLoading: employeesLoading } = useEmployees();
  const { attendance, isLoading: attendanceLoading } = useAttendance();

  // Filter states
  const [searchMember, setSearchMember] = useState("");
  const [selectedDesignation, setSelectedDesignation] = useState("all");
  const [selectedRole, setSelectedRole] = useState("all");
  const [selectedManager, setSelectedManager] = useState("all");
  const [selectedDateRange, setSelectedDateRange] = useState("7");

  const isLoading = employeesLoading || attendanceLoading;

  // Get unique designations and managers for filter dropdowns
  const designations = useMemo(() => {
    const unique = [...new Set(employees.filter(e => e.designation).map(e => e.designation!))];
    return unique.sort();
  }, [employees]);

  const managers = useMemo(() => {
    const managerIds = [...new Set(employees.filter(e => e.reports_to).map(e => e.reports_to!))];
    return employees.filter(e => managerIds.includes(e.id)).map(m => ({
      id: m.id,
      name: `${m.first_name} ${m.last_name}`,
    }));
  }, [employees]);

  // Filter active employees
  const filteredEmployees = useMemo(() => {
    return employees.filter((e) => {
      const isActive = e.status === "active";
      const matchesSearch = searchMember === "" || 
        `${e.first_name} ${e.last_name}`.toLowerCase().includes(searchMember.toLowerCase());
      const matchesDesignation = selectedDesignation === "all" || e.designation === selectedDesignation;
      const matchesRole = selectedRole === "all" || e.employee_role === selectedRole;
      const matchesManager = selectedManager === "all" || e.reports_to === selectedManager;
      
      return isActive && matchesSearch && matchesDesignation && matchesRole && matchesManager;
    });
  }, [employees, searchMember, selectedDesignation, selectedRole, selectedManager]);

  // Merge employee data with attendance
  const employeeData = filteredEmployees.map((employee) => {
    const attendanceRecord = attendance.find((a) => a.employee_id === employee.id);
    return {
      ...employee,
      fullName: `${employee.first_name} ${employee.last_name}`,
      attendanceStatus: attendanceRecord?.status || "absent",
      checkIn: attendanceRecord?.check_in
        ? new Date(attendanceRecord.check_in).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        : "-",
    };
  });

  const resetFilters = () => {
    setSearchMember("");
    setSelectedDesignation("all");
    setSelectedRole("all");
    setSelectedManager("all");
    setSelectedDateRange("7");
  };

  const hasActiveFilters = searchMember !== "" || 
    selectedDesignation !== "all" || 
    selectedRole !== "all" || 
    selectedManager !== "all";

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
      key: "checkIn",
      header: "Check In",
    },
    {
      key: "status",
      header: "Status",
      render: (item: typeof employeeData[0]) => (
        <StatusBadge
          status={STATUS_LABELS[item.attendanceStatus] || item.attendanceStatus}
          variant={STATUS_VARIANTS[item.attendanceStatus] || "muted"}
        />
      ),
    },
  ];

  if (isLoading) {
    return (
      <Card className="col-span-full">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">Employee Engagement</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-full">
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-semibold">Employee Engagement</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Active team members and their current status
              </p>
            </div>
            <Badge variant="secondary">{filteredEmployees.length} Active</Badge>
          </div>
          
          {/* Filter Controls */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* Search Member */}
            <div className="relative col-span-2 md:col-span-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search member..."
                value={searchMember}
                onChange={(e) => setSearchMember(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            {/* Select Designation */}
            <Select value={selectedDesignation} onValueChange={setSelectedDesignation}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Select Designation" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Designations</SelectItem>
                {designations.map((d) => (
                  <SelectItem key={d} value={d}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Select Role */}
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Select Role" />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Select Manager */}
            <Select value={selectedManager} onValueChange={setSelectedManager}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Select Manager" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Managers</SelectItem>
                {managers.map((m) => (
                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Select Date Range */}
            <Select value={selectedDateRange} onValueChange={setSelectedDateRange}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Select Date" />
              </SelectTrigger>
              <SelectContent>
                {DATE_RANGE_OPTIONS.map((d) => (
                  <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Reset Button */}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className="h-9"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <CleanTable
          data={employeeData.slice(0, 15)}
          columns={columns}
          emptyMessage="No employees match the selected filters"
        />
      </CardContent>
    </Card>
  );
}
