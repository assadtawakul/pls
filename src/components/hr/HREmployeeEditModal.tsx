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
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Save, UserMinus, ChevronDown, Upload, Trash2, CheckCircle, XCircle, FileText } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEmployeeProfile } from "@/hooks/useEmployeeProfile";
import { useEmployeeDocuments } from "@/hooks/useEmployeeDocuments";
import { useEmployees } from "@/hooks/useEmployees";
import { useOffboarding } from "@/hooks/useOffboarding";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { TerminationModal } from "@/components/hr/TerminationModal";
import { DesignationSearchSelect } from "@/components/hr/DesignationSearchSelect";
import { EmployeeSearchSelect } from "@/components/hr/EmployeeSearchSelect";
import { format } from "date-fns";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type Employee = Database["public"]["Tables"]["employees"]["Row"];

interface HREmployeeEditModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
}

const DEPARTMENTS: Database["public"]["Enums"]["department_type"][] = ["ops", "hr", "accounts", "finance", "admin", "front_desk"];
const STATUSES: Database["public"]["Enums"]["employee_status"][] = ["active", "inactive", "on_leave"];
const EMPLOYEE_ROLES = ["professional", "team_lead", "trainee_project_manager", "project_manager", "engagement_manager"] as const;
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENDERS = ["Male", "Female", "Other"];
const MARITAL_STATUSES = ["Single", "Married", "Divorced", "Widowed"];
const EMPLOYMENT_STATUSES = ["probation", "permanent", "contract", "intern"];

