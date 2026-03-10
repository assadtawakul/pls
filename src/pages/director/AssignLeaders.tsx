import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  UserCog,
  Briefcase,
  Users,
  Calculator,
  Landmark,
  Loader2,
  Building2,
  DoorOpen,
  Layers,
  Trash2,
  Plus,
  UserPlus,
  ClipboardCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useAuth } from "@/contexts/AuthContext";
import { useEmployees } from "@/hooks/useEmployees";
import { EmployeeSearchSelect } from "@/components/hr/EmployeeSearchSelect";
import type { Database } from "@/integrations/supabase/types";

type DepartmentType = Database["public"]["Enums"]["department_type"];

interface DepartmentConfig {
  department: DepartmentType;
  label: string;
  icon: typeof Briefcase;
  color: string;
  bgColor: string;
}

const departmentConfigs: DepartmentConfig[] = [
  { department: "ops", label: "Ops Department", icon: Briefcase, color: "text-purple-600", bgColor: "bg-purple-100" },
  { department: "hr", label: "HR Department", icon: Users, color: "text-pink-600", bgColor: "bg-pink-100" },
  { department: "accounts", label: "Accounts Department", icon: Calculator, color: "text-green-600", bgColor: "bg-green-100" },
  { department: "finance", label: "Finance Department", icon: Landmark, color: "text-blue-600", bgColor: "bg-blue-100" },
  { department: "admin", label: "Admin Department", icon: Building2, color: "text-indigo-600", bgColor: "bg-indigo-100" },
  { department: "front_desk", label: "Front Desk", icon: DoorOpen, color: "text-orange-600", bgColor: "bg-orange-100" },
  { department: "pmo", label: "PMO", icon: ClipboardCheck, color: "text-primary", bgColor: "bg-primary/10" },
];

const resourcePlanningConfig = {
  id: "resource_planning",
  label: "Resource Planning",
  icon: Layers,
  color: "text-teal-600",
  bgColor: "bg-teal-100",
};

interface LeaderData {
  id: string;
  user_id: string;
  department: DepartmentType;
  assigned_at: string;
  employee: {
    first_name: string;
    last_name: string;
    email: string;
    avatar_url: string | null;
  } | null;
}

