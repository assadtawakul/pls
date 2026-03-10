import { useEffect } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Input, Label } from "@lemonsqueezy/wedges";
import { Building2, MapPin, Globe, Users, Briefcase } from "lucide-react";
import { companyInfoSchema, type CompanyInfoFormData } from "@/lib/auth-schemas";
import { industries, companySizes, timezones, countries } from "@/lib/constants";

const COUNTRY_TIMEZONE_MAP: Record<string, string> = {
  PK: "Asia/Karachi",
  US: "America/New_York",
  GB: "Europe/London",
  AE: "Asia/Dubai",
  SA: "Asia/Dubai",
  IN: "Asia/Kolkata",
  CA: "America/New_York",
  AU: "Australia/Sydney",
  DE: "Europe/Paris",
  FR: "Europe/Paris",
  SG: "Asia/Singapore",
  MY: "Asia/Singapore",
};
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CompanyInfoStepProps {
  defaultValues?: Partial<CompanyInfoFormData>;
  onNext: (data: CompanyInfoFormData) => void;
  onBack: () => void;
}

export function CompanyInfoStep({ defaultValues, onNext, onBack }: CompanyInfoStepProps) {
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CompanyInfoFormData>({
    resolver: zodResolver(companyInfoSchema),
    defaultValues,
  });

  const selectedCountry = watch("country");

  useEffect(() => {
    if (selectedCountry && COUNTRY_TIMEZONE_MAP[selectedCountry]) {
      setValue("timezone", COUNTRY_TIMEZONE_MAP[selectedCountry]);
    }
  }, [selectedCountry, setValue]);

  return (
    <form onSubmit={handleSubmit(onNext)} className="space-y-5 animate-fade-in">
      {/* Company Name */}
      <div className="space-y-1.5">
        <Label htmlFor="companyName" className="text-sm font-medium">
          Company / Organization Name
        </Label>
        <div className="relative">
          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            id="companyName"
            placeholder="Purelogics Technologies"
            className="pl-10"
            {...register("companyName")}
          />
        </div>
        {errors.companyName && (
          <p className="text-xs text-destructive">{errors.companyName.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Industry */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Industry</Label>
          <Controller
            name="industry"
            control={control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <SelectTrigger className="w-full">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-muted-foreground" />
                    <SelectValue placeholder="Select industry" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {industries.map((industry) => (
                    <SelectItem key={industry.value} value={industry.value}>
                      {industry.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.industry && (
            <p className="text-xs text-destructive">{errors.industry.message}</p>
          )}
        </div>

        {/* Company Size */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Company Size</Label>
          <Controller
            name="companySize"
            control={control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <SelectTrigger className="w-full">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-muted-foreground" />
                    <SelectValue placeholder="Select size" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {companySizes.map((size) => (
                    <SelectItem key={size.value} value={size.value}>
                      {size.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.companySize && (
            <p className="text-xs text-destructive">{errors.companySize.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Country */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Country</Label>
          <Controller
            name="country"
            control={control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <SelectTrigger className="w-full">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <SelectValue placeholder="Select country" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.value} value={country.value}>
                      {country.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.country && (
            <p className="text-xs text-destructive">{errors.country.message}</p>
          )}
        </div>

        {/* Timezone */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Timezone</Label>
          <Controller
            name="timezone"
            control={control}
            render={({ field }) => (
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <SelectTrigger className="w-full">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-muted-foreground" />
                    <SelectValue placeholder="Select timezone" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {timezones.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.timezone && (
            <p className="text-xs text-destructive">{errors.timezone.message}</p>
          )}
        </div>
      </div>

      {/* Address (Optional) */}
      <div className="space-y-1.5">
        <Label htmlFor="address" className="text-sm font-medium">
          Address <span className="text-muted-foreground">(Optional)</span>
        </Label>
        <div className="relative">
          <MapPin className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input
            id="address"
            placeholder="123 Business Park, City"
            className="pl-10"
            {...register("address")}
          />
        </div>
      </div>

      <div className="flex gap-3">
        <Button 
          type="button" 
          variant="outline"
          onClick={onBack}
          className="flex-1"
        >
          Back
        </Button>
        <Button 
          type="submit" 
          className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
          disabled={isSubmitting}
        >
          Continue
        </Button>
      </div>
    </form>
  );
}
