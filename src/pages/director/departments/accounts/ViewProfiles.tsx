import { useState } from "react";
import { Users, Search, Filter, Mail, Phone, Building2, Shield, BadgeCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useEmployees } from "@/hooks/useEmployees";
import { useEmployeePerks } from "@/hooks/useEmployeePerks";
import { useLeaveQuota } from "@/hooks/useLeaveQuota";
import { Skeleton } from "@/components/ui/skeleton";

export default function AccountsViewProfiles() {
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  
  const { employees, isLoading: empLoading } = useEmployees();
  const { employeePerks, isLoading: perksLoading } = useEmployeePerks();
  const { leaveQuotas, isLoading: leaveLoading } = useLeaveQuota();

  const isLoading = empLoading || perksLoading || leaveLoading;

  const filteredEmployees = employees?.filter((emp) => {
    const matchesSearch =
      emp.first_name.toLowerCase().includes(search.toLowerCase()) ||
      emp.last_name.toLowerCase().includes(search.toLowerCase()) ||
      emp.email.toLowerCase().includes(search.toLowerCase());
    const matchesDept = departmentFilter === "all" || emp.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const getEmployeePerk = (empId: string) => {
    return employeePerks?.find((p) => p.employee_id === empId);
  };

  const getEmployeeLeave = (empId: string) => {
    return leaveQuotas?.find((l) => l.employee_id === empId);
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Employee Financial Profiles</h1>
            <p className="text-sm text-muted-foreground">View employee perks, leaves, and eligibility</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap gap-4 pt-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              <SelectItem value="ops">Operations</SelectItem>
              <SelectItem value="hr">Human Resources</SelectItem>
              <SelectItem value="accounts">Accounts</SelectItem>
              <SelectItem value="finance">Finance</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Employee Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredEmployees?.map((emp) => {
          const perk = getEmployeePerk(emp.id);
          const leave = getEmployeeLeave(emp.id);
          
          return (
            <Dialog key={emp.id}>
              <DialogTrigger asChild>
                <Card className="cursor-pointer hover:border-primary/50 transition-colors">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {getInitials(emp.first_name, emp.last_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">
                          {emp.first_name} {emp.last_name}
                        </h3>
                        <p className="text-sm text-muted-foreground truncate">{emp.designation || "Employee"}</p>
                        <Badge variant="outline" className="mt-1 capitalize">
                          {emp.department}
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Shield className={`h-4 w-4 ${perk?.insurance_eligible ? "text-green-500" : "text-muted-foreground"}`} />
                        <span className={perk?.insurance_eligible ? "" : "text-muted-foreground"}>Insurance</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <BadgeCheck className={`h-4 w-4 ${perk?.provident_fund_eligible ? "text-green-500" : "text-muted-foreground"}`} />
                        <span className={perk?.provident_fund_eligible ? "" : "text-muted-foreground"}>PF</span>
                      </div>
                    </div>

                    {leave && (
                      <div className="mt-4 flex gap-2">
                        <Badge variant="secondary" className="text-xs">
                          Annual: {leave.annual_leaves - leave.used_annual}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          Sick: {leave.sick_leaves - leave.used_sick}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          Casual: {leave.casual_leaves - leave.used_casual}
                        </Badge>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {getInitials(emp.first_name, emp.last_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <span>{emp.first_name} {emp.last_name}</span>
                      <p className="text-sm font-normal text-muted-foreground">{emp.designation || "Employee"}</p>
                    </div>
                  </DialogTitle>
                </DialogHeader>
                
                <div className="space-y-6">
                  {/* Contact Info */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Contact</h4>
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{emp.email}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      <span className="capitalize">{emp.department} Department</span>
                    </div>
                  </div>

                  {/* Perks */}
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-muted-foreground">Perks & Eligibility</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {[
                        { label: "Insurance", value: perk?.insurance_eligible },
                        { label: "Provident Fund", value: perk?.provident_fund_eligible },
                        { label: "Marriage Bonus", value: perk?.marriage_bonus_eligible },
                        { label: "Leave Encashment", value: perk?.leave_encashment_eligible },
                        { label: "Star of Month", value: perk?.star_of_month_eligible },
                        { label: "Weekend Comp.", value: perk?.weekend_compensation_eligible },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center gap-2">
                          <div className={`h-2 w-2 rounded-full ${item.value ? "bg-green-500" : "bg-muted"}`} />
                          <span className={item.value ? "" : "text-muted-foreground"}>{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Leave Balance */}
                  {leave && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-muted-foreground">Leave Balance ({leave.year})</h4>
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="rounded-lg border p-3">
                          <div className="text-2xl font-bold text-primary">
                            {leave.annual_leaves - leave.used_annual}
                          </div>
                          <div className="text-xs text-muted-foreground">Annual</div>
                        </div>
                        <div className="rounded-lg border p-3">
                          <div className="text-2xl font-bold text-primary">
                            {leave.sick_leaves - leave.used_sick}
                          </div>
                          <div className="text-xs text-muted-foreground">Sick</div>
                        </div>
                        <div className="rounded-lg border p-3">
                          <div className="text-2xl font-bold text-primary">
                            {leave.casual_leaves - leave.used_casual}
                          </div>
                          <div className="text-xs text-muted-foreground">Casual</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          );
        })}
      </div>

      {filteredEmployees?.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-medium">No employees found</h3>
            <p className="text-sm text-muted-foreground">Try adjusting your search or filters</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
