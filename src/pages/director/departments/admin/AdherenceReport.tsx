import { useState } from "react";
import { AlertTriangle, Clock, DollarSign, Users } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAttendance } from "@/hooks/useAttendance";
import { useEmployees } from "@/hooks/useEmployees";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchableEmployeeSelect } from "@/components/director/reports/SearchableEmployeeSelect";
import { DateFilter } from "@/components/ui/date-filter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function AdminAdherenceReport() {
  const { attendance, isLoading: attendanceLoading } = useAttendance();
  const { employees, isLoading: employeesLoading } = useEmployees();
  const [selectedEmployee, setSelectedEmployee] = useState<string | undefined>();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [adherenceType, setAdherenceType] = useState<string>("all");

  const isLoading = attendanceLoading || employeesLoading;

  // Calculate monthly stats based on selected date
  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);

  const monthlyAttendance = attendance?.filter(a => {
    const date = new Date(a.date);
    return date >= monthStart && date <= monthEnd;
  }) || [];

  const lateCount = monthlyAttendance.filter(a => a.status === "late").length;
  const absentCount = monthlyAttendance.filter(a => a.status === "absent").length;
  
  // Calculate total fines from penalties (using deduction_amount or percentage)
  const lateDeductionRate = 500; // Rs. per late
  const absentDeductionRate = 2000; // Rs. per absent

  // Group lates by employee
  const latesByEmployee = employees?.map(emp => {
    const empLates = monthlyAttendance.filter(
      a => a.employee_id === emp.id && a.status === "late"
    );
    const empAbsents = monthlyAttendance.filter(
      a => a.employee_id === emp.id && a.status === "absent"
    );
    const fineAmount = (empLates.length * lateDeductionRate) + (empAbsents.length * absentDeductionRate);

    return {
      ...emp,
      lateCount: empLates.length,
      absentCount: empAbsents.length,
      fineAmount,
    };
  }).filter(e => e.lateCount > 0 || e.absentCount > 0)
    .sort((a, b) => (b.lateCount + b.absentCount) - (a.lateCount + a.absentCount)) || [];

  // Apply filters
  let filteredEmployees = latesByEmployee;
  
  if (selectedEmployee) {
    filteredEmployees = filteredEmployees.filter(e => e.id === selectedEmployee);
  }
  
  if (adherenceType === "late") {
    filteredEmployees = filteredEmployees.filter(e => e.lateCount > 0);
  } else if (adherenceType === "absent") {
    filteredEmployees = filteredEmployees.filter(e => e.absentCount > 0);
  }

  const totalFines = filteredEmployees.reduce((sum, e) => sum + e.fineAmount, 0);

  // Employee options for dropdown
  const employeeOptions = employees?.map(emp => ({
    id: emp.id,
    name: `${emp.first_name} ${emp.last_name}`,
    department: emp.department,
  })) || [];

  return (
    <DepartmentPage
      title="Adherence Report"
      description="Track late arrivals, absences, and associated fines"
      icon={AlertTriangle}
      department="admin"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Lates</p>
                  <p className="text-2xl font-bold text-yellow-600">{lateCount}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Absences</p>
                  <p className="text-2xl font-bold text-red-600">{absentCount}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Fines</p>
                  <p className="text-2xl font-bold">Rs. {totalFines.toLocaleString()}</p>
                </div>
                <DollarSign className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Employees Affected</p>
                  <p className="text-2xl font-bold">{filteredEmployees.length}</p>
                </div>
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <SearchableEmployeeSelect
                employees={employeeOptions}
                value={selectedEmployee}
                onValueChange={setSelectedEmployee}
                placeholder="Filter by employee..."
              />
              <DateFilter
                date={selectedDate}
                onDateChange={setSelectedDate}
              />
              <Select value={adherenceType} onValueChange={setAdherenceType}>
                <SelectTrigger className="w-[180px] h-9 bg-background">
                  <SelectValue placeholder="Adherence Type" />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  <SelectItem value="all">All Issues</SelectItem>
                  <SelectItem value="late">Late Only</SelectItem>
                  <SelectItem value="absent">Absent Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Adherence Table */}
        <Card>
          <CardHeader>
            <CardTitle>Adherence Report - {format(selectedDate, "MMMM yyyy")}</CardTitle>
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
                    <TableHead>Late Count</TableHead>
                    <TableHead>Absent Count</TableHead>
                    <TableHead>Fine Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No adherence issues found for this month
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredEmployees.map((employee) => (
                      <TableRow key={employee.id}>
                        <TableCell className="font-medium">
                          {employee.first_name} {employee.last_name}
                        </TableCell>
                        <TableCell className="capitalize">{employee.department}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-yellow-50 text-yellow-700">
                            {employee.lateCount} lates
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-red-50 text-red-700">
                            {employee.absentCount} absences
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {employee.fineAmount > 0 ? (
                            <span className="text-red-600 font-medium">
                              Rs. {employee.fineAmount.toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {employee.lateCount > 5 || employee.absentCount > 3 ? (
                            <Badge className="bg-red-500/10 text-red-600 border-red-500/20">
                              Critical
                            </Badge>
                          ) : employee.lateCount > 2 || employee.absentCount > 1 ? (
                            <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                              Warning
                            </Badge>
                          ) : (
                            <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                              Normal
                            </Badge>
                          )}
                        </TableCell>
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
