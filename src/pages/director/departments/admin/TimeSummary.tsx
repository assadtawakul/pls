import { useState } from "react";
import { Clock, Timer, TrendingUp, Calendar } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTimeEntries } from "@/hooks/useTimeEntries";
import { useEmployees } from "@/hooks/useEmployees";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchableEmployeeSelect } from "@/components/director/reports/SearchableEmployeeSelect";
import { DateFilter } from "@/components/ui/date-filter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";

export default function AdminTimeSummary() {
  const { timeEntries, isLoading: entriesLoading } = useTimeEntries();
  const { employees, isLoading: employeesLoading } = useEmployees();
  const [selectedEmployee, setSelectedEmployee] = useState<string | undefined>();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const isLoading = entriesLoading || employeesLoading;

  // Calculate monthly summary based on selected date
  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);

  const monthlyEntries = timeEntries?.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= monthStart && entryDate <= monthEnd;
  }) || [];

  // Group by employee
  const employeeSummary = employees?.map(emp => {
    const empEntries = monthlyEntries.filter(e => e.employee_id === emp.id);
    const totalHours = empEntries.reduce((sum, e) => sum + (e.hours_logged || 0), 0);
    const workingDays = 22; // Standard working days per month
    const expectedHours = workingDays * 8;
    const productivity = Math.min((totalHours / expectedHours) * 100, 100);
    
    return {
      ...emp,
      totalHours,
      expectedHours,
      productivity,
      entries: empEntries.length,
    };
  }).sort((a, b) => b.totalHours - a.totalHours) || [];

  // Filter by selected employee
  const filteredSummary = selectedEmployee
    ? employeeSummary.filter(e => e.id === selectedEmployee)
    : employeeSummary;

  const totalHoursLogged = filteredSummary.reduce((sum, e) => sum + e.totalHours, 0);
  const avgHoursPerEmployee = filteredSummary.length ? totalHoursLogged / filteredSummary.length : 0;

  // Employee options for dropdown
  const employeeOptions = employees?.map(emp => ({
    id: emp.id,
    name: `${emp.first_name} ${emp.last_name}`,
    department: emp.department,
  })) || [];

  return (
    <DepartmentPage
      title="Time Summary"
      description="Employee time tracking and productivity reports"
      icon={Clock}
      department="admin"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Hours Logged</p>
                  <p className="text-2xl font-bold">{totalHoursLogged.toFixed(1)}h</p>
                </div>
                <Timer className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Hours/Employee</p>
                  <p className="text-2xl font-bold">{avgHoursPerEmployee.toFixed(1)}h</p>
                </div>
                <TrendingUp className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Time Entries</p>
                  <p className="text-2xl font-bold">{monthlyEntries.length}</p>
                </div>
                <Clock className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Selected Month</p>
                  <p className="text-2xl font-bold">{format(selectedDate, "MMM yyyy")}</p>
                </div>
                <Calendar className="h-8 w-8 text-muted-foreground" />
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
            </div>
          </CardContent>
        </Card>

        {/* Employee Time Summary Table */}
        <Card>
          <CardHeader>
            <CardTitle>Employee Time Summary - {format(selectedDate, "MMMM yyyy")}</CardTitle>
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
                    <TableHead>Hours Logged</TableHead>
                    <TableHead>Expected</TableHead>
                    <TableHead>Productivity</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSummary.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        No time entries found for this month
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredSummary.slice(0, 20).map((employee) => (
                      <TableRow key={employee.id}>
                        <TableCell className="font-medium">
                          {employee.first_name} {employee.last_name}
                        </TableCell>
                        <TableCell className="capitalize">{employee.department}</TableCell>
                        <TableCell>{employee.totalHours.toFixed(1)}h</TableCell>
                        <TableCell>{employee.expectedHours}h</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={employee.productivity} className="w-20 h-2" />
                            <span className="text-sm text-muted-foreground">
                              {employee.productivity.toFixed(0)}%
                            </span>
                          </div>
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
