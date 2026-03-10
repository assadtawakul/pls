import { useState } from "react";
import { Database, Users, UserCog, Building, Search } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useEmployees } from "@/hooks/useEmployees";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

export default function AdminEmployeesData() {
  const { employees, isLoading } = useEmployees();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState<string | undefined>();

  const managers = employees?.filter(e => 
    e.employee_role === "project_manager" || 
    e.employee_role === "engagement_manager" ||
    e.employee_role === "team_lead" ||
    e.employee_role === "trainee_project_manager"
  ) || [];

  const professionals = employees?.filter(e => 
    e.employee_role === "professional" || !e.employee_role
  ) || [];

  const departmentCounts = employees?.reduce((acc, emp) => {
    acc[emp.department] = (acc[emp.department] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  const getRoleBadge = (role: string | null) => {
    switch (role) {
      case "project_manager":
        return <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20">Project Manager</Badge>;
      case "engagement_manager":
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Engagement Manager</Badge>;
      case "team_lead":
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Team Lead</Badge>;
      case "trainee_project_manager":
        return <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20">Trainee PM</Badge>;
      default:
        return <Badge variant="outline">Professional</Badge>;
    }
  };

  // Filter employees
  const filterData = (data: typeof employees) => {
    return data?.filter(emp => {
      const matchesSearch = searchQuery === "" ||
        `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.employee_code.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesEmployee = !selectedEmployee || emp.id === selectedEmployee;
      
      return matchesSearch && matchesEmployee;
    }) || [];
  };

  // Employee options for dropdown
  const employeeOptions = employees?.map(emp => ({
    id: emp.id,
    name: `${emp.first_name} ${emp.last_name}`,
    department: emp.department,
  })) || [];

  const EmployeeTable = ({ data }: { data: typeof employees }) => {
    const filteredData = filterData(data);
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Designation</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredData.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                No employees found
              </TableCell>
            </TableRow>
          ) : (
            filteredData.slice(0, 25).map((employee) => (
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
                <TableCell>{getRoleBadge(employee.employee_role)}</TableCell>
                <TableCell>
                  <Badge className={employee.status === "active" 
                    ? "bg-green-500/10 text-green-600 border-green-500/20" 
                    : "bg-red-500/10 text-red-600 border-red-500/20"
                  }>
                    {employee.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    );
  };

  return (
    <DepartmentPage
      title="Employees' Data"
      description="View all employee and manager profiles"
      icon={Database}
      department="admin"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Employees</p>
                  <p className="text-2xl font-bold">{employees?.length || 0}</p>
                </div>
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Managers</p>
                  <p className="text-2xl font-bold text-purple-600">{managers.length}</p>
                </div>
                <UserCog className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Professionals</p>
                  <p className="text-2xl font-bold text-blue-600">{professionals.length}</p>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Departments</p>
                  <p className="text-2xl font-bold">{Object.keys(departmentCounts).length}</p>
                </div>
                <Building className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, or code..."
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

        {/* Tabbed View */}
        <Card>
          <CardHeader>
            <CardTitle>Employee Directory</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map(i => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <Tabs defaultValue="all">
                <TabsList className="mb-4">
                  <TabsTrigger value="all">All Employees ({employees?.length || 0})</TabsTrigger>
                  <TabsTrigger value="managers">Managers ({managers.length})</TabsTrigger>
                  <TabsTrigger value="professionals">Professionals ({professionals.length})</TabsTrigger>
                </TabsList>
                <TabsContent value="all">
                  <EmployeeTable data={employees} />
                </TabsContent>
                <TabsContent value="managers">
                  <EmployeeTable data={managers} />
                </TabsContent>
                <TabsContent value="professionals">
                  <EmployeeTable data={professionals} />
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>
      </div>
    </DepartmentPage>
  );
}
