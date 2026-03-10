import { useState, useEffect } from "react";
import { UserPlus, ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useEmployees } from "@/hooks/useEmployees";
import { useDesignations, DEFAULT_DESIGNATIONS } from "@/hooks/useDesignations";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Step = "basic" | "personal" | "professional" | "review";

const STEPS: { id: Step; label: string }[] = [
  { id: "basic", label: "Basic Info" },
  { id: "personal", label: "Personal" },
  { id: "professional", label: "Professional" },
  { id: "review", label: "Review" },
];

const DEPARTMENTS = ["ops", "hr", "accounts", "finance"] as const;
const EMPLOYEE_ROLES = ["professional", "team_lead", "project_manager", "engagement_manager"] as const;

export default function OpsAddEmployee() {
  const [currentStep, setCurrentStep] = useState<Step>("basic");
  const { createEmployee } = useEmployees();
  const { designations, isLoading: designationsLoading, seedDefaultDesignations } = useDesignations();

  // Seed designations if none exist
  useEffect(() => {
    if (!designationsLoading && designations.length === 0) {
      seedDefaultDesignations.mutate();
    }
  }, [designationsLoading, designations.length, seedDefaultDesignations]);

  const [formData, setFormData] = useState({
    // Basic Info
    first_name: "",
    last_name: "",
    email: "",
    employee_code: "",
    department: "" as typeof DEPARTMENTS[number] | "",
    designation: "",
    employee_role: "professional" as typeof EMPLOYEE_ROLES[number],
    
    // Personal Info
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
    
    // Professional Info
    hire_date: new Date().toISOString().split("T")[0],
    reporting_office: "",
    employment_status: "permanent",
    office_start_time: "09:00",
    required_working_hours: "8",
  });

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    const stepIndex = STEPS.findIndex(s => s.id === currentStep);
    if (stepIndex < STEPS.length - 1) {
      setCurrentStep(STEPS[stepIndex + 1].id);
    }
  };

  const handleBack = () => {
    const stepIndex = STEPS.findIndex(s => s.id === currentStep);
    if (stepIndex > 0) {
      setCurrentStep(STEPS[stepIndex - 1].id);
    }
  };

  const handleSubmit = async () => {
    if (!formData.first_name || !formData.last_name || !formData.email || !formData.employee_code || !formData.department) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      // Step 1: Create the employee record
      const employee = await createEmployee.mutateAsync({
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

      // Step 2: Save personal info to employee_personal_info table
      const hasPersonalInfo = formData.date_of_birth || formData.gender || formData.cnic_number || 
                              formData.primary_mobile || formData.personal_email || formData.current_address ||
                              formData.city || formData.blood_group || formData.emergency_contact_name || 
                              formData.emergency_contact_number;
      
      if (hasPersonalInfo && employee?.id) {
        const { error: personalInfoError } = await supabase
          .from("employee_personal_info")
          .insert({
            employee_id: employee.id,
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
          });

        if (personalInfoError) {
          console.error("Failed to save personal info:", personalInfoError);
          toast.error("Employee created but personal info failed to save: " + personalInfoError.message);
        }
      }

      toast.success("Employee added successfully!");
      setFormData({
        first_name: "",
        last_name: "",
        email: "",
        employee_code: "",
        department: "",
        designation: "",
        employee_role: "professional",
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
        hire_date: new Date().toISOString().split("T")[0],
        reporting_office: "",
        employment_status: "permanent",
        office_start_time: "09:00",
        required_working_hours: "8",
      });
      setCurrentStep("basic");
    } catch (error) {
      console.error("Failed to add employee:", error);
      toast.error("Failed to add employee");
    }
  };

  const currentStepIndex = STEPS.findIndex(s => s.id === currentStep);

  return (
    <DepartmentPage
      title="Add Employee"
      description="Add new employees to the organization"
      icon={UserPlus}
      department="ops"
    >
      <div className="space-y-6">
        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2">
          {STEPS.map((step, index) => (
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
              {index < STEPS.length - 1 && (
                <div className={cn(
                  "w-12 h-0.5 mx-2",
                  currentStepIndex > index ? "bg-primary" : "bg-muted"
                )} />
              )}
            </div>
          ))}
        </div>

        {/* Form Steps */}
        <Card>
          <CardHeader>
            <CardTitle>{STEPS.find(s => s.id === currentStep)?.label}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {currentStep === "basic" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name *</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => updateField("first_name", e.target.value)}
                    placeholder="Enter first name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name *</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => updateField("last_name", e.target.value)}
                    placeholder="Enter last name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="Enter email address"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employee_code">Employee Code *</Label>
                  <Input
                    id="employee_code"
                    value={formData.employee_code}
                    onChange={(e) => updateField("employee_code", e.target.value)}
                    placeholder="e.g., EMP001"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department *</Label>
                  <Select value={formData.department} onValueChange={(v) => updateField("department", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {DEPARTMENTS.map(dept => (
                        <SelectItem key={dept} value={dept}>
                          {dept.charAt(0).toUpperCase() + dept.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="designation">Designation</Label>
                  {designationsLoading ? (
                    <div className="flex items-center h-10 px-3 border rounded-md">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    <Select value={formData.designation || "none"} onValueChange={(v) => updateField("designation", v === "none" ? "" : v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select designation" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Select Designation</SelectItem>
                        {(designations.length > 0 ? designations.map(d => d.name) : DEFAULT_DESIGNATIONS).map(name => (
                          <SelectItem key={name} value={name}>
                            {name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employee_role">Role</Label>
                  <Select value={formData.employee_role} onValueChange={(v) => updateField("employee_role", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {EMPLOYEE_ROLES.map(role => (
                        <SelectItem key={role} value={role}>
                          {role.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {currentStep === "personal" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date_of_birth">Date of Birth</Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={formData.date_of_birth}
                    onChange={(e) => updateField("date_of_birth", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={formData.gender || "none"} onValueChange={(v) => updateField("gender", v === "none" ? "" : v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Select Gender</SelectItem>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cnic_number">CNIC Number</Label>
                  <Input
                    id="cnic_number"
                    value={formData.cnic_number}
                    onChange={(e) => updateField("cnic_number", e.target.value)}
                    placeholder="e.g., 12345-1234567-1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="primary_mobile">Primary Mobile</Label>
                  <Input
                    id="primary_mobile"
                    value={formData.primary_mobile}
                    onChange={(e) => updateField("primary_mobile", e.target.value)}
                    placeholder="e.g., +92 300 1234567"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="personal_email">Personal Email</Label>
                  <Input
                    id="personal_email"
                    type="email"
                    value={formData.personal_email}
                    onChange={(e) => updateField("personal_email", e.target.value)}
                    placeholder="Enter personal email"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="blood_group">Blood Group</Label>
                  <Select value={formData.blood_group || "none"} onValueChange={(v) => updateField("blood_group", v === "none" ? "" : v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select blood group" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Select Blood Group</SelectItem>
                      {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map(bg => (
                        <SelectItem key={bg} value={bg}>{bg}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="current_address">Current Address</Label>
                  <Textarea
                    id="current_address"
                    value={formData.current_address}
                    onChange={(e) => updateField("current_address", e.target.value)}
                    placeholder="Enter current address"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={formData.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    placeholder="Enter city"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact_name">Emergency Contact Name</Label>
                  <Input
                    id="emergency_contact_name"
                    value={formData.emergency_contact_name}
                    onChange={(e) => updateField("emergency_contact_name", e.target.value)}
                    placeholder="Enter emergency contact name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact_number">Emergency Contact Number</Label>
                  <Input
                    id="emergency_contact_number"
                    value={formData.emergency_contact_number}
                    onChange={(e) => updateField("emergency_contact_number", e.target.value)}
                    placeholder="Enter emergency contact number"
                  />
                </div>
              </div>
            )}

            {currentStep === "professional" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="hire_date">Hire Date</Label>
                  <Input
                    id="hire_date"
                    type="date"
                    value={formData.hire_date}
                    onChange={(e) => updateField("hire_date", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reporting_office">Reporting Office</Label>
                  <Input
                    id="reporting_office"
                    value={formData.reporting_office}
                    onChange={(e) => updateField("reporting_office", e.target.value)}
                    placeholder="e.g., Head Office"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employment_status">Employment Status</Label>
                  <Select value={formData.employment_status} onValueChange={(v) => updateField("employment_status", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="permanent">Permanent</SelectItem>
                      <SelectItem value="probation">Probation</SelectItem>
                      <SelectItem value="contract">Contract</SelectItem>
                      <SelectItem value="intern">Intern</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="office_start_time">Office Start Time</Label>
                  <Input
                    id="office_start_time"
                    type="time"
                    value={formData.office_start_time}
                    onChange={(e) => updateField("office_start_time", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="required_working_hours">Required Working Hours</Label>
                  <Input
                    id="required_working_hours"
                    type="number"
                    value={formData.required_working_hours}
                    onChange={(e) => updateField("required_working_hours", e.target.value)}
                    placeholder="e.g., 8"
                  />
                </div>
              </div>
            )}

            {currentStep === "review" && (
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium mb-2">Basic Information</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="text-muted-foreground">Name:</div>
                    <div>{formData.first_name} {formData.last_name}</div>
                    <div className="text-muted-foreground">Email:</div>
                    <div>{formData.email}</div>
                    <div className="text-muted-foreground">Employee Code:</div>
                    <div>{formData.employee_code}</div>
                    <div className="text-muted-foreground">Department:</div>
                    <div>{formData.department}</div>
                    <div className="text-muted-foreground">Designation:</div>
                    <div>{formData.designation || "-"}</div>
                    <div className="text-muted-foreground">Role:</div>
                    <div>{formData.employee_role.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}</div>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Personal Information</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="text-muted-foreground">Date of Birth:</div>
                    <div>{formData.date_of_birth || "-"}</div>
                    <div className="text-muted-foreground">Gender:</div>
                    <div>{formData.gender || "-"}</div>
                    <div className="text-muted-foreground">CNIC:</div>
                    <div>{formData.cnic_number || "-"}</div>
                    <div className="text-muted-foreground">Mobile:</div>
                    <div>{formData.primary_mobile || "-"}</div>
                    <div className="text-muted-foreground">City:</div>
                    <div>{formData.city || "-"}</div>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Professional Information</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="text-muted-foreground">Hire Date:</div>
                    <div>{formData.hire_date || "-"}</div>
                    <div className="text-muted-foreground">Employment Status:</div>
                    <div>{formData.employment_status}</div>
                    <div className="text-muted-foreground">Reporting Office:</div>
                    <div>{formData.reporting_office || "-"}</div>
                    <div className="text-muted-foreground">Office Start Time:</div>
                    <div>{formData.office_start_time || "-"}</div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Navigation Buttons */}
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStepIndex === 0}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          {currentStep === "review" ? (
            <Button onClick={handleSubmit} disabled={createEmployee.isPending}>
              <Check className="h-4 w-4 mr-2" />
              {createEmployee.isPending ? "Adding..." : "Add Employee"}
            </Button>
          ) : (
            <Button onClick={handleNext}>
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </DepartmentPage>
  );
}
