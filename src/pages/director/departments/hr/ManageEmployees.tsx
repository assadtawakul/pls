import { useState, useMemo, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Users, Loader2, UserCheck, UserX, Clock, Info, Plus, AlertCircle, UserMinus, UserPlus, ArrowLeft, ArrowRight, Check, Mail, Copy, RotateCcw, Fingerprint } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useEmployees } from "@/hooks/useEmployees";
import { useHRCredentialRequests } from "@/hooks/useHRCredentialRequests";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { DepartmentFilter } from "@/components/ui/date-filter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { RequestCredentialsModal } from "@/components/hr/RequestCredentialsModal";
import { HREmployeeEditModal } from "@/components/hr/HREmployeeEditModal";
import { DesignationSearchSelect } from "@/components/hr/DesignationSearchSelect";
import { EmployeeSearchSelect } from "@/components/hr/EmployeeSearchSelect";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

const DEPARTMENTS = ["ops", "hr", "accounts", "finance"] as const;
const EMPLOYEE_ROLES = ["professional", "team_lead", "trainee_project_manager", "project_manager", "engagement_manager"] as const;

type AddStep = "basic" | "personal" | "professional" | "review";

const ADD_STEPS: { id: AddStep; label: string }[] = [
  { id: "basic", label: "Basic Info" },
  { id: "personal", label: "Personal" },
  { id: "professional", label: "Professional" },
  { id: "review", label: "Review" },
];

function generateTempPassword(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "PLS@";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  result += "!";
  return result;
}

