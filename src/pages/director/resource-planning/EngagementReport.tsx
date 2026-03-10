import { useState } from "react";
import {
  Users,
  Search,
  Filter,
  Loader2,
  Briefcase,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useEmployees } from "@/hooks/useEmployees";
import { useProjects } from "@/hooks/useProjects";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";

const engagementStatuses = [
  { value: "all", label: "All Statuses" },
  { value: "engaged", label: "Engaged" },
  { value: "available", label: "Available" },
  { value: "partially", label: "Partially Engaged" },
];

export default function EngagementReport() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  const { employees, isLoading: loadingEmployees } = useEmployees();
  const { projects } = useProjects();
  const { organization } = useUserOrganization();

  // Fetch project assignments
  const { data: assignments, isLoading: loadingAssignments } = useQuery({
    queryKey: ["project-assignments", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];
      const { data, error } = await supabase
        .from("project_assignments")
        .select("employee_id, project_id, role");
      if (error) throw error;
      return data;
    },
    enabled: !!organization?.id,
  });

  const getEmployeeAssignments = (employeeId: string) => {
    return assignments?.filter(a => a.employee_id === employeeId) || [];
  };

  const getEngagementStatus = (employeeId: string) => {
    const empAssignments = getEmployeeAssignments(employeeId);
    if (empAssignments.length === 0) return "available";
    if (empAssignments.length >= 2) return "engaged";
    return "partially";
  };

  const getProjectNames = (employeeId: string) => {
    const empAssignments = getEmployeeAssignments(employeeId);
    return empAssignments.map(a => {
      const project = projects.find(p => p.id === a.project_id);
      return project?.name || "Unknown";
    });
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = 
      `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
      emp.email.toLowerCase().includes(search.toLowerCase());
    
    const status = getEngagementStatus(emp.id);
    const matchesStatus = statusFilter === "all" || status === statusFilter;
    const matchesDept = departmentFilter === "all" || emp.department === departmentFilter;

    return matchesSearch && matchesStatus && matchesDept;
  });

  const statusConfig = {
    engaged: { label: "Engaged", icon: Briefcase, className: "bg-primary/10 text-primary border-primary/20" },
    available: { label: "Available", icon: CheckCircle2, className: "bg-green-500/10 text-green-600 border-green-500/20" },
    partially: { label: "Partial", icon: Clock, className: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  };

  const isLoading = loadingEmployees || loadingAssignments;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Stats
  const availableCount = employees.filter(e => getEngagementStatus(e.id) === "available").length;
  const engagedCount = employees.filter(e => getEngagementStatus(e.id) === "engaged").length;
  const partialCount = employees.filter(e => getEngagementStatus(e.id) === "partially").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Engagement Report</h1>
        <p className="text-muted-foreground mt-1">
          View employee engagement status and project assignments
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{availableCount}</p>
              <p className="text-sm text-muted-foreground">Available</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Briefcase className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{engagedCount}</p>
              <p className="text-sm text-muted-foreground">Fully Engaged</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{partialCount}</p>
              <p className="text-sm text-muted-foreground">Partially Engaged</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search employees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {engagementStatuses.map(s => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            <SelectItem value="ops">Ops</SelectItem>
            <SelectItem value="hr">HR</SelectItem>
            <SelectItem value="accounts">Accounts</SelectItem>
            <SelectItem value="finance">Finance</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Employee</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Projects</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEmployees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No employees found
                </TableCell>
              </TableRow>
            ) : (
              filteredEmployees.map((emp) => {
                const status = getEngagementStatus(emp.id);
                const config = statusConfig[status as keyof typeof statusConfig];
                const projectNames = getProjectNames(emp.id);

                return (
                  <TableRow key={emp.id} className="hover:bg-muted/20">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={emp.avatar_url || undefined} />
                          <AvatarFallback className="text-xs">
                            {emp.first_name?.[0]}{emp.last_name?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{emp.first_name} {emp.last_name}</p>
                          <p className="text-xs text-muted-foreground">{emp.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{emp.department}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">{emp.designation || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={config.className}>
                        <config.icon className="h-3 w-3 mr-1" />
                        {config.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {projectNames.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {projectNames.slice(0, 2).map((name, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{name}</Badge>
                          ))}
                          {projectNames.length > 2 && (
                            <Badge variant="secondary" className="text-xs">+{projectNames.length - 2}</Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">No assignments</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
