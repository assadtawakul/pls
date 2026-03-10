import { useState } from "react";
import { Loader2, User, Briefcase, FileText, Phone, MapPin, Calendar, CreditCard, Heart, Car } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SensitiveField } from "@/components/ui/sensitive-field";
import { useEmployeeProfile } from "@/hooks/useEmployeeProfile";
import { format } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

type Employee = Database["public"]["Tables"]["employees"]["Row"];

interface EmployeeProfileViewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
}

function InfoField({ 
  label, 
  value, 
  icon: Icon 
}: { 
  label: string; 
  value: string | null | undefined; 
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

export function EmployeeProfileViewModal({
  open,
  onOpenChange,
  employee,
}: EmployeeProfileViewModalProps) {
  const {
    personalInfo,
    professionalInfo,
    isLoading,
  } = useEmployeeProfile(employee?.id || "");

  if (!employee) return null;

  const employeeName = `${employee.first_name} ${employee.last_name}`;

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "active": return "bg-success/10 text-success border-success/20";
      case "inactive": return "bg-destructive/10 text-destructive border-destructive/20";
      case "on_leave": return "bg-warning/10 text-warning border-warning/20";
      case "terminated": return "bg-destructive/10 text-destructive border-destructive/20";
      case "resigned": return "bg-muted text-muted-foreground border-muted";
      default: return "";
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="sr-only">Employee Profile</DialogTitle>
        </DialogHeader>

        {/* Profile Header */}
        <div className="flex items-center gap-4 pb-4">
          <Avatar className="h-20 w-20">
            <AvatarImage src={employee.avatar_url || undefined} />
            <AvatarFallback className="text-2xl">
              {employee.first_name[0]}{employee.last_name[0]}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold">{employeeName}</h2>
              <Badge className={getStatusVariant(employee.status)}>
                {employee.status.replace("_", " ")}
              </Badge>
            </div>
            <p className="text-muted-foreground">{employee.designation || "No designation"}</p>
            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span>{employee.employee_code}</span>
              <span className="capitalize">{employee.department}</span>
              <span>{employee.email}</span>
            </div>
          </div>
        </div>

        <Separator />

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Tabs defaultValue="personal" className="mt-4">
            <TabsList>
              <TabsTrigger value="personal" className="gap-2">
                <User className="h-4 w-4" />
                Personal
              </TabsTrigger>
              <TabsTrigger value="professional" className="gap-2">
                <Briefcase className="h-4 w-4" />
                Professional
              </TabsTrigger>
            </TabsList>

            <TabsContent value="personal" className="space-y-6 mt-4">
              {!personalInfo ? (
                <div className="text-center py-8 text-muted-foreground">
                  No personal information available
                </div>
              ) : (
                <>
                  {/* Identity Information with Sensitive Fields */}
                  <SectionCard title="Identity Information">
                    <InfoField label="Full Name" value={personalInfo.name_on_cnic} icon={User} />
                    <InfoField label="Father's Name" value={personalInfo.father_name} icon={User} />
                    <SensitiveField
                      label="CNIC Number"
                      value={personalInfo.cnic_number}
                      icon={CreditCard}
                      fieldName="cnic_number"
                      employeeId={employee.id}
                      employeeName={employeeName}
                    />
                    <SensitiveField
                      label="Date of Birth"
                      value={personalInfo.date_of_birth ? format(new Date(personalInfo.date_of_birth), "MMM d, yyyy") : null}
                      icon={Calendar}
                      fieldName="date_of_birth"
                      employeeId={employee.id}
                      employeeName={employeeName}
                    />
                    <InfoField label="Gender" value={personalInfo.gender} icon={User} />
                    <InfoField label="Blood Group" value={personalInfo.blood_group} icon={Heart} />
                  </SectionCard>

                  {/* Contact Information with Sensitive Fields */}
                  <SectionCard title="Contact Information">
                    <SensitiveField
                      label="Primary Mobile"
                      value={personalInfo.primary_mobile}
                      icon={Phone}
                      fieldName="primary_mobile"
                      employeeId={employee.id}
                      employeeName={employeeName}
                    />
                    <InfoField label="City" value={personalInfo.city} icon={MapPin} />
                    <InfoField label="Current Address" value={personalInfo.current_address} icon={MapPin} />
                  </SectionCard>

                  {/* Bank Info with Sensitive Fields */}
                  <SectionCard title="Financial Information">
                    <SensitiveField
                      label="Bank Account Number"
                      value={personalInfo.bank_account_number}
                      icon={CreditCard}
                      fieldName="bank_account_number"
                      employeeId={employee.id}
                      employeeName={employeeName}
                    />
                    <InfoField label="NTN" value={personalInfo.ntn} icon={CreditCard} />
                  </SectionCard>

                  {/* Emergency Contact */}
                  <SectionCard title="Emergency Contact">
                    <InfoField label="Contact Name" value={personalInfo.emergency_contact_name} icon={User} />
                    <InfoField label="Relationship" value={personalInfo.emergency_contact_relationship} icon={Heart} />
                    <InfoField label="Contact Number" value={personalInfo.emergency_contact_number} icon={Phone} />
                  </SectionCard>
                </>
              )}
            </TabsContent>

            <TabsContent value="professional" className="space-y-6 mt-4">
              <SectionCard title="Employment Details">
                <InfoField label="Employee Code" value={employee.employee_code} icon={Briefcase} />
                <InfoField label="Department" value={employee.department} icon={Briefcase} />
                <InfoField label="Designation" value={employee.designation} icon={Briefcase} />
                <InfoField label="Role" value={employee.employee_role?.replace("_", " ")} icon={User} />
                <InfoField 
                  label="Hire Date" 
                  value={employee.hire_date ? format(new Date(employee.hire_date), "MMM d, yyyy") : null} 
                  icon={Calendar} 
                />
                <InfoField label="Employment Status" value={professionalInfo?.employment_status} icon={FileText} />
              </SectionCard>

              {professionalInfo && (
                <SectionCard title="Experience">
                  <InfoField label="Experience at PL" value={professionalInfo.experience_at_pl ? `${professionalInfo.experience_at_pl} years` : null} icon={Calendar} />
                  <InfoField label="Experience Before PL" value={professionalInfo.experience_before_pl ? `${professionalInfo.experience_before_pl} years` : null} icon={Calendar} />
                </SectionCard>
              )}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
