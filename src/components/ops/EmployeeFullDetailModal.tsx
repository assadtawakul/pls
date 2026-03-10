import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { useEmployeeProfile } from "@/hooks/useEmployeeProfile";
import { useEmployeeDocuments } from "@/hooks/useEmployeeDocuments";
import { format } from "date-fns";

interface EmployeeFullDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    employee_code: string;
    designation?: string | null;
    department: string;
    status: string;
    avatar_url?: string | null;
    hire_date?: string | null;
    employee_role?: string | null;
  } | null;
}

export function EmployeeFullDetailModal({ open, onOpenChange, employee }: EmployeeFullDetailModalProps) {
  const { personalInfo, professionalInfo, careerHistory, education, perks, isLoading } = useEmployeeProfile(employee?.id);
  const { documents, isLoading: docsLoading } = useEmployeeDocuments(employee?.id);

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={employee.avatar_url || ""} />
              <AvatarFallback className="text-lg">
                {employee.first_name?.[0]}{employee.last_name?.[0]}
              </AvatarFallback>
            </Avatar>
            <div>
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
                <InfoItem label="Email" value={employee.email} />
                <InfoItem label="Employee Code" value={employee.employee_code} />
                <InfoItem label="Date of Birth" value={formatDate(personalInfo?.date_of_birth)} />
                <InfoItem label="Gender" value={personalInfo?.gender} />
                <InfoItem label="Father's Name" value={personalInfo?.father_name} />
                <InfoItem label="Marital Status" value={personalInfo?.marital_status} />
                <InfoItem label="CNIC" value={personalInfo?.cnic_number} />
                <InfoItem label="Primary Mobile" value={personalInfo?.primary_mobile} />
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
                <InfoItem label="Hire Date" value={formatDate(employee.hire_date)} />
                <InfoItem label="Role" value={employee.employee_role?.split("_").map(w => w[0].toUpperCase() + w.slice(1)).join(" ")} />
                <InfoItem label="Department" value={employee.department} />
                <InfoItem label="Designation" value={employee.designation} />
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
      </DialogContent>
    </Dialog>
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
