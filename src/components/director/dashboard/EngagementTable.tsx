import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Loader2 } from "lucide-react";
import { useEmployees } from "@/hooks/useEmployees";

function getUtilizationColor(utilization: number) {
  if (utilization >= 90) return "text-primary";
  if (utilization >= 70) return "text-chart-5";
  return "text-destructive";
}

function getDepartmentVariant(department: string): "default" | "secondary" | "outline" {
  switch (department) {
    case "ops":
      return "default";
    case "hr":
      return "secondary";
    default:
      return "outline";
  }
}

function getDepartmentLabel(department: string): string {
  switch (department) {
    case "ops":
      return "Ops";
    case "hr":
      return "HR";
    case "accounts":
      return "Accounts";
    case "finance":
      return "Finance";
    default:
      return department;
  }
}

export function EngagementTable() {
  const { employees, isLoading } = useEmployees();

  // Show only active employees with mock utilization data
  const activeEmployees = employees
    .filter((e) => e.status === "active")
    .slice(0, 5)
    .map((e) => ({
      ...e,
      capacity: 40,
      allocated: Math.floor(Math.random() * 12) + 28, // Mock: 28-40 hours
      utilization: Math.floor(Math.random() * 30) + 70, // Mock: 70-100%
    }));

  if (isLoading) {
    return (
      <Card className="col-span-full lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">PL Engagement Table</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-48">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-full lg:col-span-2">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold">
          PL Engagement Table
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Capacity & allocation analysis
        </p>
      </CardHeader>
      <CardContent>
        {activeEmployees.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No employee data available
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="text-right">Capacity</TableHead>
                <TableHead className="text-right">Allocated</TableHead>
                <TableHead>Utilization</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeEmployees.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell className="font-medium">
                    {employee.first_name} {employee.last_name}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getDepartmentVariant(employee.department)}>
                      {getDepartmentLabel(employee.department)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {employee.capacity}h/week
                  </TableCell>
                  <TableCell className="text-right">
                    {employee.allocated}h/week
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress
                        value={employee.utilization}
                        className="h-2 w-16"
                      />
                      <span
                        className={`text-sm font-medium ${getUtilizationColor(
                          employee.utilization
                        )}`}
                      >
                        {employee.utilization}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
