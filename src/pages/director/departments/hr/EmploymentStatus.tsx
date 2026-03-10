import { useState } from "react";
import { ShieldCheck, Loader2, Users, UserMinus, UserX, GraduationCap, LogOut, UserCheck, Copy, Mail, Info, Power } from "lucide-react";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useEmployees } from "@/hooks/useEmployees";
import { useOffboarding } from "@/hooks/useOffboarding";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { supabase } from "@/integrations/supabase/client";

type ActionType = "resigned" | "terminated" | "layoff" | "internship_complete";

const ACTION_CONFIG: Record<ActionType, { label: string; description: string; icon: typeof UserMinus }> = {
  resigned: { label: "Resign", description: "Record voluntary resignation", icon: LogOut },
  terminated: { label: "Terminate", description: "Record employee termination", icon: UserX },
  layoff: { label: "Layoff", description: "Record employee layoff", icon: UserMinus },
  internship_complete: { label: "Internship Complete", description: "Mark internship as completed", icon: GraduationCap },
};

function generateTempPassword(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "PLS@";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  result += "!";
  return result;
}

export default function HREmploymentStatus() {
  const { toast } = useToast();
  const { employees, isLoading, terminateEmployee, updateEmployee, reinstateEmployee } = useEmployees();
  const { createOffboardingRequest, checkAndTransitionEmployees } = useOffboarding();
  const { employee: currentEmployee } = useCurrentEmployee();
  const { organization } = useUserOrganization();
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [actionType, setActionType] = useState<ActionType | null>(null);
  const [formData, setFormData] = useState({
    termination_date: new Date().toISOString().split("T")[0],
    termination_reason: "",
    exit_date: "",
  });
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Activate flow state
  const [activatingEmployee, setActivatingEmployee] = useState<any>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [activatedCredentials, setActivatedCredentials] = useState<{ email: string; password: string; name: string } | null>(null);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const activeEmployees = employees.filter(e => e.status === "active" || e.status === "on_leave" || (e.status as string) === "on_notice_period" || (e.status as string) === "pending_biometric" || (e.status as string) === "inactive");
  const formerEmployees = employees.filter(e => e.status === "terminated" || e.status === "resigned");

  // Auto-transition on page load
  useState(() => {
    checkAndTransitionEmployees.mutate();
  });

  const handleReinstate = async (emp: any) => {
    try {
      await reinstateEmployee.mutateAsync(emp.id);
      toast({ title: "Success", description: `${emp.first_name} ${emp.last_name} has been reinstated.` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleActivate = async (emp: any) => {
    setIsActivating(true);
    try {
      const tempPassword = generateTempPassword();

      // Create auth account
      const { data, error } = await supabase.functions.invoke("create-employee-account", {
        body: {
          email: emp.email,
          password: tempPassword,
          first_name: emp.first_name,
          last_name: emp.last_name,
          organization_id: emp.organization_id,
          employee_id: emp.id,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // Update status to active and store temp password
      await updateEmployee.mutateAsync({
        id: emp.id,
        status: "active" as any,
        temp_password: tempPassword,
      });

      setActivatedCredentials({
        email: emp.email,
        password: tempPassword,
        name: `${emp.first_name} ${emp.last_name}`,
      });
      setActivatingEmployee(null);
      toast({ title: "Account Created", description: `${emp.first_name} ${emp.last_name} is now active.` });
    } catch (error: any) {
      toast({ title: "Activation Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsActivating(false);
    }
  };

  const handleSendActivatedCredentials = async () => {
    if (!activatedCredentials || !organization?.id) return;
    setIsSendingEmail(true);
    try {
      await supabase.functions.invoke("send-notification", {
        body: {
          type: "employee_credentials",
          organizationId: organization.id,
          data: {
            employeeName: activatedCredentials.name,
            employeeEmail: activatedCredentials.email,
            tempPassword: activatedCredentials.password,
            loginUrl: "https://plspro.lovable.app",
          },
        },
      });
      toast({ title: "Email Sent", description: `Credentials emailed to ${activatedCredentials.email}` });
    } catch (err: any) {
      toast({ title: "Email Failed", description: err.message, variant: "destructive" });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleAction = (employee: any, type: ActionType) => {
    setSelectedEmployee(employee);
    setActionType(type);
    setFormData({
      termination_date: new Date().toISOString().split("T")[0],
      termination_reason: "",
      exit_date: "",
    });
  };

  const handleSubmit = () => {
    if (!formData.termination_reason.trim()) {
      toast({ title: "Error", description: "Please provide a reason", variant: "destructive" });
      return;
    }
    if (!formData.exit_date) {
      toast({ title: "Error", description: "Please provide the last working day", variant: "destructive" });
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!selectedEmployee || !actionType) return;
    try {
      const terminationType = actionType === "layoff" ? "terminated" : actionType === "internship_complete" ? "terminated" : actionType;
      const exitDate = new Date(formData.exit_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const isNoticePeriod = exitDate > today;

      if (isNoticePeriod) {
        await updateEmployee.mutateAsync({
          id: selectedEmployee.id,
          status: "on_notice_period" as any,
          termination_type: terminationType as any,
          termination_date: formData.termination_date,
          termination_reason: `[${ACTION_CONFIG[actionType].label}] ${formData.termination_reason}`,
          exit_date: formData.exit_date,
        });
      } else {
        await terminateEmployee.mutateAsync({
          id: selectedEmployee.id,
          termination_type: terminationType as "terminated" | "resigned",
          termination_date: formData.termination_date,
          termination_reason: `[${ACTION_CONFIG[actionType].label}] ${formData.termination_reason}`,
          exit_date: formData.exit_date,
        });
      }

      try {
        await createOffboardingRequest.mutateAsync({
          employee_id: selectedEmployee.id,
          initiated_by: currentEmployee?.id || null,
          reason: `[${ACTION_CONFIG[actionType].label}] ${formData.termination_reason}`,
          last_working_day: formData.exit_date,
          force: true,
        });
      } catch (offErr: any) {
        console.error("Offboarding creation error:", offErr);
      }

      if (organization?.id && ["terminated", "layoff", "internship_complete"].includes(actionType)) {
        const lifecycleType = actionType === "internship_complete" ? "internship_completion" : "termination";
        const { error: notificationError } = await supabase.functions.invoke("send-notification", {
          body: {
            type: lifecycleType,
            organizationId: organization.id,
            data: {
              employeeId: selectedEmployee.id,
              employeeName: `${selectedEmployee.first_name} ${selectedEmployee.last_name}`,
              employeeEmail: selectedEmployee.email,
              terminationType: ACTION_CONFIG[actionType].label,
              effectiveDate: formData.termination_date,
              lastWorkingDay: formData.exit_date,
              reason: `[${ACTION_CONFIG[actionType].label}] ${formData.termination_reason}`,
            },
          },
        });

        if (notificationError) {
          console.error("Lifecycle email failed:", notificationError);
        }
      }

      toast({ title: "Success", description: `Employee marked as ${isNoticePeriod ? "On Notice Period" : ACTION_CONFIG[actionType].label}. Offboarding initiated.` });
      setSelectedEmployee(null);
      setActionType(null);
      setConfirmOpen(false);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const columns = [
    {
      key: "name",
      header: "Employee",
      render: (item: any) => (
        <AvatarCell 
          name={`${item.first_name} ${item.last_name}`} 
          subtitle={item.designation || item.department?.toUpperCase()} 
        />
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (item: any) => (
        <StatusBadge status={item.department?.toUpperCase()} variant="info" />
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: any) => (
        <StatusBadge 
          status={
            item.status === "on_notice_period" ? "ON NOTICE" 
            : (item.status as string) === "pending_biometric" ? "PENDING BIO" 
            : (item.status as string) === "inactive" ? "INACTIVE"
            : item.status?.toUpperCase()
          } 
          variant={
            item.status === "active" ? "success" 
            : (item.status as string) === "pending_biometric" ? "info" 
            : (item.status as string) === "inactive" ? "muted"
            : "warning"
          } 
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item: any) => (
        <TooltipProvider>
          <div className="flex items-center gap-1">
            {/* Activate button for inactive employees */}
            {(item.status as string) === "inactive" && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => setActivatingEmployee(item)}
                  >
                    <Power className="h-4 w-4 mr-1" />
                    Activate
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Create auth account and activate employee</TooltipContent>
              </Tooltip>
            )}
            {(Object.entries(ACTION_CONFIG) as [ActionType, typeof ACTION_CONFIG[ActionType]][]).map(([type, config]) => (
              <Tooltip key={type}>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={() => handleAction(item, type)} disabled={(item.status as string) === "on_notice_period" || (item.status as string) === "pending_biometric" || (item.status as string) === "inactive"}>
                    <config.icon className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{config.label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        </TooltipProvider>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-primary" />
          Employment Status
        </h1>
        <p className="text-muted-foreground">Manage employment lifecycle: Resign, Terminate, Layoff, Internship Complete</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        <CleanStatCard label="Active Employees" value={employees.filter(e => e.status === "active").length} icon={<Users className="h-5 w-5" />} />
        <CleanStatCard label="Inactive" value={employees.filter(e => (e.status as string) === "inactive").length} color="muted" icon={<UserX className="h-5 w-5" />} />
        <CleanStatCard label="On Notice" value={employees.filter(e => (e.status as string) === "on_notice_period").length} color="warning" icon={<UserMinus className="h-5 w-5" />} />
        <CleanStatCard label="Resigned" value={employees.filter(e => e.status === "resigned").length} color="warning" icon={<LogOut className="h-5 w-5" />} />
        <CleanStatCard label="Terminated" value={employees.filter(e => e.status === "terminated").length} color="destructive" icon={<UserX className="h-5 w-5" />} />
        <CleanStatCard label="Total Employees" value={employees.length} color="info" icon={<Users className="h-5 w-5" />} />
      </div>

      <CleanTable
        data={activeEmployees}
        columns={columns}
        searchable
        searchKey="first_name"
        searchPlaceholder="Search employees..."
        emptyMessage="No active employees found"
      />

      {/* Former Employees */}
      {formerEmployees.length > 0 && (
        <>
          <h2 className="text-xl font-semibold mt-8">Former Employees</h2>
          <CleanTable
            data={formerEmployees}
            columns={[
              {
                key: "name",
                header: "Employee",
                render: (item: any) => (
                  <AvatarCell 
                    name={`${item.first_name} ${item.last_name}`} 
                    subtitle={item.designation || item.department?.toUpperCase()} 
                  />
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (item: any) => (
                  <StatusBadge 
                    status={item.status?.toUpperCase()} 
                    variant="destructive" 
                  />
                ),
              },
              {
                key: "exit_date",
                header: "Exit Date",
                render: (item: any) => item.exit_date ? new Date(item.exit_date).toLocaleDateString() : "—",
              },
              {
                key: "reason",
                header: "Reason",
                render: (item: any) => (
                  <span className="text-muted-foreground text-sm">{item.termination_reason || "—"}</span>
                ),
              },
              {
                key: "actions",
                header: "Actions",
                render: (item: any) => (
                  <Button variant="outline" size="sm" onClick={() => handleReinstate(item)}>
                    Reinstate
                  </Button>
                ),
              },
            ]}
            searchable
            searchKey="first_name"
            searchPlaceholder="Search former employees..."
            emptyMessage="No former employees"
          />
        </>
      )}

      {/* Activate Confirmation Dialog */}
      <AlertDialog open={!!activatingEmployee} onOpenChange={(open) => { if (!open) setActivatingEmployee(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Activate Employee</AlertDialogTitle>
            <AlertDialogDescription>
              This will create a login account for {activatingEmployee?.first_name} {activatingEmployee?.last_name} ({activatingEmployee?.email}) with a temporary password and set their status to "Active".
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isActivating}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => handleActivate(activatingEmployee)} disabled={isActivating}>
              {isActivating ? "Activating..." : "Confirm Activate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Activated Credentials Dialog */}
      <Dialog open={!!activatedCredentials} onOpenChange={(open) => { if (!open) setActivatedCredentials(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <UserCheck className="h-5 w-5" />
              Account Created Successfully
            </DialogTitle>
            <DialogDescription>
              {activatedCredentials?.name}'s login credentials:
            </DialogDescription>
          </DialogHeader>
          {activatedCredentials && (
            <div className="space-y-3">
              <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-mono font-medium">{activatedCredentials.email}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard.writeText(activatedCredentials.email); toast({ title: "Copied" }); }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Temporary Password</p>
                    <p className="font-mono font-medium">{activatedCredentials.password}</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard.writeText(activatedCredentials.password); toast({ title: "Copied" }); }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setActivatedCredentials(null)}>Close</Button>
            <Button onClick={handleSendActivatedCredentials} disabled={isSendingEmail} className="gap-2">
              <Mail className="h-4 w-4" />
              {isSendingEmail ? "Sending..." : "Email Credentials"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Action Modal */}
      <Dialog open={!!selectedEmployee && !!actionType} onOpenChange={(open) => { if (!open) { setSelectedEmployee(null); setActionType(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{actionType && ACTION_CONFIG[actionType].label}</DialogTitle>
            <DialogDescription>
              {selectedEmployee && `${selectedEmployee.first_name} ${selectedEmployee.last_name} - ${actionType && ACTION_CONFIG[actionType].description}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{actionType === "resigned" ? "Resignation" : "Effective"} Date <span className="text-destructive">*</span></Label>
              <Input type="date" value={formData.termination_date} onChange={(e) => setFormData({ ...formData, termination_date: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Last Working Day <span className="text-destructive">*</span></Label>
              <Input type="date" value={formData.exit_date} onChange={(e) => setFormData({ ...formData, exit_date: e.target.value })} min={formData.termination_date} />
            </div>
            <div className="space-y-2">
              <Label>Reason <span className="text-destructive">*</span></Label>
              <Textarea
                value={formData.termination_reason}
                onChange={(e) => setFormData({ ...formData, termination_reason: e.target.value })}
                placeholder="Provide reason..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setSelectedEmployee(null); setActionType(null); }}>Cancel</Button>
            <Button onClick={handleSubmit} variant="destructive">Proceed</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm {actionType && ACTION_CONFIG[actionType].label}</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to mark {selectedEmployee?.first_name} {selectedEmployee?.last_name} as {actionType && ACTION_CONFIG[actionType].label.toLowerCase()}? This action will trigger the offboarding workflow.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm} className="bg-destructive text-destructive-foreground">
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
