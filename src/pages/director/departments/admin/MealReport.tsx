import { useState } from "react";
import { UtensilsCrossed, DollarSign, Users, Calendar, Download } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEmployees } from "@/hooks/useEmployees";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isWeekend } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { DateFilter } from "@/components/ui/date-filter";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

export default function AdminMealReport() {
  const { employees, isLoading } = useEmployees();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);
  
  // Calculate working days in month (excluding weekends) up to selected date or end of month
  const endDate = selectedDate > new Date() ? new Date() : monthEnd;
  const allDays = eachDayOfInterval({ start: monthStart, end: endDate });
  const workingDays = allDays.filter(day => !isWeekend(day)).length;

  // Mock meal compensation rate (PKR per day)
  const mealRate = 250;
  
  // Calculate meal allowance for each employee
  const mealReport = employees?.map(emp => {
    // Assume each active employee gets meal for working days
    const mealsProvided = workingDays;
    const totalAmount = mealsProvided * mealRate;
    
    return {
      ...emp,
      mealsProvided,
      mealRate,
      totalAmount,
    };
  }).sort((a, b) => b.totalAmount - a.totalAmount) || [];

  const totalMealsCost = mealReport.reduce((sum, e) => sum + e.totalAmount, 0);
  const activeEmployees = employees?.filter(e => e.status === "active").length || 0;

  const handleExportExcel = () => {
    // Create CSV content
    const headers = ["Employee Name", "Department", "Meals Provided", "Rate (Rs.)", "Total Amount", "Status"];
    const rows = mealReport.map(emp => [
      `${emp.first_name} ${emp.last_name}`,
      emp.department,
      emp.mealsProvided,
      emp.mealRate,
      emp.totalAmount,
      emp.status === "active" ? "Eligible" : "Ineligible"
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");
    
    // Download file
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `meal-report-${format(selectedDate, "yyyy-MM")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast.success("Meal report exported successfully!");
  };

  return (
    <DepartmentPage
      title="Meal Report"
      description="Track meal compensation and allowances"
      icon={UtensilsCrossed}
      department="admin"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Meal Cost</p>
                  <p className="text-2xl font-bold">Rs. {totalMealsCost.toLocaleString()}</p>
                </div>
                <DollarSign className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Eligible Employees</p>
                  <p className="text-2xl font-bold text-green-600">{activeEmployees}</p>
                </div>
                <Users className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Working Days</p>
                  <p className="text-2xl font-bold text-blue-600">{workingDays}</p>
                </div>
                <Calendar className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Rate Per Day</p>
                  <p className="text-2xl font-bold">Rs. {mealRate}</p>
                </div>
                <UtensilsCrossed className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <DateFilter
                date={selectedDate}
                onDateChange={setSelectedDate}
              />
              <Button onClick={handleExportExcel} variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export to Excel
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Meal Report Table */}
        <Card>
          <CardHeader>
            <CardTitle>Meal Compensation Report - {format(selectedDate, "MMMM yyyy")}</CardTitle>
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
                    <TableHead>Meals Provided</TableHead>
                    <TableHead>Rate (Rs.)</TableHead>
                    <TableHead>Total Amount</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mealReport.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No meal data available
                      </TableCell>
                    </TableRow>
                  ) : (
                    mealReport.slice(0, 25).map((employee) => (
                      <TableRow key={employee.id}>
                        <TableCell className="font-medium">
                          {employee.first_name} {employee.last_name}
                        </TableCell>
                        <TableCell className="capitalize">{employee.department}</TableCell>
                        <TableCell>{employee.mealsProvided} days</TableCell>
                        <TableCell>Rs. {employee.mealRate}</TableCell>
                        <TableCell className="font-medium">
                          Rs. {employee.totalAmount.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
                            Eligible
                          </Badge>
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
