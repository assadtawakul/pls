import { UserCog, Search, Eye } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEmployees } from "@/hooks/useEmployees";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchableEmployeeSelect } from "@/components/director/reports/SearchableEmployeeSelect";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmployeeProfileViewModal } from "@/components/hr/EmployeeProfileViewModal";
import { UniversalEmployeeDetailModal } from "@/components/shared/UniversalEmployeeDetailModal";
import type { Database } from "@/integrations/supabase/types";

type Employee = Database["public"]["Tables"]["employees"]["Row"];

export default function AdminManageProfile() {
  const { employees, isLoading } = useEmployees();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | undefined>();
  const [viewingEmployee, setViewingEmployee] = useState<Employee | null>(null);

  // Employee options for dropdown
  const employeeOptions = employees?.map(emp => ({
    id: emp.id,
    name: `${emp.first_name} ${emp.last_name}`,
    department: emp.department,
  })) || [];

  const filteredEmployees = employees?.filter(emp => {
    const matchesSearch = searchQuery === "" ||
      `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employee_code.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesEmployee = !selectedEmployeeId || emp.id === selectedEmployeeId;
    
    return matchesSearch && matchesEmployee;
  }) || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-success/10 text-success border-success/20">Active</Badge>;
      case "inactive":
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20">Inactive</Badge>;
      case "on_leave":
        return <Badge className="bg-warning/10 text-warning border-warning/20">On Leave</Badge>;
      case "terminated":
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20">Terminated</Badge>;
      case "resigned":
        return <Badge className="bg-muted text-muted-foreground border-border">Resigned</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <DepartmentPage
      title="Manage Profile"
      description="View and manage employee profiles"
      icon={UserCog}
      department="admin"
    >
      <div className="space-y-6">
        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, or employee code..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <SearchableEmployeeSelect
                employees={employeeOptions}
                value={selectedEmployeeId}
                onValueChange={setSelectedEmployeeId}
                placeholder="Select employee..."
              />
            </div>
          </CardContent>
        </Card>

        {/* Employees Table */}
        <Card>
          <CardHeader>
            <CardTitle>Employee Profiles ({filteredEmployees.length})</CardTitle>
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
                    <TableHead>Code</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEmployees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No employees found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredEmployees.slice(0, 20).map((employee) => (
                      <TableRow key={employee.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={employee.avatar_url || ""} />
                              <AvatarFallback>
                                {employee.first_name[0]}{employee.last_name[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{employee.first_name} {employee.last_name}</p>
                              <p className="text-sm text-muted-foreground">{employee.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{employee.employee_code}</TableCell>
                        <TableCell className="capitalize">{employee.department}</TableCell>
                        <TableCell>{employee.designation || "-"}</TableCell>
                        <TableCell>{getStatusBadge(employee.status)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setViewingEmployee(employee)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Universal Employee Detail Modal (view-only for Admin) */}
        <UniversalEmployeeDetailModal
          open={!!viewingEmployee}
          onOpenChange={(open) => !open && setViewingEmployee(null)}
          employee={viewingEmployee}
          editable={false}
        />
      </div>
    </DepartmentPage>
  );
}
