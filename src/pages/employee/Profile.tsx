import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, User, Briefcase, GraduationCap, FileText, History, Gift, Calendar, Package } from "lucide-react";
import { useEmployeeProfile } from "@/hooks/useEmployeeProfile";
import { useEmployeeDocuments } from "@/hooks/useEmployeeDocuments";
import { useChangeRequests } from "@/hooks/useChangeRequests";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useEmployeeLeaveQuota } from "@/hooks/useEmployeeLeaveQuota";
import { BambooProfileHeader } from "@/components/employee/BambooProfileHeader";
import { PersonalInfoTab } from "@/components/employee/PersonalInfoTab";
import { ProfessionalInfoTab } from "@/components/employee/ProfessionalInfoTab";
import { EducationTab } from "@/components/employee/EducationTab";
import { DocumentsTab } from "@/components/employee/DocumentsTab";
import { CareerHistoryTab } from "@/components/employee/CareerHistoryTab";
import { PerksTab } from "@/components/employee/PerksTab";
import { ChangeRequestModal } from "@/components/employee/ChangeRequestModal";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";

export default function EmployeeProfile() {
  const { toast } = useToast();
  const [showChangeRequest, setShowChangeRequest] = useState(false);

  // Get the current logged-in employee
  const { employee: currentEmployee, isLoading: currentEmployeeLoading } = useCurrentEmployee();
  const employeeId = currentEmployee?.id;

  const {
    employee,
    personalInfo,
    professionalInfo,
    education,
    perks,
    careerHistory,
    isLoading: profileLoading,
  } = useEmployeeProfile(employeeId || "");

  const { documents, documentTypes } = useEmployeeDocuments(employeeId || "");
  const { createRequest } = useChangeRequests(employeeId || "");
  const { total, used, remaining, isLoading: leaveLoading } = useEmployeeLeaveQuota();

  const isLoading = currentEmployeeLoading || profileLoading || leaveLoading;

  const handleChangeRequest = async (data: any) => {
    await createRequest.mutateAsync(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Show placeholder if no employee data
  if (!employee) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Profile & Settings</h1>
          <p className="text-muted-foreground">Your employee profile is maintained by HR</p>
        </div>

        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground border rounded-lg bg-muted/20">
          <User className="h-16 w-16 mb-4 opacity-30" />
          <p className="text-lg font-medium">Profile Not Found</p>
          <p className="text-sm">Please contact HR to set up your employee profile</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* BambooHR Style Profile Header */}
      <BambooProfileHeader
        firstName={employee.first_name}
        lastName={employee.last_name}
        designation={employee.designation}
        department={employee.department}
        hireDate={employee.hire_date}
        avatarUrl={employee.avatar_url || undefined}
        email={employee.email}
        phone={personalInfo?.primary_mobile || undefined}
        location={personalInfo?.city || undefined}
        employeeCode={employee.employee_code}
        status={employee.status}
        onRequestChange={() => setShowChangeRequest(true)}
        readOnly={true}
      />

      {/* Quick Stats Row */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary/10">
                <Calendar className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{total.annual}</p>
                <p className="text-sm text-muted-foreground">Annual Leaves</p>
              </div>
            </div>
            <Progress value={total.annual > 0 ? (used.annual / total.annual) * 100 : 0} className="h-1.5 mt-3" />
            <p className="text-xs text-muted-foreground mt-1">
              {used.annual} used, {remaining.annual} remaining
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <Gift className="h-5 w-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{perks ? Object.values(perks).filter(Boolean).length : 0}</p>
                <p className="text-sm text-muted-foreground">Active Perks</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <FileText className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{documents?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Documents</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Package className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">2</p>
                <p className="text-sm text-muted-foreground">Assets Assigned</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabbed Content */}
      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="flex flex-wrap w-full justify-start gap-1">
          <TabsTrigger value="personal" className="gap-2">
            <User className="h-4 w-4 hidden sm:block" />
            Personal
          </TabsTrigger>
          <TabsTrigger value="professional" className="gap-2">
            <Briefcase className="h-4 w-4 hidden sm:block" />
            Professional
          </TabsTrigger>
          <TabsTrigger value="education" className="gap-2">
            <GraduationCap className="h-4 w-4 hidden sm:block" />
            Education
          </TabsTrigger>
          <TabsTrigger value="documents" className="gap-2">
            <FileText className="h-4 w-4 hidden sm:block" />
            Documents
          </TabsTrigger>
          <TabsTrigger value="career" className="gap-2">
            <History className="h-4 w-4 hidden sm:block" />
            Career
          </TabsTrigger>
          <TabsTrigger value="perks" className="gap-2">
            <Gift className="h-4 w-4 hidden sm:block" />
            Perks
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personal">
          <PersonalInfoTab 
            data={personalInfo} 
            email={employee.email} 
            employeeId={employee.id}
            employeeName={`${employee.first_name} ${employee.last_name}`}
            isOwnProfile={true}
          />
        </TabsContent>

        <TabsContent value="professional">
          <ProfessionalInfoTab data={professionalInfo} employee={employee} />
        </TabsContent>

        <TabsContent value="education">
          <EducationTab data={education} />
        </TabsContent>

        <TabsContent value="documents">
          <DocumentsTab documents={documents} documentTypes={documentTypes} />
        </TabsContent>

        <TabsContent value="career">
          <CareerHistoryTab data={careerHistory} />
        </TabsContent>

        <TabsContent value="perks">
          <PerksTab data={perks} />
        </TabsContent>
      </Tabs>

      {/* Change Request Modal */}
      <ChangeRequestModal
        open={showChangeRequest}
        onOpenChange={setShowChangeRequest}
        employeeId={employeeId}
        onSubmit={handleChangeRequest}
      />
    </div>
  );
}