export default function DirectorAssignLeaders() {
  const { toast } = useToast();
  const { user } = useAuth();
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();
  const { employees } = useEmployees();

  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<DepartmentType | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [removeLeaderId, setRemoveLeaderId] = useState<string | null>(null);

  // Fetch department leaders joined with employees table
  const { data: leaders, isLoading } = useQuery({
    queryKey: ["department-leaders", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data, error } = await supabase
        .from("department_leaders")
        .select("id, user_id, department, assigned_at")
        .eq("organization_id", organization.id);

      if (error) throw error;

      // Join with employees to get real names/emails
      const userIds = (data || []).map((l) => l.user_id);
      let employeeMap: Record<string, { first_name: string; last_name: string; email: string; avatar_url: string | null }> = {};

      if (userIds.length > 0) {
        const { data: empData } = await supabase
          .from("employees")
          .select("user_id, first_name, last_name, email, avatar_url")
          .in("user_id", userIds);

        employeeMap = (empData || []).reduce((acc, e) => {
          if (e.user_id) {
            acc[e.user_id] = {
              first_name: e.first_name,
              last_name: e.last_name,
              email: e.email,
              avatar_url: e.avatar_url,
            };
          }
          return acc;
        }, {} as typeof employeeMap);
      }

      return (data || []).map((leader) => ({
        ...leader,
        employee: employeeMap[leader.user_id] || null,
      })) as LeaderData[];
    },
    enabled: !!organization?.id,
  });

  // Direct assign mutation
  const assignMutation = useMutation({
    mutationFn: async ({ employeeId, department }: { employeeId: string; department: DepartmentType }) => {
      if (!organization?.id) throw new Error("No organization");

      const employee = employees.find((e) => e.id === employeeId);
      if (!employee?.user_id) throw new Error("Employee has no linked user account");

      // Check for duplicate
      const existing = leaders?.find(
        (l) => l.user_id === employee.user_id && l.department === department
      );
      if (existing) throw new Error("This employee is already assigned to this role");

      const { error } = await supabase.from("department_leaders").insert({
        organization_id: organization.id,
        user_id: employee.user_id,
        department,
        assigned_by: user?.id || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["department-leaders"] });
      toast({ title: "Role Assigned", description: "The employee has been assigned the system role." });
      setSelectedEmployeeId("");
      setIsAddDialogOpen(false);
      setSelectedDepartment(null);
    },
    onError: (error) => {
      toast({ title: "Failed to assign role", description: error.message, variant: "destructive" });
    },
  });

  // Remove leader mutation
  const removeMutation = useMutation({
    mutationFn: async (leaderId: string) => {
      const { error } = await supabase.from("department_leaders").delete().eq("id", leaderId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["department-leaders"] });
      toast({ title: "Leader Removed", description: "The leader has been removed from this role." });
      setRemoveLeaderId(null);
    },
    onError: (error) => {
      toast({ title: "Failed to remove leader", description: error.message, variant: "destructive" });
    },
  });

  const handleAssign = () => {
    if (!selectedEmployeeId || !selectedDepartment) return;
    assignMutation.mutate({ employeeId: selectedEmployeeId, department: selectedDepartment });
  };

  const openAddDialog = (department: DepartmentType) => {
    setSelectedDepartment(department);
    setSelectedEmployeeId("");
    setIsAddDialogOpen(true);
  };

  const getDepartmentLabel = (dept?: DepartmentType | null) => {
    const target = dept || selectedDepartment;
    return departmentConfigs.find((d) => d.department === target)?.label || "";
  };

  const getLeadersForDepartment = (department: DepartmentType) => {
    return leaders?.filter((l) => l.department === department) || [];
  };

  const getLeaderName = (leader: LeaderData) => {
    if (leader.employee) {
      return `${leader.employee.first_name} ${leader.employee.last_name}`.trim();
    }
    return "Unknown User";
  };

  const getLeaderEmail = (leader: LeaderData) => leader.employee?.email || "No email";

  const getLeaderInitials = (leader: LeaderData) => {
    const name = getLeaderName(leader);
    return name.split(" ").map((n) => n[0]).join("").toUpperCase() || "??";
  };

  // Filter out employees already assigned to the selected department
  const alreadyAssignedUserIds = useMemo(() => {
    if (!selectedDepartment || !leaders) return new Set<string>();
    return new Set(
      leaders.filter((l) => l.department === selectedDepartment).map((l) => l.user_id)
    );
  }, [selectedDepartment, leaders]);

  const filterFn = useMemo(() => {
    return (emp: { id: string; status?: string }) => {
      const employee = employees.find((e) => e.id === emp.id);
      return !!employee?.user_id && !alreadyAssignedUserIds.has(employee.user_id);
    };
  }, [employees, alreadyAssignedUserIds]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Assign System Roles</h1>
        <p className="text-muted-foreground mt-1">
          Assign and manage system role leaders across your organization
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {departmentConfigs.map((dept) => {
          const deptLeaders = getLeadersForDepartment(dept.department);

          return (
            <div key={dept.department} className="p-6 rounded-xl bg-card border">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className={`h-10 w-10 rounded-lg ${dept.bgColor} ${dept.color} flex items-center justify-center`}>
                    <dept.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">{dept.label}</h3>
                    <p className="text-sm text-muted-foreground">
                      {deptLeaders.length} leader{deptLeaders.length !== 1 ? "s" : ""} assigned
                    </p>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => openAddDialog(dept.department)}>
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {deptLeaders.length > 0 ? (
                  deptLeaders.map((leader) => (
                    <div key={leader.id} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg group">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={leader.employee?.avatar_url || undefined} />
                        <AvatarFallback className={`${dept.bgColor} ${dept.color} text-xs font-medium`}>
                          {getLeaderInitials(leader)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground text-sm truncate">{getLeaderName(leader)}</p>
                        <p className="text-xs text-muted-foreground truncate">{getLeaderEmail(leader)}</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setRemoveLeaderId(leader.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="flex items-center justify-center p-6 bg-muted/20 rounded-lg border border-dashed border-border/50">
                    <div className="text-center">
                      <UserCog className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">No leaders assigned</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Resource Planning Card */}
        <div className="p-6 rounded-xl bg-card border">
          <div className="flex items-center gap-3 mb-5">
            <div className={`h-10 w-10 rounded-lg ${resourcePlanningConfig.bgColor} ${resourcePlanningConfig.color} flex items-center justify-center`}>
              <resourcePlanningConfig.icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-medium text-foreground">{resourcePlanningConfig.label}</h3>
              <p className="text-sm text-muted-foreground">Special system role</p>
            </div>
          </div>
          <div className="flex items-center justify-center p-8 bg-muted/20 rounded-lg border border-dashed border-border/50">
            <div className="text-center">
              <Layers className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">Managed via department leaders</p>
            </div>
          </div>
        </div>
      </div>

      {/* Assign Leader Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign System Role Leader</DialogTitle>
            <DialogDescription>
              Select an employee to assign as a leader for {getDepartmentLabel()}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Select Employee</Label>
              <EmployeeSearchSelect
                employees={employees}
                value={selectedEmployeeId}
                onValueChange={setSelectedEmployeeId}
                placeholder="Search and select employee..."
                filterFn={filterFn}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              The selected employee will immediately get access to {getDepartmentLabel()} administrative functions.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAssign} disabled={!selectedEmployeeId || assignMutation.isPending}>
              {assignMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <UserPlus className="h-4 w-4 mr-2" />
              )}
              Assign Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Confirmation Dialog */}
      <AlertDialog open={!!removeLeaderId} onOpenChange={(open) => !open && setRemoveLeaderId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Leader</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this leader? They will lose access to the department's administrative functions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => removeLeaderId && removeMutation.mutate(removeLeaderId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={removeMutation.isPending}
            >
              {removeMutation.isPending ? "Removing..." : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
