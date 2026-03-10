import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { SensitiveField } from "@/components/ui/sensitive-field";
import { Loader2, CheckCircle, XCircle, Save, UserMinus, ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEmployeeProfile } from "@/hooks/useEmployeeProfile";
import { useEmployeeDocuments } from "@/hooks/useEmployeeDocuments";
import { useEmployees } from "@/hooks/useEmployees";
import { useOffboarding } from "@/hooks/useOffboarding";
import { useAuth } from "@/contexts/AuthContext";
import { TerminationModal } from "@/components/hr/TerminationModal";
import { format } from "date-fns";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type Employee = Database["public"]["Tables"]["employees"]["Row"];

interface UniversalEmployeeDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
  editable?: boolean;
}

const DEPARTMENTS: Database["public"]["Enums"]["department_type"][] = ["ops", "hr", "accounts", "finance", "admin", "front_desk"];
const STATUSES: Database["public"]["Enums"]["employee_status"][] = ["active", "inactive", "on_leave"];

export function UniversalEmployeeDetailModal({ 
  open, 
  onOpenChange, 
  employee, 
  editable = false 
}: UniversalEmployeeDetailModalProps) {
  const { personalInfo, professionalInfo, careerHistory, education, perks, isLoading } = useEmployeeProfile(employee?.id);
  const { documents, isLoading: docsLoading } = useEmployeeDocuments(employee?.id);
  const { updateEmployee, terminateEmployee } = useEmployees();
  const { createOffboardingRequest } = useOffboarding();
  const { user } = useAuth();

  const [formData, setFormData] = useState<Partial<Employee>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [showTerminationModal, setShowTerminationModal] = useState(false);

  useEffect(() => {
    if (employee && editable) {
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
  }, [employee, editable]);

  if (!employee) return null;

  const formatDate = (date: string | null | undefined) => {
    if (!date) return "-";
    try {
      return format(new Date(date), "MMM d, yyyy");
    } catch {
      return date;
    }
  };

  const calculateExperience = (atPl: number | null | undefined, beforePl: number | null | undefined) => {
    const total = (atPl || 0) + (beforePl || 0);
    const years = Math.floor(total / 12);
    const months = total % 12;
    if (years === 0 && months === 0) return "-";
    if (years === 0) return `${months} months`;
    if (months === 0) return `${years} years`;
    return `${years} years, ${months} months`;
  };

  const handleChange = (field: keyof Employee, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!employee || !editable) return;

    setIsSaving(true);
    try {
      await updateEmployee.mutateAsync({ id: employee.id, ...formData });
      toast.success("Employee updated successfully");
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
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to process termination");
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={employee.avatar_url || ""} />
                <AvatarFallback className="text-lg bg-primary/10 text-primary">
                  {employee.first_name?.[0]}{employee.last_name?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <DialogTitle className="text-xl">
                  {employee.first_name} {employee.last_name}
                </DialogTitle>
                <p className="text-sm text-muted-foreground">{employee.designation || employee.employee_role}</p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="outline">{employee.department}</Badge>
                  <Badge variant={employee.status === "active" ? "default" : "secondary"}>
                    {employee.status}
                  </Badge>
                </div>
              </div>
              {editable && employee.status !== "terminated" && employee.status !== "resigned" && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      Actions <ChevronDown className="h-4 w-4 ml-1" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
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
          </DialogHeader>

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Tabs defaultValue="personal" className="mt-4">
              <TabsList className="w-full grid grid-cols-6 gap-1">
                <TabsTrigger value="personal" className="text-xs">Personal</TabsTrigger>
                <TabsTrigger value="professional" className="text-xs">Professional</TabsTrigger>
                <TabsTrigger value="perks" className="text-xs">Perks</TabsTrigger>
                <TabsTrigger value="documents" className="text-xs">Documents</TabsTrigger>
                <TabsTrigger value="career" className="text-xs">Career</TabsTrigger>
                <TabsTrigger value="education" className="text-xs">Education</TabsTrigger>
              </TabsList>

              <TabsContent value="personal" className="mt-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {editable ? (
                    <>
                      <div className="space-y-2">
                        <Label>First Name</Label>
                        <Input
                          value={formData.first_name || ""}
                          onChange={(e) => handleChange("first_name", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Last Name</Label>
                        <Input
                          value={formData.last_name || ""}
                          onChange={(e) => handleChange("last_name", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Email</Label>
                        <Input
                          value={formData.email || ""}
                          onChange={(e) => handleChange("email", e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Employee Code</Label>
                        <Input
                          value={formData.employee_code || ""}
                          onChange={(e) => handleChange("employee_code", e.target.value)}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <InfoItem label="Email" value={employee.email} />
                      <InfoItem label="Employee Code" value={employee.employee_code} />
                    </>
                  )}
                  <SensitiveField 
                    label="Date of Birth" 
                    value={formatDate(personalInfo?.date_of_birth)} 
                    fieldName="date_of_birth"
                    employeeId={employee.id}
                    employeeName={`${employee.first_name} ${employee.last_name}`}
                  />
                  <InfoItem label="Gender" value={personalInfo?.gender} />
                  <InfoItem label="Father's Name" value={personalInfo?.father_name} />
                  <InfoItem label="Marital Status" value={personalInfo?.marital_status} />
                  <SensitiveField 
                    label="CNIC" 
                    value={personalInfo?.cnic_number || "-"} 
                    fieldName="cnic_number"
                    employeeId={employee.id}
                    employeeName={`${employee.first_name} ${employee.last_name}`}
                  />
                  <SensitiveField 
                    label="Primary Mobile" 
                    value={personalInfo?.primary_mobile || "-"} 
                    fieldName="primary_mobile"
                    employeeId={employee.id}
                    employeeName={`${employee.first_name} ${employee.last_name}`}
                  />
                  <InfoItem label="Personal Email" value={personalInfo?.personal_email} />
                  <InfoItem label="Blood Group" value={personalInfo?.blood_group} />
                  <InfoItem label="City" value={personalInfo?.city} />
                  <InfoItem label="Emergency Contact" value={personalInfo?.emergency_contact_name} />
                  <InfoItem label="Emergency Number" value={personalInfo?.emergency_contact_number} />
                  <div className="col-span-2">
                    <InfoItem label="Current Address" value={personalInfo?.current_address} />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="professional" className="mt-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {editable ? (
                    <>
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
                        <Label>Designation</Label>
                        <Input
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
                        <Label>Hire Date</Label>
                        <Input
                          type="date"
                          value={formData.hire_date || ""}
                          onChange={(e) => handleChange("hire_date", e.target.value)}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <InfoItem label="Hire Date" value={formatDate(employee.hire_date)} />
                      <InfoItem label="Role" value={employee.employee_role?.split("_").map(w => w[0].toUpperCase() + w.slice(1)).join(" ")} />
                      <InfoItem label="Department" value={employee.department} />
                      <InfoItem label="Designation" value={employee.designation} />
                    </>
                  )}
                  <InfoItem label="Employment Status" value={professionalInfo?.employment_status} />
                  <InfoItem label="Office Start Time" value={professionalInfo?.office_start_time} />
                  <InfoItem label="Reporting Office" value={professionalInfo?.reporting_office} />
                  <InfoItem label="Required Hours" value={professionalInfo?.required_working_hours ? `${professionalInfo.required_working_hours} hours` : null} />
                  <InfoItem label="Experience at PL" value={professionalInfo?.experience_at_pl ? `${professionalInfo.experience_at_pl} months` : null} />
                  <InfoItem label="Experience Before" value={professionalInfo?.experience_before_pl ? `${professionalInfo.experience_before_pl} months` : null} />
                  <InfoItem 
                    label="Total Experience" 
                    value={calculateExperience(professionalInfo?.experience_at_pl, professionalInfo?.experience_before_pl)} 
                  />
                </div>
              </TabsContent>

              <TabsContent value="perks" className="mt-4">
                {!perks ? (
                  <p className="text-muted-foreground text-center py-8">No perks configuration</p>
                ) : (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <PerkItem label="Insurance Eligible" value={perks.insurance_eligible} />
                    <PerkItem label="Provident Fund Eligible" value={perks.provident_fund_eligible} />
                    <PerkItem label="Leave Encashment Eligible" value={perks.leave_encashment_eligible} />
                    <PerkItem label="Marriage Bonus Eligible" value={perks.marriage_bonus_eligible} />
                    <PerkItem label="Star of Month Eligible" value={perks.star_of_month_eligible} />
                    <PerkItem label="Late Sitting Compensation" value={perks.late_sitting_compensation_eligible} />
                    <PerkItem label="Weekend Compensation" value={perks.weekend_compensation_eligible} />
                  </div>
                )}
              </TabsContent>

              <TabsContent value="documents" className="mt-4">
                {docsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : !documents || documents.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No documents uploaded</p>
                ) : (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div key={doc.id} className="p-3 border rounded-lg flex items-center justify-between">
                        <div>
                          <div className="font-medium">{doc.file_name}</div>
                          <div className="text-sm text-muted-foreground">{doc.document_type}</div>
                        </div>
                        {doc.file_url && (
                          <a href={doc.file_url} target="_blank" rel="noopener noreferrer" className="text-primary text-sm hover:underline">
                            View
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="career" className="mt-4">
                {careerHistory.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No career history recorded</p>
                ) : (
                  <div className="space-y-3">
                    {careerHistory.map((item) => (
                      <div key={item.id} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div className="font-medium">{item.role_title}</div>
                          {item.is_current && <Badge>Current</Badge>}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {item.department} • {item.location}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {formatDate(item.start_date)} - {item.end_date ? formatDate(item.end_date) : "Present"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="education" className="mt-4">
                {education.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No education records</p>
                ) : (
                  <div className="space-y-3">
                    {education.map((edu) => (
                      <div key={edu.id} className="p-3 border rounded-lg">
                        <div className="font-medium">{edu.degree}</div>
                        <div className="text-sm text-muted-foreground">{edu.university}</div>
                        <div className="text-sm text-muted-foreground">
                          {edu.field_of_study} • {edu.completion_year}
                        </div>
                        {edu.cgpa && <div className="text-sm">CGPA: {edu.cgpa}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}

          {/* Save Button for Editable Mode */}
          {editable && !isLoading && (
            <>
              <Separator className="my-4" />
              <div className="flex justify-end">
                <Button onClick={handleSave} disabled={isSaving}>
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
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Termination Modal */}
      {editable && (
        <TerminationModal
          open={showTerminationModal}
          onOpenChange={setShowTerminationModal}
          employee={employee}
          onConfirm={handleTermination}
          isPending={terminateEmployee.isPending}
        />
      )}
    </>
  );
}

function InfoItem({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className="font-medium">{value || "-"}</div>
    </div>
  );
}

function PerkItem({ label, value }: { label: string; value: boolean | null | undefined }) {
  return (
    <div className="flex items-center gap-2">
      {value ? (
        <CheckCircle className="h-4 w-4 text-primary" />
      ) : (
        <XCircle className="h-4 w-4 text-muted-foreground" />
      )}
      <span className={value ? "text-foreground" : "text-muted-foreground"}>{label}</span>
    </div>
  );
}
