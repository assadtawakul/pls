import { useState, useEffect } from "react";
import { Save, Loader2, ChevronDown, UserMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { useEmployees } from "@/hooks/useEmployees";
import { useOffboarding } from "@/hooks/useOffboarding";
import { useAuth } from "@/contexts/AuthContext";
import { TerminationModal } from "@/components/hr/TerminationModal";
import type { Database } from "@/integrations/supabase/types";

type Employee = Database["public"]["Tables"]["employees"]["Row"];

interface EmployeeDetailPanelProps {
  employee: Employee | null;
  onClose: () => void;
}

const DEPARTMENTS: Database["public"]["Enums"]["department_type"][] = ["ops", "hr", "accounts", "finance", "admin", "front_desk"];
const STATUSES: Database["public"]["Enums"]["employee_status"][] = ["active", "inactive", "on_leave"];

export function EmployeeDetailPanel({
  employee,
  onClose,
}: EmployeeDetailPanelProps) {
  const { updateEmployee, terminateEmployee } = useEmployees();
  const { createOffboardingRequest } = useOffboarding();
  const { user } = useAuth();
  const [formData, setFormData] = useState<Partial<Employee>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [showTerminationModal, setShowTerminationModal] = useState(false);

  const open = !!employee;

  useEffect(() => {
    if (employee) {
      setFormData({
        first_name: employee.first_name,
        last_name: employee.last_name,
        email: employee.email,
        employee_code: employee.employee_code,
        department: employee.department,
        designation: employee.designation,
        status: employee.status,
        hire_date: employee.hire_date,
      });
    }
  }, [employee]);

  const handleChange = (field: keyof Employee, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!employee) return;

    setIsSaving(true);
    try {
      await updateEmployee.mutateAsync({ id: employee.id, ...formData });
      toast.success("Employee updated successfully");
      onClose();
    } catch (error: any) {
      toast.error(error.message || "Failed to update employee");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTermination = async (data: {
    id: string;
    termination_type: "terminated" | "resigned";
    termination_date: string;
    termination_reason: string;
    exit_date: string;
  }) => {
    try {
      await terminateEmployee.mutateAsync(data);
      
      // Auto-create offboarding request
      if (user?.id) {
        await createOffboardingRequest.mutateAsync({
          employee_id: employee!.id,
          initiated_by: user.id,
          reason: data.termination_reason,
          last_working_day: data.exit_date,
        });
      }
      
      toast.success(
        data.termination_type === "resigned" 
          ? "Resignation recorded and offboarding initiated" 
          : "Termination recorded and offboarding initiated"
      );
      setShowTerminationModal(false);
      onClose();
    } catch (error: any) {
      toast.error(error.message || "Failed to process termination");
    }
  };

  if (!employee) return null;

  return (
    <>
      <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={employee.avatar_url || undefined} />
                <AvatarFallback className="text-lg">
                  {employee.first_name?.[0]}
                  {employee.last_name?.[0]}
                </AvatarFallback>
              </Avatar>
              <div>
                <SheetTitle className="text-left">
                  {employee.first_name} {employee.last_name}
                </SheetTitle>
                <p className="text-sm text-muted-foreground">{employee.employee_code}</p>
              </div>
            </div>
          </SheetHeader>

          <Separator className="my-6" />

          <div className="space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                Basic Information
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name || ""}
                    onChange={(e) => handleChange("first_name", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name || ""}
                    onChange={(e) => handleChange("last_name", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email || ""}
                  onChange={(e) => handleChange("email", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="employee_code">Employee Code</Label>
                <Input
                  id="employee_code"
                  value={formData.employee_code || ""}
                  onChange={(e) => handleChange("employee_code", e.target.value)}
                />
              </div>
            </div>

            <Separator />

            {/* Professional Info */}
            <div className="space-y-4">
              <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                Professional Information
              </h3>

              <div className="space-y-2">
                <Label>Department</Label>
                <Select
                  value={formData.department || ""}
                  onValueChange={(value) => handleChange("department", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((dept) => (
                      <SelectItem key={dept} value={dept} className="capitalize">
                        {dept.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="designation">Designation</Label>
                <Input
                  id="designation"
                  value={formData.designation || ""}
                  onChange={(e) => handleChange("designation", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={formData.status || "active"}
                  onValueChange={(value) => handleChange("status", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((status) => (
                      <SelectItem key={status} value={status} className="capitalize">
                        {status.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hire_date">Hire Date</Label>
                <Input
                  id="hire_date"
                  type="date"
                  value={formData.hire_date || ""}
                  onChange={(e) => handleChange("hire_date", e.target.value)}
                />
              </div>
            </div>

            <Separator />

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <Button onClick={handleSave} disabled={isSaving} className="w-full">
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
              {employee.status !== "terminated" && employee.status !== "resigned" && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="w-full">
                      Actions <ChevronDown className="h-4 w-4 ml-2" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-full">
                    <DropdownMenuItem 
                      onClick={() => setShowTerminationModal(true)}
                      className="text-destructive"
                    >
                      <UserMinus className="h-4 w-4 mr-2" />
                      Mark as Terminated/Resigned
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Termination Modal */}
      <TerminationModal
        open={showTerminationModal}
        onOpenChange={setShowTerminationModal}
        employee={employee}
        onConfirm={handleTermination}
        isPending={terminateEmployee.isPending}
      />
    </>
  );
}
