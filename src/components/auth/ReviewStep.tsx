import { Button } from "@lemonsqueezy/wedges";
import { Check, Building2, User, Mail, Phone, MapPin, Globe, Users, Briefcase, Loader2 } from "lucide-react";
import { industries, companySizes, timezones, countries } from "@/lib/constants";
import type { PersonalInfoFormData, CompanyInfoFormData } from "@/lib/auth-schemas";

interface ReviewStepProps {
  personalInfo: PersonalInfoFormData;
  companyInfo: CompanyInfoFormData;
  onSubmit: () => void;
  onBack: () => void;
  isSubmitting: boolean;
}

export function ReviewStep({ personalInfo, companyInfo, onSubmit, onBack, isSubmitting }: ReviewStepProps) {
  const getLabel = (value: string, options: { value: string; label: string }[]) => {
    return options.find(opt => opt.value === value)?.label || value;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="text-center mb-6">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-lg font-semibold text-foreground">Review Your Information</h3>
        <p className="text-sm text-muted-foreground">
          Please verify all details before creating your organization
        </p>
      </div>

      {/* Personal Information */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h4 className="font-medium text-foreground flex items-center gap-2">
          <User className="w-4 h-4 text-primary" />
          Personal Information
        </h4>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-muted-foreground">Full Name</p>
            <p className="font-medium">{personalInfo.firstName} {personalInfo.lastName}</p>
          </div>
          <div>
            <p className="text-muted-foreground flex items-center gap-1">
              <Mail className="w-3 h-3" /> Email
            </p>
            <p className="font-medium">{personalInfo.email}</p>
          </div>
          <div>
            <p className="text-muted-foreground flex items-center gap-1">
              <Phone className="w-3 h-3" /> Phone
            </p>
            <p className="font-medium">{personalInfo.phone}</p>
          </div>
        </div>
      </div>

      {/* Company Information */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h4 className="font-medium text-foreground flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          Company Information
        </h4>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-muted-foreground">Company Name</p>
            <p className="font-medium">{companyInfo.companyName}</p>
          </div>
          <div>
            <p className="text-muted-foreground flex items-center gap-1">
              <Briefcase className="w-3 h-3" /> Industry
            </p>
            <p className="font-medium">{getLabel(companyInfo.industry, industries)}</p>
          </div>
          <div>
            <p className="text-muted-foreground flex items-center gap-1">
              <Users className="w-3 h-3" /> Size
            </p>
            <p className="font-medium">{getLabel(companyInfo.companySize, companySizes)}</p>
          </div>
          <div>
            <p className="text-muted-foreground flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Country
            </p>
            <p className="font-medium">{getLabel(companyInfo.country, countries)}</p>
          </div>
          <div className="col-span-2">
            <p className="text-muted-foreground flex items-center gap-1">
              <Globe className="w-3 h-3" /> Timezone
            </p>
            <p className="font-medium">{getLabel(companyInfo.timezone, timezones)}</p>
          </div>
          {companyInfo.address && (
            <div className="col-span-2">
              <p className="text-muted-foreground">Address</p>
              <p className="font-medium">{companyInfo.address}</p>
            </div>
          )}
        </div>
      </div>

      {/* What happens next */}
      <div className="rounded-lg bg-accent/50 p-4 space-y-2">
        <h4 className="font-medium text-foreground text-sm">What happens next?</h4>
        <ul className="text-sm text-muted-foreground space-y-1">
          <li className="flex items-center gap-2">
            <Check className="w-3 h-3 text-primary" />
            Your organization will be created
          </li>
          <li className="flex items-center gap-2">
            <Check className="w-3 h-3 text-primary" />
            You'll be assigned as the Director
          </li>
          <li className="flex items-center gap-2">
            <Check className="w-3 h-3 text-primary" />
            You can invite your team members
          </li>
        </ul>
      </div>

      <div className="flex gap-3">
        <Button 
          type="button" 
          variant="outline"
          onClick={onBack}
          className="flex-1"
          disabled={isSubmitting}
        >
          Back
        </Button>
        <Button 
          type="button" 
          onClick={onSubmit}
          className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Creating...
            </>
          ) : (
            "Create Organization"
          )}
        </Button>
      </div>
    </div>
  );
}