export function HREmployeeEditModal({ 
  open, 
  onOpenChange, 
  employee
}: HREmployeeEditModalProps) {
  const { 
    personalInfo, 
    professionalInfo, 
    careerHistory, 
    education, 
    perks, 
    isLoading,
    updatePersonalInfo,
    updateProfessionalInfo,
    updatePerks
  } = useEmployeeProfile(employee?.id);
  
  const { documents, isLoading: docsLoading, uploadDocument, deleteDocument, documentTypes } = useEmployeeDocuments(employee?.id);
  const { employees, updateEmployee, terminateEmployee } = useEmployees();
  const { createOffboardingRequest } = useOffboarding();
  const { user } = useAuth();

  // Basic employee info
  const [basicInfo, setBasicInfo] = useState<Partial<Employee>>({});
  
  // Personal info
  const [personalData, setPersonalData] = useState({
    name_on_cnic: "",
    father_name: "",
    personal_email: "",
    cnic_number: "",
    cnic_expiry_date: "",
    date_of_birth: "",
    gender: "",
    marital_status: "",
    blood_group: "",
    primary_mobile: "",
    secondary_mobile: "",
    home_number: "",
    vehicle_type: "",
    vehicle_number: "",
    ntn: "",
    bank_account_number: "",
    city: "",
    permanent_address: "",
    current_address: "",
    emergency_contact_name: "",
    emergency_contact_relationship: "",
    emergency_contact_number: "",
    marriage_date: "",
  });

  // Professional info
  const [professionalData, setProfessionalData] = useState({
    line_project_manager_id: "",
    line_engagement_manager_id: "",
    line_director_id: "",
    employment_status: "",
    permanent_date: "",
    experience_before_pl: "",
    experience_at_pl: "",
    reporting_office: "",
    reporting_office_location: "",
    office_start_time: "",
    required_working_hours: "",
  });

  // Perks info
  const [perksData, setPerksData] = useState({
    insurance_eligible: false,
    provident_fund_eligible: false,
    leave_encashment_eligible: false,
    marriage_bonus_eligible: false,
    star_of_month_eligible: false,
    late_sitting_compensation_eligible: false,
    weekend_compensation_eligible: false,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [showTerminationModal, setShowTerminationModal] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState("");

  // Get all employees for line manager dropdown (searchable - includes everyone)
  const allActiveEmployees = employees?.filter(e => 
    e.status !== "terminated" && e.status !== "resigned"
  ) || [];
  
  // For engagement managers specifically
  const engagementManagers = employees?.filter(e => 
    e.employee_role === "engagement_manager"
  ) || [];

  // Initialize form data when employee changes
  useEffect(() => {
    if (employee) {
      setBasicInfo({
        first_name: employee.first_name,
        last_name: employee.last_name,
        email: employee.email,
        employee_code: employee.employee_code,
        department: employee.department,
        designation: employee.designation,
        status: employee.status,
        hire_date: employee.hire_date,
        employee_role: employee.employee_role,
        biometric_id: employee.biometric_id,
      });
    }
  }, [employee]);

  useEffect(() => {
    if (personalInfo) {
      setPersonalData({
        name_on_cnic: personalInfo.name_on_cnic || "",
        father_name: personalInfo.father_name || "",
        personal_email: personalInfo.personal_email || "",
        cnic_number: personalInfo.cnic_number || "",
        cnic_expiry_date: personalInfo.cnic_expiry_date || "",
        date_of_birth: personalInfo.date_of_birth || "",
        gender: personalInfo.gender || "",
        marital_status: personalInfo.marital_status || "",
        blood_group: personalInfo.blood_group || "",
        primary_mobile: personalInfo.primary_mobile || "",
        secondary_mobile: personalInfo.secondary_mobile || "",
        home_number: personalInfo.home_number || "",
        vehicle_type: personalInfo.vehicle_type || "",
        vehicle_number: personalInfo.vehicle_number || "",
        ntn: personalInfo.ntn || "",
        bank_account_number: personalInfo.bank_account_number || "",
        city: personalInfo.city || "",
        permanent_address: personalInfo.permanent_address || "",
        current_address: personalInfo.current_address || "",
        emergency_contact_name: personalInfo.emergency_contact_name || "",
        emergency_contact_relationship: personalInfo.emergency_contact_relationship || "",
        emergency_contact_number: personalInfo.emergency_contact_number || "",
        marriage_date: personalInfo.marriage_date || "",
      });
    }
  }, [personalInfo]);

  useEffect(() => {
    if (professionalInfo) {
      setProfessionalData({
        line_project_manager_id: professionalInfo.line_project_manager_id || "",
        line_engagement_manager_id: professionalInfo.line_engagement_manager_id || "",
        line_director_id: professionalInfo.line_director_id || "",
        employment_status: professionalInfo.employment_status || "",
        permanent_date: professionalInfo.permanent_date || "",
        experience_before_pl: professionalInfo.experience_before_pl?.toString() || "",
        experience_at_pl: professionalInfo.experience_at_pl?.toString() || "",
        reporting_office: professionalInfo.reporting_office || "",
        reporting_office_location: professionalInfo.reporting_office_location || "",
        office_start_time: professionalInfo.office_start_time || "",
        required_working_hours: professionalInfo.required_working_hours?.toString() || "",
      });
    }
  }, [professionalInfo]);

  useEffect(() => {
    if (perks) {
      setPerksData({
        insurance_eligible: perks.insurance_eligible || false,
        provident_fund_eligible: perks.provident_fund_eligible || false,
        leave_encashment_eligible: perks.leave_encashment_eligible || false,
        marriage_bonus_eligible: perks.marriage_bonus_eligible || false,
        star_of_month_eligible: perks.star_of_month_eligible || false,
        late_sitting_compensation_eligible: perks.late_sitting_compensation_eligible || false,
        weekend_compensation_eligible: perks.weekend_compensation_eligible || false,
      });
    }
  }, [perks]);

  if (!employee) return null;

  const formatDate = (date: string | null | undefined) => {
    if (!date) return "-";
    try {
      return format(new Date(date), "MMM d, yyyy");
    } catch {
      return date;
    }
  };

  const handleSave = async () => {
    if (!employee) return;

    setIsSaving(true);
    try {
      const employeeName = `${basicInfo.first_name || employee.first_name} ${basicInfo.last_name || employee.last_name}`.trim();
      const employeeEmail = basicInfo.email || employee.email;
      const previousDesignation = employee.designation || "";
      const nextDesignation = (basicInfo.designation as string | null) || "";
      const previousRole = employee.employee_role || null;
      const nextRole = (basicInfo.employee_role as string | null) || null;
      const previousEmploymentStatus = professionalInfo?.employment_status || "";
      const nextEmploymentStatus = professionalData.employment_status || "";
      const effectiveDate = professionalData.permanent_date || new Date().toISOString().split("T")[0];

      await updateEmployee.mutateAsync({
        id: employee.id,
        ...basicInfo,
      });

      await updatePersonalInfo.mutateAsync({
        ...personalData,
        date_of_birth: personalData.date_of_birth || null,
        cnic_expiry_date: personalData.cnic_expiry_date || null,
        marriage_date: personalData.marriage_date || null,
      });

      await updateProfessionalInfo.mutateAsync({
        line_project_manager_id: professionalData.line_project_manager_id || null,
        line_engagement_manager_id: professionalData.line_engagement_manager_id || null,
        line_director_id: professionalData.line_director_id || null,
        employment_status: professionalData.employment_status || null,
        permanent_date: professionalData.permanent_date || null,
        experience_before_pl: professionalData.experience_before_pl ? parseFloat(professionalData.experience_before_pl) : null,
        experience_at_pl: professionalData.experience_at_pl ? parseFloat(professionalData.experience_at_pl) : null,
        reporting_office: professionalData.reporting_office || null,
        reporting_office_location: professionalData.reporting_office_location || null,
        office_start_time: professionalData.office_start_time || null,
        required_working_hours: professionalData.required_working_hours ? parseFloat(professionalData.required_working_hours) : null,
      });

      await updatePerks.mutateAsync(perksData);

      const lifecycleNotifications: Promise<unknown>[] = [];
      const isPromotion = previousDesignation !== nextDesignation || previousRole !== nextRole;
      const completedProbation = previousEmploymentStatus === "probation" && nextEmploymentStatus === "permanent";

      if (isPromotion && employee.organization_id) {
        lifecycleNotifications.push(
          supabase.functions.invoke("send-notification", {
            body: {
              type: "promotion",
              organizationId: employee.organization_id,
              data: {
                employeeId: employee.id,
                employeeName,
                employeeEmail,
                previousDesignation,
                newDesignation: nextDesignation,
                previousRole,
                newRole: nextRole,
                effectiveDate,
              },
            },
          })
        );
      }

      if (completedProbation && employee.organization_id) {
        lifecycleNotifications.push(
          supabase.functions.invoke("send-notification", {
            body: {
              type: "probation_completion",
              organizationId: employee.organization_id,
              data: {
                employeeId: employee.id,
                employeeName,
                employeeEmail,
                effectiveDate,
                permanentDate: professionalData.permanent_date || effectiveDate,
              },
            },
          })
        );
      }

      if (lifecycleNotifications.length > 0) {
        const results = await Promise.allSettled(lifecycleNotifications);
        results.forEach((result) => {
          if (result.status === "rejected") {
            console.error("Lifecycle notification failed:", result.reason);
          }
        });
      }

      toast.success("Employee updated successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to update employee");
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedDocType || !employee) return;

    setUploadingDoc(true);
    try {
      await uploadDocument.mutateAsync({
        employeeId: employee.id,
        documentType: selectedDocType,
        file,
      });
      toast.success("Document uploaded successfully");
      setSelectedDocType("");
    } catch (error: any) {
      toast.error(error.message || "Failed to upload document");
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    try {
      await deleteDocument.mutateAsync(docId);
      toast.success("Document deleted");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete document");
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

  const getEmployeeName = (id: string | null) => {
    if (!id) return "-";
    const emp = employees?.find(e => e.id === id);
    return emp ? `${emp.first_name} ${emp.last_name}` : "-";
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[85vh] flex flex-col overflow-y-auto">
          <DialogHeader className="flex-shrink-0">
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
                  <Badge variant="outline" className="capitalize">{employee.department}</Badge>
                  <Badge variant={employee.status === "active" ? "default" : "secondary"}>
                    {employee.status}
                  </Badge>
                </div>
              </div>
              {employee.status !== "terminated" && employee.status !== "resigned" && (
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
            <div className="flex-1 overflow-y-auto pr-2">
              <Tabs defaultValue="basic" className="mt-4">
                <TabsList className="w-full grid grid-cols-6 gap-1">
                  <TabsTrigger value="basic" className="text-xs">Basic</TabsTrigger>
                  <TabsTrigger value="personal" className="text-xs">Personal</TabsTrigger>
                  <TabsTrigger value="professional" className="text-xs">Professional</TabsTrigger>
                  <TabsTrigger value="perks" className="text-xs">Perks</TabsTrigger>
                  <TabsTrigger value="documents" className="text-xs">Documents</TabsTrigger>
                  <TabsTrigger value="history" className="text-xs">History</TabsTrigger>
                </TabsList>

                {/* Basic Info Tab */}
                <TabsContent value="basic" className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>First Name</Label>
                      <Input
                        value={basicInfo.first_name || ""}
                        onChange={(e) => setBasicInfo({ ...basicInfo, first_name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Last Name</Label>
                      <Input
                        value={basicInfo.last_name || ""}
                        onChange={(e) => setBasicInfo({ ...basicInfo, last_name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <Input
                        value={basicInfo.email || ""}
                        onChange={(e) => setBasicInfo({ ...basicInfo, email: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Employee Code</Label>
                      <Input
                        value={basicInfo.employee_code || ""}
                        onChange={(e) => setBasicInfo({ ...basicInfo, employee_code: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Department</Label>
                      <Select
                        value={basicInfo.department || "none"}
                        onValueChange={(v) => setBasicInfo({ ...basicInfo, department: v === "none" ? undefined : v as any })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Select department</SelectItem>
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
                      <DesignationSearchSelect
                        value={basicInfo.designation || ""}
                        onChange={(v) => setBasicInfo({ ...basicInfo, designation: v })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Role</Label>
                      <Select
                        value={basicInfo.employee_role || "none"}
                        onValueChange={(v) => setBasicInfo({ ...basicInfo, employee_role: v === "none" ? undefined : v as any })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Select role</SelectItem>
                          {EMPLOYEE_ROLES.map((role) => (
                            <SelectItem key={role} value={role} className="capitalize">
                              {role.replace(/_/g, " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select
                        value={basicInfo.status || "active"}
                        onValueChange={(v) => setBasicInfo({ ...basicInfo, status: v as any })}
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
                        value={basicInfo.hire_date || ""}
                        onChange={(e) => setBasicInfo({ ...basicInfo, hire_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Biometric ID</Label>
                      <Input
                        value={basicInfo.biometric_id || ""}
                        disabled
                        className="bg-muted cursor-not-allowed"
                      />
                      <p className="text-xs text-muted-foreground">Auto-generated. Cannot be changed.</p>
                    </div>
                  </div>
                </TabsContent>

                {/* Personal Info Tab */}
                <TabsContent value="personal" className="mt-4 space-y-4">
                  <h4 className="font-medium text-sm text-muted-foreground">Identity Information</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Name on CNIC</Label>
                      <Input
                        value={personalData.name_on_cnic}
                        onChange={(e) => setPersonalData({ ...personalData, name_on_cnic: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Father's Name</Label>
                      <Input
                        value={personalData.father_name}
                        onChange={(e) => setPersonalData({ ...personalData, father_name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>CNIC Number</Label>
                      <Input
                        value={personalData.cnic_number}
                        onChange={(e) => setPersonalData({ ...personalData, cnic_number: e.target.value })}
                        placeholder="12345-1234567-1"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>CNIC Expiry</Label>
                      <Input
                        type="date"
                        value={personalData.cnic_expiry_date}
                        onChange={(e) => setPersonalData({ ...personalData, cnic_expiry_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Date of Birth</Label>
                      <Input
                        type="date"
                        value={personalData.date_of_birth}
                        onChange={(e) => setPersonalData({ ...personalData, date_of_birth: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Gender</Label>
                      <Select
                        value={personalData.gender || "none"}
                        onValueChange={(v) => setPersonalData({ ...personalData, gender: v === "none" ? "" : v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Select gender</SelectItem>
                          {GENDERS.map((g) => (
                            <SelectItem key={g} value={g}>{g}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Marital Status</Label>
                      <Select
                        value={personalData.marital_status || "none"}
                        onValueChange={(v) => setPersonalData({ ...personalData, marital_status: v === "none" ? "" : v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Select status</SelectItem>
                          {MARITAL_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Marriage Date</Label>
                      <Input
                        type="date"
                        value={personalData.marriage_date}
                        onChange={(e) => setPersonalData({ ...personalData, marriage_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Blood Group</Label>
                      <Select
                        value={personalData.blood_group || "none"}
                        onValueChange={(v) => setPersonalData({ ...personalData, blood_group: v === "none" ? "" : v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select blood group" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Select blood group</SelectItem>
                          {BLOOD_GROUPS.map((bg) => (
                            <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>NTN</Label>
                      <Input
                        value={personalData.ntn}
                        onChange={(e) => setPersonalData({ ...personalData, ntn: e.target.value })}
                      />
                    </div>
                  </div>

                  <Separator />
                  <h4 className="font-medium text-sm text-muted-foreground">Contact Information</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Primary Mobile</Label>
                      <Input
                        value={personalData.primary_mobile}
                        onChange={(e) => setPersonalData({ ...personalData, primary_mobile: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Secondary Mobile</Label>
                      <Input
                        value={personalData.secondary_mobile}
                        onChange={(e) => setPersonalData({ ...personalData, secondary_mobile: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Home Number</Label>
                      <Input
                        value={personalData.home_number}
                        onChange={(e) => setPersonalData({ ...personalData, home_number: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Personal Email</Label>
                      <Input
                        type="email"
                        value={personalData.personal_email}
                        onChange={(e) => setPersonalData({ ...personalData, personal_email: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>City</Label>
                      <Input
                        value={personalData.city}
                        onChange={(e) => setPersonalData({ ...personalData, city: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Bank Account Number</Label>
                      <Input
                        value={personalData.bank_account_number}
                        onChange={(e) => setPersonalData({ ...personalData, bank_account_number: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Current Address</Label>
                      <Textarea
                        value={personalData.current_address}
                        onChange={(e) => setPersonalData({ ...personalData, current_address: e.target.value })}
                        rows={2}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Permanent Address</Label>
                      <Textarea
                        value={personalData.permanent_address}
                        onChange={(e) => setPersonalData({ ...personalData, permanent_address: e.target.value })}
                        rows={2}
                      />
                    </div>
                  </div>

                  <Separator />
                  <h4 className="font-medium text-sm text-muted-foreground">Emergency Contact</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Contact Name</Label>
                      <Input
                        value={personalData.emergency_contact_name}
                        onChange={(e) => setPersonalData({ ...personalData, emergency_contact_name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Relationship</Label>
                      <Input
                        value={personalData.emergency_contact_relationship}
                        onChange={(e) => setPersonalData({ ...personalData, emergency_contact_relationship: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Contact Number</Label>
                      <Input
                        value={personalData.emergency_contact_number}
                        onChange={(e) => setPersonalData({ ...personalData, emergency_contact_number: e.target.value })}
                      />
                    </div>
                  </div>

                  <Separator />
                  <h4 className="font-medium text-sm text-muted-foreground">Vehicle Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Vehicle Type</Label>
                      <Input
                        value={personalData.vehicle_type}
                        onChange={(e) => setPersonalData({ ...personalData, vehicle_type: e.target.value })}
                        placeholder="Car, Bike, etc."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Vehicle Number</Label>
                      <Input
                        value={personalData.vehicle_number}
                        onChange={(e) => setPersonalData({ ...personalData, vehicle_number: e.target.value })}
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* Professional Info Tab */}
                <TabsContent value="professional" className="mt-4 space-y-4">
                  <h4 className="font-medium text-sm text-muted-foreground">Reporting Line</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Line Project Manager</Label>
                      <EmployeeSearchSelect
                        employees={allActiveEmployees}
                        value={professionalData.line_project_manager_id}
                        onValueChange={(v) => setProfessionalData({ ...professionalData, line_project_manager_id: v })}
                        placeholder="Select Line PM"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Line Engagement Manager</Label>
                      <Select
                        value={professionalData.line_engagement_manager_id || "none"}
                        onValueChange={(v) => setProfessionalData({ ...professionalData, line_engagement_manager_id: v === "none" ? "" : v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select EM" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          {engagementManagers.map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.first_name} {m.last_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Line Director</Label>
                      <Select
                        value={professionalData.line_director_id || "none"}
                        onValueChange={(v) => setProfessionalData({ ...professionalData, line_director_id: v === "none" ? "" : v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select Director" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          {employees?.filter(e => e.employee_role === "engagement_manager").map((m) => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.first_name} {m.last_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Separator />
                  <h4 className="font-medium text-sm text-muted-foreground">Employment Details</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Employment Status</Label>
                      <Select
                        value={professionalData.employment_status || "none"}
                        onValueChange={(v) => setProfessionalData({ ...professionalData, employment_status: v === "none" ? "" : v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Select status</SelectItem>
                          {EMPLOYMENT_STATUSES.map((s) => (
                            <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Permanent Date</Label>
                      <Input
                        type="date"
                        value={professionalData.permanent_date}
                        onChange={(e) => setProfessionalData({ ...professionalData, permanent_date: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Office Start Time</Label>
                      <Input
                        type="time"
                        value={professionalData.office_start_time}
                        onChange={(e) => setProfessionalData({ ...professionalData, office_start_time: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Required Working Hours</Label>
                      <Input
                        type="number"
                        value={professionalData.required_working_hours}
                        onChange={(e) => setProfessionalData({ ...professionalData, required_working_hours: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Reporting Office</Label>
                      <Input
                        value={professionalData.reporting_office}
                        onChange={(e) => setProfessionalData({ ...professionalData, reporting_office: e.target.value })}
                        placeholder="Main Office"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Office Location</Label>
                      <Input
                        value={professionalData.reporting_office_location}
                        onChange={(e) => setProfessionalData({ ...professionalData, reporting_office_location: e.target.value })}
                        placeholder="Building, Floor, etc."
                      />
                    </div>
                  </div>

                  <Separator />
                  <h4 className="font-medium text-sm text-muted-foreground">Experience</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Experience Before PL (months)</Label>
                      <Input
                        type="number"
                        value={professionalData.experience_before_pl}
                        onChange={(e) => setProfessionalData({ ...professionalData, experience_before_pl: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Experience at PL (months)</Label>
                      <Input
                        type="number"
                        value={professionalData.experience_at_pl}
                        onChange={(e) => setProfessionalData({ ...professionalData, experience_at_pl: e.target.value })}
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* Perks Tab */}
                <TabsContent value="perks" className="mt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <PerkToggle 
                      label="Insurance Eligible" 
                      checked={perksData.insurance_eligible}
                      onChange={(v) => setPerksData({ ...perksData, insurance_eligible: v })}
                    />
                    <PerkToggle 
                      label="Provident Fund Eligible" 
                      checked={perksData.provident_fund_eligible}
                      onChange={(v) => setPerksData({ ...perksData, provident_fund_eligible: v })}
                    />
                    <PerkToggle 
                      label="Leave Encashment Eligible" 
                      checked={perksData.leave_encashment_eligible}
                      onChange={(v) => setPerksData({ ...perksData, leave_encashment_eligible: v })}
                    />
                    <PerkToggle 
                      label="Marriage Bonus Eligible" 
                      checked={perksData.marriage_bonus_eligible}
                      onChange={(v) => setPerksData({ ...perksData, marriage_bonus_eligible: v })}
                    />
                    <PerkToggle 
                      label="Star of Month Eligible" 
                      checked={perksData.star_of_month_eligible}
                      onChange={(v) => setPerksData({ ...perksData, star_of_month_eligible: v })}
                    />
                    <PerkToggle 
                      label="Late Sitting Compensation" 
                      checked={perksData.late_sitting_compensation_eligible}
                      onChange={(v) => setPerksData({ ...perksData, late_sitting_compensation_eligible: v })}
                    />
                    <PerkToggle 
                      label="Weekend Compensation" 
                      checked={perksData.weekend_compensation_eligible}
                      onChange={(v) => setPerksData({ ...perksData, weekend_compensation_eligible: v })}
                    />
                  </div>
                </TabsContent>

                {/* Documents Tab */}
                <TabsContent value="documents" className="mt-4 space-y-4">
                  <div className="flex items-center gap-4">
                    <Select
                      value={selectedDocType || "none"}
                      onValueChange={(v) => setSelectedDocType(v === "none" ? "" : v)}
                    >
                      <SelectTrigger className="w-[200px]">
                        <SelectValue placeholder="Document type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select type</SelectItem>
                        {documentTypes.map((dt) => (
                          <SelectItem key={dt.value} value={dt.value}>{dt.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="relative">
                      <Input
                        type="file"
                        className="hidden"
                        id="doc-upload"
                        onChange={handleFileUpload}
                        disabled={!selectedDocType || uploadingDoc}
                      />
                      <Button
                        variant="outline"
                        disabled={!selectedDocType || uploadingDoc}
                        onClick={() => document.getElementById("doc-upload")?.click()}
                      >
                        {uploadingDoc ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4 mr-2" />
                        )}
                        Upload Document
                      </Button>
                    </div>
                  </div>

                  {docsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : !documents || documents.length === 0 ? (
                    <div className="text-center py-8 border rounded-lg bg-muted/20">
                      <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                      <p className="text-muted-foreground">No documents uploaded yet</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {documents.map((doc) => (
                        <div key={doc.id} className="p-3 border rounded-lg flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <FileText className="h-5 w-5 text-muted-foreground" />
                            <div>
                              <div className="font-medium">{doc.file_name}</div>
                              <div className="text-sm text-muted-foreground capitalize">
                                {doc.document_type.replace(/_/g, " ")}
                                {doc.verified && (
                                  <Badge variant="outline" className="ml-2 text-xs">
                                    <CheckCircle className="h-3 w-3 mr-1" /> Verified
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {doc.file_url && (
                              <Button variant="ghost" size="sm" asChild>
                                <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                                  View
                                </a>
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleDeleteDoc(doc.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                {/* History Tab */}
                <TabsContent value="history" className="mt-4 space-y-4">
                  <h4 className="font-medium text-sm text-muted-foreground">Career History</h4>
                  {careerHistory.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No career history recorded</p>
                  ) : (
                    <div className="space-y-2">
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

                  <Separator />
                  <h4 className="font-medium text-sm text-muted-foreground">Education</h4>
                  {education.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">No education records</p>
                  ) : (
                    <div className="space-y-2">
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
            </div>
          )}

          {/* Save Button */}
          {!isLoading && (
            <>
              <Separator className="my-4" />
              <div className="flex justify-end flex-shrink-0">
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save All Changes
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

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

function PerkToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div 
      className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
        checked ? "bg-primary/5 border-primary/30" : "hover:bg-muted/50"
      }`}
      onClick={() => onChange(!checked)}
    >
      {checked ? (
        <CheckCircle className="h-5 w-5 text-primary" />
      ) : (
        <XCircle className="h-5 w-5 text-muted-foreground" />
      )}
      <span className={checked ? "text-foreground font-medium" : "text-muted-foreground"}>{label}</span>
    </div>
  );
}
