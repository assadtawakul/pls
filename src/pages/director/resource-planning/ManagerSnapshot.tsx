import { useState } from "react";
import {
  Users,
  FolderKanban,
  Loader2,
  User,
  Briefcase,
  TrendingUp,
} from "lucide-react";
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

export default function ManagerSnapshot() {
  const [selectedManagerId, setSelectedManagerId] = useState<string>("");

  const { employees, isLoading: loadingEmployees } = useEmployees();
  const { projects } = useProjects();
  const { organization } = useUserOrganization();

  // Get managers (employees with reports)
  const managers = employees.filter(emp => 
    employees.some(e => e.reports_to === emp.id) || 
    emp.designation?.toLowerCase().includes("manager")
  );

  // Fetch project assignments
  const { data: assignments } = useQuery({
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

  const selectedManager = employees.find(e => e.id === selectedManagerId);

  // Get team members (employees reporting to this manager)
  const teamMembers = employees.filter(e => e.reports_to === selectedManagerId);

  // Get projects managed by this manager
  const managerAssignments = assignments?.filter(a => a.employee_id === selectedManagerId) || [];
  const managedProjects = managerAssignments.map(a => projects.find(p => p.id === a.project_id)).filter(Boolean);

  // Stats
  const totalTeamSize = teamMembers.length;
  const totalProjects = managedProjects.length;
  const activeProjects = managedProjects.filter(p => p?.status === "active").length;

  if (loadingEmployees) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Manager Snapshot</h1>
        <p className="text-muted-foreground mt-1">
          View team and project details for each manager
        </p>
      </div>

      {/* Manager Selector */}
      <div className="max-w-md">
        <Select value={selectedManagerId} onValueChange={setSelectedManagerId}>
          <SelectTrigger>
            <SelectValue placeholder="Select a manager" />
          </SelectTrigger>
          <SelectContent>
            {managers.map(mgr => (
              <SelectItem key={mgr.id} value={mgr.id}>
                {mgr.first_name} {mgr.last_name} - {mgr.designation || mgr.department}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedManager ? (
        <>
          {/* Manager Info Card */}
          <div className="p-6 rounded-xl bg-card border border-border">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={selectedManager.avatar_url || undefined} />
                <AvatarFallback className="text-lg">
                  {selectedManager.first_name?.[0]}{selectedManager.last_name?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h2 className="text-xl font-semibold">
                  {selectedManager.first_name} {selectedManager.last_name}
                </h2>
                <p className="text-muted-foreground">{selectedManager.designation || "Manager"}</p>
                <p className="text-sm text-muted-foreground">{selectedManager.email}</p>
              </div>
              <Badge variant="outline" className="capitalize">{selectedManager.department}</Badge>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-card border border-border">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-semibold">{totalTeamSize}</p>
                  <p className="text-sm text-muted-foreground">Team Members</p>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-card border border-border">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <FolderKanban className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-semibold">{totalProjects}</p>
                  <p className="text-sm text-muted-foreground">Total Projects</p>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-card border border-border">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-semibold">{activeProjects}</p>
                  <p className="text-sm text-muted-foreground">Active Projects</p>
                </div>
              </div>
            </div>
          </div>

          {/* Team Members Table */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium flex items-center gap-2">
              <Users className="h-5 w-5" />
              Team Members
            </h3>
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead>Employee</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teamMembers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                        No direct reports found
                      </TableCell>
                    </TableRow>
                  ) : (
                    teamMembers.map(member => (
                      <TableRow key={member.id} className="hover:bg-muted/20">
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={member.avatar_url || undefined} />
                              <AvatarFallback className="text-xs">
                                {member.first_name?.[0]}{member.last_name?.[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-sm">{member.first_name} {member.last_name}</p>
                              <p className="text-xs text-muted-foreground">{member.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{member.designation || "—"}</TableCell>
                        <TableCell>
                          <Badge variant={member.status === "active" ? "default" : "secondary"} className="capitalize">
                            {member.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Projects Table */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium flex items-center gap-2">
              <FolderKanban className="h-5 w-5" />
              Projects
            </h3>
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {managedProjects.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="text-center py-8 text-muted-foreground">
                        No projects assigned
                      </TableCell>
                    </TableRow>
                  ) : (
                    managedProjects.map(project => project && (
                      <TableRow key={project.id} className="hover:bg-muted/20">
                        <TableCell className="font-medium">{project.name}</TableCell>
                        <TableCell>
                          <Badge variant={project.status === "active" ? "default" : "secondary"} className="capitalize">
                            {project.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <User className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <p className="text-muted-foreground">Select a manager to view their snapshot</p>
        </div>
      )}
    </div>
  );
}
