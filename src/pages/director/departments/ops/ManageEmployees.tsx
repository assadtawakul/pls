import { useState, useMemo } from "react";
import { Users, Search, Eye, MoreHorizontal } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useEmployees, useEmployeesWithDetails } from "@/hooks/useEmployees";
import { toast } from "sonner";
import { format } from "date-fns";
import { EmployeeFullDetailModal } from "@/components/ops/EmployeeFullDetailModal";
import { UniversalEmployeeDetailModal } from "@/components/shared/UniversalEmployeeDetailModal";

const DEPARTMENTS = ["ops", "hr", "accounts", "finance"] as const;

export default function OpsManageEmployees() {
  const { employees, isLoading, toggleTDReport } = useEmployees();
  const { employees: employeesWithDetails } = useEmployeesWithDetails();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDepartment, setFilterDepartment] = useState<string>("all");
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);

  // Enhanced multi-field search
  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      // Multi-field keyword search
      const searchFields = [
        `${emp.first_name} ${emp.last_name}`,
        emp.designation,
        emp.department,
        emp.employee_role,
        emp.email,
        emp.employee_code,
      ].filter(Boolean).map(f => f?.toLowerCase() || "");

      const keywords = searchQuery.toLowerCase().split(" ").filter(k => k.length > 0);
      const matchesSearch = keywords.length === 0 || keywords.every(keyword =>
        searchFields.some(field => field.includes(keyword))
      );

      const matchesDept = filterDepartment === "all" || emp.department === filterDepartment;

      return matchesSearch && matchesDept;
    });
  }, [employees, searchQuery, filterDepartment]);

  // Get additional details for displayed employees
  const getEmployeeDetails = (empId: string) => {
    return employeesWithDetails.find(e => e.id === empId);
  };

  const handleToggleTDReport = async (employeeId: string, enabled: boolean) => {
    try {
      await toggleTDReport.mutateAsync({ id: employeeId, enabled });
      toast.success(`TD Report ${enabled ? "enabled" : "disabled"}`);
    } catch {
      toast.error("Failed to update TD Report setting");
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      active: "default",
      inactive: "secondary",
      on_leave: "outline",
      terminated: "destructive",
      resigned: "destructive",
    };
    return <Badge variant={variants[status] || "secondary"}>{status.replace("_", " ")}</Badge>;
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();
  };

  const calculateTotalExperience = (details: any) => {
    const atPL = details?.professional_info?.experience_at_pl || 0;
    const before = details?.professional_info?.experience_before_pl || 0;
    return atPL + before;
  };

  const formatExperience = (years: number) => {
    if (years === 0) return "-";
    if (years < 1) return `${Math.round(years * 12)} mo`;
    return `${years.toFixed(1)} yr`;
  };

  return (
    <DepartmentPage
      title="Manage Employees"
      description="View and manage all employees"
      icon={Users}
      department="ops"
    >
      <div className="space-y-4">
        {/* Filters */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, designation, department, role..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {DEPARTMENTS.map(dept => (
                    <SelectItem key={dept} value={dept}>
                      {dept.charAt(0).toUpperCase() + dept.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Employees Table */}
        <Card>
          <CardHeader>
            <CardTitle>Employees ({filteredEmployees.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading employees...</div>
            ) : filteredEmployees.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No employees found</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Emp. ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Check In</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Designation</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Exp at PL</TableHead>
                      <TableHead>Total Exp</TableHead>
                      <TableHead>TD Report</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEmployees.map((employee) => {
                      const details = getEmployeeDetails(employee.id);
                      const expAtPL = details?.professional_info?.experience_at_pl || 0;
                      const totalExp = calculateTotalExperience(details);

                      return (
                        <TableRow key={employee.id}>
                          <TableCell className="font-mono text-sm">{employee.employee_code}</TableCell>
                          <TableCell>
                            <button
                              onClick={() => setSelectedEmployee(employee)}
                              className="flex items-center gap-3 hover:opacity-80 transition-opacity"
                            >
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={employee.avatar_url || undefined} />
                                <AvatarFallback className="text-xs bg-primary/10 text-primary">
                                  {getInitials(employee.first_name, employee.last_name)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-medium text-primary hover:underline cursor-pointer">
                                {employee.first_name} {employee.last_name}
                              </span>
                            </button>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{employee.email}</TableCell>
                          <TableCell className="text-sm">
                            {details?.personal_info?.primary_mobile || "-"}
                          </TableCell>
                          <TableCell className="text-sm">
                            {details?.professional_info?.office_start_time || "-"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{employee.department}</Badge>
                          </TableCell>
                          <TableCell className="text-sm">{employee.designation || "-"}</TableCell>
                          <TableCell className="text-sm">
                            {employee.employee_role?.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") || "-"}
                          </TableCell>
                          <TableCell className="text-sm">{formatExperience(expAtPL)}</TableCell>
                          <TableCell className="text-sm">{formatExperience(totalExp)}</TableCell>
                          <TableCell>
                            <Switch
                              checked={employee.td_report_enabled ?? true}
                              onCheckedChange={(checked) => handleToggleTDReport(employee.id, checked)}
                            />
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setSelectedEmployee(employee)}>
                                  <Eye className="h-4 w-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Universal Employee Detail Modal (view-only for Ops) */}
      <UniversalEmployeeDetailModal
        employee={selectedEmployee}
        open={!!selectedEmployee}
        onOpenChange={(open) => !open && setSelectedEmployee(null)}
        editable={false}
      />
    </DepartmentPage>
  );
}
