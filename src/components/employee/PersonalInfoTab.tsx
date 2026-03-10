import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  User, Mail, Phone, MapPin, Calendar, CreditCard, 
  Heart, Car, AlertCircle, Shield, CheckCircle2, XCircle 
} from "lucide-react";
import { format } from "date-fns";
import { SensitiveField } from "@/components/ui/sensitive-field";
import type { Database } from "@/integrations/supabase/types";

type PersonalInfo = Database["public"]["Tables"]["employee_personal_info"]["Row"];

interface PersonalInfoTabProps {
  data: PersonalInfo | null;
  email?: string;
  employeeId?: string;
  employeeName?: string;
  isOwnProfile?: boolean;
}

function InfoField({ 
  label, 
  value, 
  icon: Icon, 
  verified 
}: { 
  label: string; 
  value: string | null | undefined; 
  icon?: any;
  verified?: boolean;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
        {verified !== undefined && (
          verified ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-success" />
          ) : (
            <XCircle className="h-3.5 w-3.5 text-destructive" />
          )
        )}
      </div>
      <p className="text-sm font-medium text-foreground pl-6">
        {value || <span className="text-muted-foreground italic">Not provided</span>}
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

export function PersonalInfoTab({ 
  data, 
  email, 
  employeeId = "", 
  employeeName = "Employee",
  isOwnProfile = false 
}: PersonalInfoTabProps) {
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="h-12 w-12 mb-4 opacity-50" />
        <p>No personal information available</p>
        <p className="text-sm">HR will update this information</p>
      </div>
    );
  }

  // Render sensitive field based on whether it's own profile or not
  const renderSensitiveField = (
    label: string, 
    value: string | null | undefined, 
    icon: any, 
    fieldName: string
  ) => {
    // If viewing own profile, show without blur
    if (isOwnProfile) {
      return <InfoField label={label} value={value} icon={icon} />;
    }
    
    // For HR/Admin viewing others, show with security blur
    return (
      <SensitiveField
        label={label}
        value={value}
        icon={icon}
        fieldName={fieldName}
        employeeId={employeeId}
        employeeName={employeeName}
      />
    );
  };

  return (
    <div className="space-y-6">
      {/* Identity Information */}
      <SectionCard title="Identity Information">
        <InfoField label="Full Name" value={data.name_on_cnic} icon={User} />
        <InfoField label="Father's Name" value={data.father_name} icon={User} />
        <InfoField label="Personal Email" value={data.personal_email} icon={Mail} />
        {renderSensitiveField("CNIC Number", data.cnic_number, CreditCard, "cnic_number")}
        <InfoField 
          label="CNIC Expiry Date" 
          value={data.cnic_expiry_date ? format(new Date(data.cnic_expiry_date), "MMM d, yyyy") : null} 
          icon={Calendar} 
        />
        {renderSensitiveField(
          "Date of Birth", 
          data.date_of_birth ? format(new Date(data.date_of_birth), "MMM d, yyyy") : null, 
          Calendar, 
          "date_of_birth"
        )}
        <InfoField label="Gender" value={data.gender} icon={User} />
        <InfoField label="Blood Group" value={data.blood_group} icon={Heart} />
        <InfoField label="NTN" value={data.ntn} icon={CreditCard} />
      </SectionCard>

      {/* Contact Information */}
      <SectionCard title="Contact Information">
        {renderSensitiveField(
          "Primary Mobile", 
          data.primary_mobile, 
          Phone, 
          "primary_mobile"
        )}
        <InfoField label="Secondary Mobile" value={data.secondary_mobile} icon={Phone} />
        <InfoField label="Home Number" value={data.home_number} icon={Phone} />
        <InfoField label="City" value={data.city} icon={MapPin} />
        <InfoField 
          label="Current Address" 
          value={data.current_address} 
          icon={MapPin}
        />
        <InfoField label="Permanent Address" value={data.permanent_address} icon={MapPin} />
      </SectionCard>

      {/* Family & Marital Status */}
      <SectionCard title="Family Information">
        <InfoField label="Marital Status" value={data.marital_status} icon={Heart} />
        <InfoField 
          label="Marriage Date" 
          value={data.marriage_date ? format(new Date(data.marriage_date), "MMM d, yyyy") : null} 
          icon={Calendar} 
        />
      </SectionCard>

      {/* Emergency Contact */}
      <SectionCard title="Emergency Contact">
        <InfoField label="Contact Name" value={data.emergency_contact_name} icon={User} />
        <InfoField label="Relationship" value={data.emergency_contact_relationship} icon={Heart} />
        <InfoField label="Contact Number" value={data.emergency_contact_number} icon={Phone} />
      </SectionCard>

      {/* Vehicle & Bank Information */}
      <SectionCard title="Other Information">
        <InfoField label="Vehicle Type" value={data.vehicle_type} icon={Car} />
        <InfoField label="Vehicle Number" value={data.vehicle_number} icon={Car} />
        {renderSensitiveField(
          "Bank Account Number", 
          data.bank_account_number, 
          CreditCard, 
          "bank_account_number"
        )}
      </SectionCard>
    </div>
  );
}