export default function HRManageEmployees() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { employees, isLoading, createEmployee, updateEmployee } = useEmployees();
  const { requests: hrRequests, isLoading: hrRequestsLoading, markCompleted } = useHRCredentialRequests();
  const { organization } = useUserOrganization();
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<NonNullable<typeof employees>[0] | null>(null);
  const [activeTab, setActiveTab] = useState("employees");

  // Success dialog state
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{ email: string; password: string; employeeName: string } | null>(null);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPrefilled, setIsPrefilled] = useState(false);

  // View temp password dialog
  const [viewPasswordEmployee, setViewPasswordEmployee] = useState<any>(null);

  // Biometric registration state
  const [biometricEmployee, setBiometricEmployee] = useState<any>(null);
  const [biometricDeviceIndex, setBiometricDeviceIndex] = useState<number | null>(null);
  const [isRegistering, setIsRegistering] = useState(false);

  // Reset Password dialog state
  const [resetPasswordEmployee, setResetPasswordEmployee] = useState<NonNullable<typeof employees>[0] | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  // Add Employee Wizard State
  const [currentStep, setCurrentStep] = useState<AddStep>("basic");
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    employee_code: "",
    department: "" as typeof DEPARTMENTS[number] | "",
    designation: "",
    employee_role: "professional" as typeof EMPLOYEE_ROLES[number],
    line_project_manager_id: "",
    line_engagement_manager_id: "",
    line_director_id: "",
    date_of_birth: "",
    gender: "",
    cnic_number: "",
    primary_mobile: "",
    personal_email: "",
    current_address: "",
    city: "",
    blood_group: "",
    emergency_contact_name: "",
    emergency_contact_number: "",
    father_name: "",
    marital_status: "",
    hire_date: new Date().toISOString().split("T")[0],
    permanent_date: "",
    reporting_office: "",
    reporting_office_location: "",
    employment_status: "permanent",
    office_start_time: "09:00",
    required_working_hours: "8",
    experience_before_pl: "",
    experience_at_pl: "",
  });

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const actionRequiredRequests = hrRequests.filter(r => r.status === "action_required");

  const terminatedCount = employees?.filter((e) => e.status === "terminated").length || 0;
  const resignedCount = employees?.filter((e) => e.status === "resigned").length || 0;

  const handleCompleteRequest = async (requestId: string) => {
    try {
      await markCompleted.mutateAsync(requestId);
      toast({ title: "Request Completed", description: "Employee setup has been completed." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleNext = () => {
    const stepIndex = ADD_STEPS.findIndex(s => s.id === currentStep);
    const errors: Record<string, string> = {};
    
    if (currentStep === "basic") {
      if (!formData.first_name) errors.first_name = "First name is required";
      if (!formData.last_name) errors.last_name = "Last name is required";
      if (!formData.email) errors.email = "Email is required";
      if (!formData.employee_code) errors.employee_code = "Employee code is required";
      if (!formData.department) errors.department = "Department is required";
    }
    if (currentStep === "personal") {
      if (!formData.date_of_birth) errors.date_of_birth = "Date of birth is required";
      if (!formData.gender) errors.gender = "Gender is required";
      if (!formData.primary_mobile) errors.primary_mobile = "Mobile number is required";
      if (!formData.cnic_number) errors.cnic_number = "CNIC number is required";
    }
    
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    if (stepIndex < ADD_STEPS.length - 1) {
      setCurrentStep(ADD_STEPS[stepIndex + 1].id);
    }
  };

  const handleBack = () => {
    const stepIndex = ADD_STEPS.findIndex(s => s.id === currentStep);
    if (stepIndex > 0) {
      setCurrentStep(ADD_STEPS[stepIndex - 1].id);
    }
  };

  const resetForm = () => {
    setFormData({
      first_name: "",
      last_name: "",
      email: "",
      employee_code: "",
      department: "",
      designation: "",
      employee_role: "professional",
      line_project_manager_id: "",
      line_engagement_manager_id: "",
      line_director_id: "",
      date_of_birth: "",
      gender: "",
      cnic_number: "",
      primary_mobile: "",
      personal_email: "",
      current_address: "",
      city: "",
      blood_group: "",
      emergency_contact_name: "",
      emergency_contact_number: "",
      father_name: "",
      marital_status: "",
      hire_date: new Date().toISOString().split("T")[0],
      permanent_date: "",
      reporting_office: "",
      reporting_office_location: "",
      employment_status: "permanent",
      office_start_time: "09:00",
      required_working_hours: "8",
      experience_before_pl: "",
      experience_at_pl: "",
    });
    setCurrentStep("basic");
    setIsPrefilled(false);
  };

  const handleAddEmployee = async () => {
    if (!formData.first_name || !formData.last_name || !formData.email || !formData.employee_code || !formData.department) {
      toast({ title: "Error", description: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    if (!organization?.id) {
      toast({ title: "Error", description: "Organization not found", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);

    try {
      // Step 1: Create employee record
      const employeeResult = await createEmployee.mutateAsync({
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        employee_code: formData.employee_code,
        department: formData.department as typeof DEPARTMENTS[number],
        designation: formData.designation || null,
        employee_role: formData.employee_role,
        hire_date: formData.hire_date || null,
        status: "pending_biometric" as any,
        onboarding_status: "pending",
      });

      const employeeId = employeeResult.id;

      // Step 2: Insert personal info
      const { error: personalError } = await supabase
        .from("employee_personal_info")
        .insert({
          employee_id: employeeId,
          organization_id: organization.id,
          date_of_birth: formData.date_of_birth || null,
          gender: formData.gender || null,
          cnic_number: formData.cnic_number || null,
          primary_mobile: formData.primary_mobile || null,
          personal_email: formData.personal_email || null,
          current_address: formData.current_address || null,
          city: formData.city || null,
          blood_group: formData.blood_group || null,
          emergency_contact_name: formData.emergency_contact_name || null,
          emergency_contact_number: formData.emergency_contact_number || null,
          father_name: formData.father_name || null,
          marital_status: formData.marital_status || null,
        });

      if (personalError) {
        console.error("Personal info error:", personalError);
      }

      // Step 3: Insert professional info
      const { error: professionalError } = await supabase
        .from("employee_professional_info")
        .insert({
          employee_id: employeeId,
          organization_id: organization.id,
          employment_status: formData.employment_status || "permanent",
          permanent_date: formData.permanent_date || null,
          office_start_time: formData.office_start_time || "09:00",
          required_working_hours: parseFloat(formData.required_working_hours) || 8,
          experience_before_pl: formData.experience_before_pl ? parseFloat(formData.experience_before_pl) : null,
          reporting_office: formData.reporting_office || null,
          reporting_office_location: formData.reporting_office_location || null,
          line_project_manager_id: formData.line_project_manager_id || null,
          line_engagement_manager_id: formData.line_engagement_manager_id || null,
          line_director_id: formData.line_director_id || null,
        });

      if (professionalError) {
        console.error("Professional info error:", professionalError);
      }

      toast({ title: "Employee Added", description: `${formData.first_name} ${formData.last_name} has been added as inactive. Activate from Employment Status to create their account.` });
      resetForm();

    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendCredentials = async () => {
    if (!createdCredentials || !organization?.id) return;
    
    setIsSendingEmail(true);
    try {
      const { error } = await supabase.functions.invoke("send-notification", {
        body: {
          type: "employee_credentials",
          organizationId: organization.id,
          data: {
            employeeName: createdCredentials.employeeName,
            employeeEmail: createdCredentials.email,
            tempPassword: createdCredentials.password,
            loginUrl: "https://plspro.lovable.app",
          },
        },
      });

      if (error) throw error;
      toast({ title: "Email Sent", description: `Credentials emailed to ${createdCredentials.email}` });
    } catch (error: any) {
      toast({ title: "Email Failed", description: error.message || "Failed to send email", variant: "destructive" });
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleReinstate = async (emp: any) => {
    try {
      await updateEmployee.mutateAsync({
        id: emp.id,
        status: "active",
        termination_type: null,
        termination_date: null,
        termination_reason: null,
        exit_date: null,
      });
      toast({ title: "Employee Reinstated", description: `${emp.first_name} ${emp.last_name} has been reinstated.` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleResetPassword = async () => {
    if (!resetPasswordEmployee || !resetPassword) return;
    setIsResettingPassword(true);
    try {
      const { data, error } = await supabase.functions.invoke("reset-employee-password", {
        body: { employee_id: resetPasswordEmployee.id, new_password: resetPassword },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast({ title: "Password Reset", description: `Password for ${resetPasswordEmployee.first_name} ${resetPasswordEmployee.last_name} has been reset.` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsResettingPassword(false);
    }
  };

  const currentStepIndex = ADD_STEPS.findIndex(s => s.id === currentStep);

  const filteredEmployees = employees?.filter((emp) => 
    departmentFilter === "all" || emp.department === departmentFilter
  ) || [];

  const activeEmployees = filteredEmployees.filter(e => e.status !== "terminated" && e.status !== "resigned" && (e.status as string) !== "pending_biometric");
  const pendingBiometricEmployees = filteredEmployees.filter(e => !(e as any).biometric_registered);
  const formerEmployees = filteredEmployees.filter(e => e.status === "terminated" || e.status === "resigned");

  const columns = [
    {
      key: "first_name" as const,
      header: "Employee",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <AvatarCell
          name={`${emp.first_name} ${emp.last_name}`}
          subtitle={emp.designation || emp.employee_code}
          avatarUrl={emp.avatar_url}
        />
      ),
    },
    {
      key: "email" as const,
      header: "Email",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <span className="text-muted-foreground">{emp.email}</span>
      ),
    },
    {
      key: "department" as const,
      header: "Department",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <span className="capitalize">{emp.department}</span>
      ),
    },
    {
      key: "status" as const,
      header: "Status",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <StatusBadge 
          status={emp.status === "on_notice_period" ? "On Notice" : emp.status.replace("_", " ")} 
          variant={emp.status === "active" ? "success" : emp.status === "on_leave" ? "warning" : emp.status === "on_notice_period" ? "warning" : "muted"} 
        />
      ),
    },
    {
      key: "actions" as const,
      header: "",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <div className="flex items-center gap-1">
          {(emp as any).temp_password && (
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                setViewPasswordEmployee(emp);
              }}
              className="gap-1 text-muted-foreground hover:text-foreground"
              title="View Temp Password"
            >
              <Info className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              setResetPasswordEmployee(emp);
              setResetPassword(generateTempPassword());
            }}
            className="gap-1 text-muted-foreground hover:text-foreground"
            title="Reset Password"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  const formerColumns = [
    {
      key: "first_name" as const,
      header: "Employee",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <AvatarCell
          name={`${emp.first_name} ${emp.last_name}`}
          subtitle={emp.designation || emp.employee_code}
          avatarUrl={emp.avatar_url}
        />
      ),
    },
    {
      key: "department" as const,
      header: "Department",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <span className="capitalize">{emp.department}</span>
      ),
    },
    {
      key: "status" as const,
      header: "Status",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <StatusBadge 
          status={emp.status === "terminated" ? "Terminated" : "Resigned"} 
          variant="destructive" 
        />
      ),
    },
    {
      key: "termination_date" as const,
      header: "Date",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <span className="text-muted-foreground">
          {(emp as any).termination_date || "-"}
        </span>
      ),
    },
    {
      key: "actions" as const,
      header: "Actions",
      render: (emp: NonNullable<typeof employees>[0]) => (
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => { e.stopPropagation(); handleReinstate(emp); }}
          className="gap-1"
        >
          <RotateCcw className="h-3 w-3" />
          Reinstate
        </Button>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const activeCount = employees?.filter((e) => e.status === "active").length || 0;
  const onLeaveCount = employees?.filter((e) => e.status === "on_leave").length || 0;
  const inactiveCount = employees?.filter((e) => e.status === "inactive").length || 0;
  const onNoticeCount = employees?.filter((e) => (e.status as string) === "on_notice_period").length || 0;
  const pendingBiometricCount = employees?.filter((e) => !(e as any).biometric_registered).length || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Manage Employees</h1>
          <p className="text-muted-foreground">Add employees and manage their records</p>
        </div>
        <Button onClick={() => setShowCredentialsModal(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Request Credentials
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-9 gap-4">
        <CleanStatCard label="Total" value={employees?.length || 0} icon={<Users className="h-5 w-5" />} />
        <CleanStatCard label="Active" value={activeCount} color="success" icon={<UserCheck className="h-5 w-5" />} />
        <CleanStatCard label="Pending Bio" value={pendingBiometricCount} color="warning" icon={<Fingerprint className="h-5 w-5" />} />
        <CleanStatCard label="On Leave" value={onLeaveCount} color="warning" icon={<Clock className="h-5 w-5" />} />
        <CleanStatCard label="On Notice" value={onNoticeCount} color="warning" icon={<Clock className="h-5 w-5" />} />
        <CleanStatCard label="Inactive" value={inactiveCount} color="muted" icon={<UserX className="h-5 w-5" />} />
        <CleanStatCard label="Terminated" value={terminatedCount} color="destructive" icon={<UserMinus className="h-5 w-5" />} />
        <CleanStatCard label="Resigned" value={resignedCount} color="destructive" icon={<UserMinus className="h-5 w-5" />} />
        <CleanStatCard 
          label="Action Required" 
          value={actionRequiredRequests.length} 
          color="destructive" 
          icon={<AlertCircle className="h-5 w-5" />} 
        />
      </div>

      {/* Tabs - Controlled */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="employees">Active Employees</TabsTrigger>
          <TabsTrigger value="add" className="gap-2">
            <UserPlus className="h-4 w-4" />
            Add Employee
          </TabsTrigger>
          <TabsTrigger value="missing-biometrics">
            <Fingerprint className="h-4 w-4 mr-1" />
            Missing Biometrics
            {pendingBiometricCount > 0 && (
              <Badge variant="secondary" className="ml-2">{pendingBiometricCount}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="former">
            Former Employees
            {formerEmployees.length > 0 && (
              <Badge variant="secondary" className="ml-2">{formerEmployees.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="action-required">
            Action Required
            {actionRequiredRequests.length > 0 && (
              <Badge variant="destructive" className="ml-2">{actionRequiredRequests.length}</Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="employees" className="space-y-4 mt-4">
          <div className="flex items-center gap-4">
            <DepartmentFilter value={departmentFilter} onChange={setDepartmentFilter} />
          </div>
          <CleanTable 
            data={activeEmployees} 
            columns={columns} 
            searchable={true} 
            searchKey="first_name"
            onRowClick={(emp) => setSelectedEmployee(emp)}
          />
        </TabsContent>

        <TabsContent value="add" className="space-y-6 mt-4">
          {/* Step Indicator */}
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {ADD_STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <button
                  onClick={() => setCurrentStep(step.id)}
                  className={cn(
                    "flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium transition-colors",
                    currentStepIndex > index
                      ? "bg-primary text-primary-foreground"
                      : currentStepIndex === index
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {currentStepIndex > index ? <Check className="h-4 w-4" /> : index + 1}
                </button>
                <span className={cn(
                  "ml-2 text-sm hidden sm:inline",
                  currentStepIndex >= index ? "text-foreground" : "text-muted-foreground"
                )}>
                  {step.label}
                </span>
                {index < ADD_STEPS.length - 1 && (
                  <div className={cn(
                    "w-12 h-0.5 mx-2",
                    currentStepIndex > index ? "bg-primary" : "bg-muted"
                  )} />
                )}
              </div>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>{ADD_STEPS.find(s => s.id === currentStep)?.label}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {currentStep === "basic" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>First Name <span className="text-destructive">*</span></Label>
                    <Input value={formData.first_name} onChange={(e) => { updateField("first_name", e.target.value); setFormErrors(prev => ({ ...prev, first_name: "" })); }} placeholder="Enter first name" className={formErrors.first_name ? "ring-2 ring-destructive/50" : ""} readOnly={isPrefilled} />
                    {formErrors.first_name && <p className="text-xs text-destructive">{formErrors.first_name}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Last Name <span className="text-destructive">*</span></Label>
                    <Input value={formData.last_name} onChange={(e) => { updateField("last_name", e.target.value); setFormErrors(prev => ({ ...prev, last_name: "" })); }} placeholder="Enter last name" className={formErrors.last_name ? "ring-2 ring-destructive/50" : ""} readOnly={isPrefilled} />
                    {formErrors.last_name && <p className="text-xs text-destructive">{formErrors.last_name}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Email <span className="text-destructive">*</span></Label>
                    <Input type="email" value={formData.email} onChange={(e) => { updateField("email", e.target.value); setFormErrors(prev => ({ ...prev, email: "" })); }} placeholder="Enter email" className={formErrors.email ? "ring-2 ring-destructive/50" : ""} readOnly={isPrefilled} />
                    {formErrors.email && <p className="text-xs text-destructive">{formErrors.email}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Employee Code <span className="text-destructive">*</span></Label>
                    <Input value={formData.employee_code} onChange={(e) => { updateField("employee_code", e.target.value); setFormErrors(prev => ({ ...prev, employee_code: "" })); }} placeholder="e.g., EMP001" className={formErrors.employee_code ? "ring-2 ring-destructive/50" : ""} />
                    {formErrors.employee_code && <p className="text-xs text-destructive">{formErrors.employee_code}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label>Department *</Label>
                    <Select value={formData.department} onValueChange={(v) => updateField("department", v)}>
                      <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                      <SelectContent>
                        {DEPARTMENTS.map(dept => (<SelectItem key={dept} value={dept}>{dept.charAt(0).toUpperCase() + dept.slice(1)}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Designation *</Label>
                    <DesignationSearchSelect
                      value={formData.designation}
                      onChange={(v) => updateField("designation", v)}
                      placeholder="Search designation..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Select value={formData.employee_role} onValueChange={(v) => updateField("employee_role", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {EMPLOYEE_ROLES.map(role => (<SelectItem key={role} value={role}>{role.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Line Project Manager</Label>
                    <EmployeeSearchSelect
                      employees={employees || []}
                      value={formData.line_project_manager_id}
                      onValueChange={(v) => updateField("line_project_manager_id", v)}
                      placeholder="Select Line PM"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Line Engagement Manager</Label>
                    <Select value={formData.line_engagement_manager_id} onValueChange={(v) => updateField("line_engagement_manager_id", v)}>
                      <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
                      <SelectContent>
                        {employees?.filter(e => e.employee_role === "engagement_manager").map(emp => (
                          <SelectItem key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Line Director</Label>
                    <Select value={formData.line_director_id} onValueChange={(v) => updateField("line_director_id", v)}>
                      <SelectTrigger><SelectValue placeholder="Select director" /></SelectTrigger>
                      <SelectContent>
                        {employees?.filter(e => e.designation?.toLowerCase().includes("director")).map(emp => (
                          <SelectItem key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {currentStep === "personal" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Date of Birth <span className="text-destructive">*</span></Label>
                    <Input type="date" value={formData.date_of_birth} onChange={(e) => updateField("date_of_birth", e.target.value)} max={new Date().toISOString().split("T")[0]} />
                  </div>
                  <div className="space-y-2">
                    <Label>Gender <span className="text-destructive">*</span></Label>
                    <Select value={formData.gender} onValueChange={(v) => updateField("gender", v)}>
                      <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Father Name</Label>
                    <Input value={formData.father_name} onChange={(e) => updateField("father_name", e.target.value.replace(/[^a-zA-Z\s]/g, ""))} placeholder="Enter father name" />
                  </div>
                  <div className="space-y-2">
                    <Label>Marital Status</Label>
                    <Select value={formData.marital_status} onValueChange={(v) => updateField("marital_status", v)}>
                      <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="single">Single</SelectItem>
                        <SelectItem value="married">Married</SelectItem>
                        <SelectItem value="divorced">Divorced</SelectItem>
                        <SelectItem value="widowed">Widowed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>CNIC Number <span className="text-destructive">*</span></Label>
                    <Input value={formData.cnic_number} onChange={(e) => {
                      const v = e.target.value.replace(/[^0-9-]/g, "");
                      updateField("cnic_number", v);
                    }} placeholder="e.g., 12345-1234567-1" maxLength={15} />
                  </div>
                  <div className="space-y-2">
                    <Label>Primary Mobile <span className="text-destructive">*</span></Label>
                    <Input value={formData.primary_mobile} onChange={(e) => updateField("primary_mobile", e.target.value.replace(/[^0-9+\- ]/g, ""))} placeholder="e.g., +92 300 1234567" />
                  </div>
                  <div className="space-y-2">
                    <Label>Personal Email</Label>
                    <Input type="email" value={formData.personal_email} onChange={(e) => updateField("personal_email", e.target.value)} placeholder="Enter personal email" />
                  </div>
                  <div className="space-y-2">
                    <Label>Blood Group</Label>
                    <Select value={formData.blood_group} onValueChange={(v) => updateField("blood_group", v)}>
                      <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                      <SelectContent>
                        {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map(bg => (<SelectItem key={bg} value={bg}>{bg}</SelectItem>))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>City</Label>
                    <Input value={formData.city} onChange={(e) => updateField("city", e.target.value.replace(/[^a-zA-Z\s]/g, ""))} placeholder="Enter city" />
                  </div>
                  <div className="space-y-2">
                    <Label>Emergency Contact Name</Label>
                    <Input value={formData.emergency_contact_name} onChange={(e) => updateField("emergency_contact_name", e.target.value)} placeholder="Enter emergency contact name" />
                  </div>
                  <div className="space-y-2">
                    <Label>Emergency Contact Number</Label>
                    <Input value={formData.emergency_contact_number} onChange={(e) => updateField("emergency_contact_number", e.target.value.replace(/[^0-9+\- ]/g, ""))} placeholder="Enter emergency contact number" />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label>Current Address</Label>
                    <Textarea value={formData.current_address} onChange={(e) => updateField("current_address", e.target.value)} placeholder="Enter current address" />
                  </div>
                </div>
              )}

              {currentStep === "professional" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Joining Date (Hire Date) <span className="text-destructive">*</span></Label>
                    <Input type="date" value={formData.hire_date} onChange={(e) => updateField("hire_date", e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Employment Status</Label>
                    <Select value={formData.employment_status} onValueChange={(v) => updateField("employment_status", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="permanent">Permanent</SelectItem>
                        <SelectItem value="probation">Probation</SelectItem>
                        <SelectItem value="contract">Contract</SelectItem>
                        <SelectItem value="intern">Intern</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Permanent Date</Label>
                    <Input type="date" value={formData.permanent_date} onChange={(e) => updateField("permanent_date", e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Experience Before PL (years)</Label>
                    <Input type="number" step="0.5" min="0" value={formData.experience_before_pl} onChange={(e) => updateField("experience_before_pl", e.target.value)} placeholder="e.g., 2.5" />
                  </div>
                  <div className="space-y-2">
                    <Label>Reporting Office</Label>
                    <Input value={formData.reporting_office} onChange={(e) => updateField("reporting_office", e.target.value)} placeholder="e.g., Head Office" />
                  </div>
                  <div className="space-y-2">
                    <Label>Reporting Office Location</Label>
                    <Input value={formData.reporting_office_location} onChange={(e) => updateField("reporting_office_location", e.target.value)} placeholder="e.g., Lahore, Pakistan" />
                  </div>
                  <div className="space-y-2">
                    <Label>Office Start Time</Label>
                    <Input type="time" value={formData.office_start_time} onChange={(e) => updateField("office_start_time", e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Working Hours (per day)</Label>
                    <Input type="number" min="0" max="24" value={formData.required_working_hours} onChange={(e) => updateField("required_working_hours", e.target.value)} placeholder="e.g., 8" />
                  </div>
                </div>
              )}

              {currentStep === "review" && (
                <div className="space-y-6">
                  <div>
                    <h4 className="font-medium mb-2 text-primary">Basic Information</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm bg-muted/50 p-4 rounded-lg">
                      <div className="text-muted-foreground">Name:</div><div>{formData.first_name} {formData.last_name}</div>
                      <div className="text-muted-foreground">Email:</div><div>{formData.email}</div>
                      <div className="text-muted-foreground">Employee Code:</div><div>{formData.employee_code}</div>
                      <div className="text-muted-foreground">Department:</div><div className="capitalize">{formData.department}</div>
                      <div className="text-muted-foreground">Designation:</div><div>{formData.designation || "-"}</div>
                      <div className="text-muted-foreground">Role:</div><div className="capitalize">{formData.employee_role.replace("_", " ")}</div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2 text-primary">Personal Information</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm bg-muted/50 p-4 rounded-lg">
                      <div className="text-muted-foreground">Date of Birth:</div><div>{formData.date_of_birth || "-"}</div>
                      <div className="text-muted-foreground">Gender:</div><div className="capitalize">{formData.gender || "-"}</div>
                      <div className="text-muted-foreground">Father's Name:</div><div>{formData.father_name || "-"}</div>
                      <div className="text-muted-foreground">CNIC:</div><div>{formData.cnic_number || "-"}</div>
                      <div className="text-muted-foreground">Mobile:</div><div>{formData.primary_mobile || "-"}</div>
                      <div className="text-muted-foreground">City:</div><div>{formData.city || "-"}</div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2 text-primary">Professional Information</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm bg-muted/50 p-4 rounded-lg">
                      <div className="text-muted-foreground">Hire Date:</div><div>{formData.hire_date}</div>
                      <div className="text-muted-foreground">Employment Status:</div><div className="capitalize">{formData.employment_status}</div>
                      <div className="text-muted-foreground">Office Start Time:</div><div>{formData.office_start_time}</div>
                      <div className="text-muted-foreground">Working Hours:</div><div>{formData.required_working_hours} hours</div>
                    </div>
                  </div>

                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Employee will be added as <strong>Inactive</strong>. To create their login account, activate them from the Employment Status page.
                    </AlertDescription>
                  </Alert>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={handleBack} disabled={currentStepIndex === 0} className="gap-2">
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                {currentStepIndex < ADD_STEPS.length - 1 ? (
                  <Button onClick={handleNext} className="gap-2">
                    Next <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={handleAddEmployee} disabled={isSubmitting} className="gap-2">
                    <Plus className="h-4 w-4" />
                    {isSubmitting ? "Adding..." : "Add Employee"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="missing-biometrics" className="space-y-4 mt-4">
          <CleanTable
            data={pendingBiometricEmployees}
            columns={[
              {
                key: "first_name" as const,
                header: "Employee",
                render: (emp: any) => (
                  <AvatarCell
                    name={`${emp.first_name} ${emp.last_name}`}
                    subtitle={emp.employee_code}
                    avatarUrl={emp.avatar_url}
                  />
                ),
              },
              {
                key: "department" as const,
                header: "Department",
                render: (emp: any) => <span className="capitalize">{emp.department}</span>,
              },
              {
                key: "biometric_id" as const,
                header: "Biometric ID",
                render: (emp: any) => <Badge variant="outline">{emp.biometric_id || "—"}</Badge>,
              },
              {
                key: "biometric_registered" as const,
                header: "Registered",
                render: (emp: any) => (
                  <StatusBadge
                    status={(emp as any).biometric_registered ? "Registered" : "Not Registered"}
                    variant={(emp as any).biometric_registered ? "success" : "destructive"}
                  />
                ),
              },
              {
                key: "actions" as const,
                header: "Actions",
                render: (emp: any) => (
                  <Button
                    size="sm"
                    variant={(emp as any).biometric_registered ? "outline" : "default"}
                    onClick={(e) => { e.stopPropagation(); setBiometricEmployee(emp); }}
                    disabled={(emp as any).biometric_registered}
                    className="gap-1"
                  >
                    <Fingerprint className="h-3.5 w-3.5" />
                    {(emp as any).biometric_registered ? "Done" : "Register"}
                  </Button>
                ),
              },
            ]}
            searchable
            searchKey="first_name"
            searchPlaceholder="Search pending employees..."
            emptyMessage="No employees pending biometric registration"
          />
        </TabsContent>

        <TabsContent value="former" className="space-y-4 mt-4">
          <div className="flex items-center gap-4">
            <DepartmentFilter value={departmentFilter} onChange={setDepartmentFilter} />
          </div>

          {formerEmployees.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No terminated or resigned employees
            </div>
          ) : (
            <CleanTable 
              data={formerEmployees} 
              columns={formerColumns} 
              searchable={true} 
              searchKey="first_name"
            />
          )}
        </TabsContent>

        <TabsContent value="action-required" className="mt-4">
          {hrRequestsLoading ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : actionRequiredRequests.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              No action required requests
            </div>
          ) : (
            <div className="space-y-3">
              {actionRequiredRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-3 bg-card"
                >
                  <div>
                    <div className="font-medium">{request.employee_name}</div>
                    <div className="text-sm text-muted-foreground">
                      {request.designation} • Manager: {request.manager_name}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline">Email: {request.provided_email}</Badge>
                      <Badge variant="outline">Password: {request.provided_password}</Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const nameParts = request.employee_name.split(" ");
                        updateField("first_name", nameParts[0] || "");
                        updateField("last_name", nameParts.slice(1).join(" ") || "");
                        updateField("email", request.provided_email || "");
                        updateField("designation", request.designation || "");
                        setIsPrefilled(true);
                        setActiveTab("add");
                        toast({ title: "Form Pre-filled", description: `Employee details from ${request.employee_name} have been loaded into the Add Employee form.` });
                      }}
                    >
                      <UserPlus className="h-4 w-4 mr-1" />
                      Use & Add
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleCompleteRequest(request.id)}
                      disabled={markCompleted.isPending}
                    >
                      Mark Completed
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Request Credentials Modal */}
      <RequestCredentialsModal
        open={showCredentialsModal}
        onOpenChange={setShowCredentialsModal}
      />

      {/* HR Employee Edit Modal */}
      <HREmployeeEditModal
        open={!!selectedEmployee}
        onOpenChange={(open) => !open && setSelectedEmployee(null)}
        employee={selectedEmployee}
      />

      {/* Success Dialog with Credentials */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-primary">
              <Check className="h-5 w-5" />
              Employee Added Successfully
            </DialogTitle>
            <DialogDescription>
              {createdCredentials?.employeeName} has been added. Here are their login credentials:
            </DialogDescription>
          </DialogHeader>
          {createdCredentials && (
            <div className="space-y-4">
              <div className="bg-muted/50 p-4 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-mono font-medium">{createdCredentials.email}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      navigator.clipboard.writeText(createdCredentials.email);
                      toast({ title: "Copied", description: "Email copied to clipboard" });
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Temporary Password</p>
                    <p className="font-mono font-medium">{createdCredentials.password}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      navigator.clipboard.writeText(createdCredentials.password);
                      toast({ title: "Copied", description: "Password copied to clipboard" });
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  The employee should change their password after their first login.
                </AlertDescription>
              </Alert>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowSuccessDialog(false)}>
              Close
            </Button>
            <Button
              onClick={handleSendCredentials}
              disabled={isSendingEmail}
              className="gap-2"
            >
              <Mail className="h-4 w-4" />
              {isSendingEmail ? "Sending..." : "Email Credentials"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetPasswordEmployee} onOpenChange={(open) => !open && setResetPasswordEmployee(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Employee Password</DialogTitle>
            <DialogDescription>
              Set a new password for {resetPasswordEmployee?.first_name} {resetPasswordEmployee?.last_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>New Password</Label>
              <div className="flex gap-2">
                <Input
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  placeholder="Enter new password"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setResetPassword(generateTempPassword())}
                  className="shrink-0"
                >
                  Generate
                </Button>
              </div>
            </div>
            <div className="flex items-center justify-between bg-muted/50 p-3 rounded-lg">
              <span className="font-mono text-sm">{resetPassword}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  navigator.clipboard.writeText(resetPassword);
                  toast({ title: "Copied", description: "Password copied to clipboard" });
                }}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetPasswordEmployee(null)}>Cancel</Button>
            <Button onClick={handleResetPassword} disabled={isResettingPassword || !resetPassword}>
              {isResettingPassword ? "Resetting..." : "Reset Password"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Temp Password Dialog */}
      <Dialog open={!!viewPasswordEmployee} onOpenChange={(open) => !open && setViewPasswordEmployee(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Employee Credentials</DialogTitle>
            <DialogDescription>
              Temporary password for {viewPasswordEmployee?.first_name} {viewPasswordEmployee?.last_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="bg-muted/50 p-4 rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-mono font-medium">{viewPasswordEmployee?.email}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard.writeText(viewPasswordEmployee?.email || ""); toast({ title: "Copied" }); }}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Temporary Password</p>
                  <p className="font-mono font-medium">{(viewPasswordEmployee as any)?.temp_password}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard.writeText((viewPasswordEmployee as any)?.temp_password || ""); toast({ title: "Copied" }); }}>
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setViewPasswordEmployee(null)}>Close</Button>
            <Button
              onClick={async () => {
                if (!viewPasswordEmployee || !organization?.id) return;
                setIsSendingEmail(true);
                try {
                  await supabase.functions.invoke("send-notification", {
                    body: {
                      type: "employee_credentials",
                      organizationId: organization.id,
                      data: {
                        employeeName: `${viewPasswordEmployee.first_name} ${viewPasswordEmployee.last_name}`,
                        employeeEmail: viewPasswordEmployee.email,
                        tempPassword: (viewPasswordEmployee as any).temp_password,
                        loginUrl: "https://plspro.lovable.app",
                      },
                    },
                  });
                  toast({ title: "Email Sent", description: `Credentials emailed to ${viewPasswordEmployee.email}` });
                } catch (err: any) {
                  toast({ title: "Email Failed", description: err.message, variant: "destructive" });
                } finally {
                  setIsSendingEmail(false);
                }
              }}
              disabled={isSendingEmail}
              className="gap-2"
            >
              <Mail className="h-4 w-4" />
              {isSendingEmail ? "Sending..." : "Email Credentials"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Biometric Device Selection Dialog */}
      <Dialog open={!!biometricEmployee} onOpenChange={(open) => { if (!open) { setBiometricEmployee(null); setBiometricDeviceIndex(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Fingerprint className="h-5 w-5 text-primary" />
              Register Biometric
            </DialogTitle>
            <DialogDescription>
              {biometricEmployee && `Register ${biometricEmployee.first_name} ${biometricEmployee.last_name} (Bio ID: ${biometricEmployee.biometric_id}) on a biometric device. The device will enter enrollment mode for ~40 seconds.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Select Device</Label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { index: 0, name: "PL-One" },
                { index: 1, name: "Basement" },
                { index: 2, name: "Ground Floor" },
                { index: 3, name: "HR" },
              ].map((device) => (
                <Button
                  key={device.index}
                  variant={biometricDeviceIndex === device.index ? "default" : "outline"}
                  className="h-16 flex-col gap-1"
                  onClick={() => setBiometricDeviceIndex(device.index)}
                  disabled={isRegistering}
                >
                  <Fingerprint className="h-5 w-5" />
                  <span className="text-xs">{device.name}</span>
                </Button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setBiometricEmployee(null); setBiometricDeviceIndex(null); }} disabled={isRegistering}>
              Cancel
            </Button>
            <Button
              disabled={biometricDeviceIndex === null || isRegistering}
              onClick={async () => {
                if (!biometricEmployee || biometricDeviceIndex === null) return;
                setIsRegistering(true);
                try {
                  const { data, error } = await supabase.functions.invoke("register-biometric-user", {
                    body: { employee_id: biometricEmployee.id, device_index: biometricDeviceIndex },
                  });
                  if (error) throw error;
                  if (data?.error) throw new Error(data.error);
                  toast({ title: "Biometric Registered", description: `${biometricEmployee.first_name} ${biometricEmployee.last_name} registered successfully.` });
                  queryClient.invalidateQueries({ queryKey: ["employees"] });
                  setBiometricEmployee(null);
                  setBiometricDeviceIndex(null);
                } catch (err: any) {
                  toast({ title: "Registration Failed", description: err.message || "Device registration failed", variant: "destructive" });
                } finally {
                  setIsRegistering(false);
                }
              }}
            >
              {isRegistering ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Registering... (place finger on device)
                </>
              ) : (
                "Start Registration"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
