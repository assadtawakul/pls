import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Building2, Briefcase, UserCircle, Clock, Calendar, 
  MapPin, Timer, AlertCircle, Users, Fingerprint
} from "lucide-react";
import { format } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

type ProfessionalInfo = Database["public"]["Tables"]["employee_professional_info"]["Row"];
type Employee = Database["public"]["Tables"]["employees"]["Row"];

interface ProfessionalInfoTabProps {
  data: ProfessionalInfo | null;
  employee: Employee | null;
  managers?: {
    lineProjectManager?: string;
    lineEngagementManager?: string;
    lineDirector?: string;
  };
}

function InfoField({ 
  label, 
  value, 
  icon: Icon,
}: { 
  label: string; 
  value: string | number | null | undefined; 
  icon?: any;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
      </div>
      <p className="text-sm font-medium text-foreground pl-6">
        {value ?? <span className="text-muted-foreground italic">Not provided</span>}
      </p>
    </div>
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <h3 className="text-sm font-semibold text-foreground mb-4 uppercase tracking-wide">
          {title}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {children}
        </div>
      </CardContent>
    </Card>
  );
}

export function ProfessionalInfoTab({ data, employee, managers }: ProfessionalInfoTabProps) {
  if (!employee) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="h-12 w-12 mb-4 opacity-50" />
        <p>No professional information available</p>
      </div>
    );
  }

  const totalExperience = (data?.experience_at_pl || 0) + (data?.experience_before_pl || 0);

  return (
    <div className="space-y-6">
      {/* Position Information */}
      <SectionCard title="Position Information">
        <InfoField 
          label="Biometric ID" 
          value={employee.biometric_id} 
          icon={Fingerprint} 
        />
        <InfoField 
          label="Department" 
          value={employee.department?.toUpperCase()} 
          icon={Building2} 
        />
        <InfoField label="Designation" value={employee.designation} icon={Briefcase} />
        <InfoField label="Employee Code" value={employee.employee_code} icon={UserCircle} />
        <InfoField 
          label="Employee Role" 
          value={employee.employee_role?.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())} 
          icon={Users} 
        />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <UserCircle className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Status
            </span>
          </div>
          <div className="pl-6">
            <Badge 
              variant={employee.status === "active" ? "default" : "secondary"}
              className={employee.status === "active" ? "bg-success text-success-foreground" : ""}
            >
              {employee.status?.toUpperCase()}
            </Badge>
          </div>
        </div>
      </SectionCard>

      {/* Reporting Structure */}
      <SectionCard title="Reporting Structure">
        <InfoField 
          label="Line Project Manager" 
          value={managers?.lineProjectManager || "Not Assigned"} 
          icon={Users} 
        />
        <InfoField 
          label="Line Engagement Manager" 
          value={managers?.lineEngagementManager || "Not Assigned"} 
          icon={Users} 
        />
        <InfoField 
          label="Line Director" 
          value={managers?.lineDirector || "Not Assigned"} 
          icon={Users} 
        />
      </SectionCard>

      {/* Employment Details */}
      <SectionCard title="Employment Details">
        <InfoField 
          label="Joining Date" 
          value={employee.hire_date ? format(new Date(employee.hire_date), "MMM d, yyyy") : null} 
          icon={Calendar} 
        />
        <InfoField 
          label="Employment Status" 
          value={data?.employment_status?.replace(/\b\w/g, l => l.toUpperCase())} 
          icon={Briefcase} 
        />
        <InfoField 
          label="Permanent Date" 
          value={data?.permanent_date ? format(new Date(data.permanent_date), "MMM d, yyyy") : null} 
          icon={Calendar} 
        />
      </SectionCard>

      {/* Experience */}
      <SectionCard title="Experience">
        <InfoField 
          label="Experience at PL" 
          value={data?.experience_at_pl ? `${data.experience_at_pl} years` : null} 
          icon={Timer} 
        />
        <InfoField 
          label="Experience Before PL" 
          value={data?.experience_before_pl ? `${data.experience_before_pl} years` : null} 
          icon={Timer} 
        />
        <InfoField 
          label="Total Experience" 
          value={`${totalExperience} years`} 
          icon={Timer} 
        />
      </SectionCard>

      {/* Office Details */}
      <SectionCard title="Office Details">
        <InfoField label="Reporting Office" value={data?.reporting_office} icon={Building2} />
        <InfoField label="Office Location" value={data?.reporting_office_location} icon={MapPin} />
        <InfoField label="Office Start Time" value={data?.office_start_time} icon={Clock} />
        <InfoField 
          label="Required Working Hours" 
          value={data?.required_working_hours ? `${data.required_working_hours} hours` : null} 
          icon={Timer} 
        />
      </SectionCard>
    </div>
  );
}
