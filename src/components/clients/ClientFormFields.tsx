import { Plus, MapPin, Building2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Database } from "@/integrations/supabase/types";

type ClientStatus = Database["public"]["Enums"]["client_status"];

export interface ClientFormData {
  name: string;
  email: string;
  phone: string;
  type: string;
  country: string;
  city: string;
  address1: string;
  address2: string;
  zip_code: string;
  timezone: string;
  company_id: string;
  industry: string;
  status: ClientStatus;
  description: string;
}

interface Company {
  id: string;
  name: string;
}

interface ClientFormFieldsProps {
  formData: ClientFormData;
  onInputChange: (field: keyof ClientFormData, value: string) => void;
  companies: Company[];
  onCreateCompany: () => void;
  timezones: string[];
}

export function ClientFormFields({
  formData,
  onInputChange,
  companies,
  onCreateCompany,
  timezones,
}: ClientFormFieldsProps) {
  return (
    <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
      {/* Basic Information */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-muted-foreground">Basic Information</h4>
        <div className="grid gap-2">
          <Label htmlFor="name">Name *</Label>
          <Input
            id="name"
            placeholder="John Doe"
            value={formData.name}
            onChange={(e) => onInputChange("name", e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              placeholder="john@company.com"
              value={formData.email}
              onChange={(e) => onInputChange("email", e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="phone">Phone #</Label>
            <Input
              id="phone"
              placeholder="+1 234 567 890"
              value={formData.phone}
              onChange={(e) => onInputChange("phone", e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Client Classification */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-muted-foreground">Client Classification</h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-2">
            <Label htmlFor="type">Type</Label>
            <Select
              value={formData.type}
              onValueChange={(value) => onInputChange("type", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="individual">Individual</SelectItem>
                <SelectItem value="company">Company</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={formData.status}
              onValueChange={(value) => onInputChange("status", value as ClientStatus)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="prospect">Prospect</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Location Details */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          Location Details
        </h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-2">
            <Label htmlFor="country">Country *</Label>
            <Input
              id="country"
              placeholder="United States"
              value={formData.country}
              onChange={(e) => onInputChange("country", e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="city">City *</Label>
            <Input
              id="city"
              placeholder="New York"
              value={formData.city}
              onChange={(e) => onInputChange("city", e.target.value)}
            />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="address1">Address #1</Label>
          <Input
            id="address1"
            placeholder="123 Main Street"
            value={formData.address1}
            onChange={(e) => onInputChange("address1", e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="address2">Address #2</Label>
          <Input
            id="address2"
            placeholder="Suite 100"
            value={formData.address2}
            onChange={(e) => onInputChange("address2", e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="grid gap-2">
            <Label htmlFor="zip_code">Zip Code</Label>
            <Input
              id="zip_code"
              placeholder="10001"
              value={formData.zip_code}
              onChange={(e) => onInputChange("zip_code", e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="timezone">Time Zone *</Label>
            <Select
              value={formData.timezone || "none"}
              onValueChange={(value) => onInputChange("timezone", value === "none" ? "" : value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select timezone" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Select Timezone</SelectItem>
                {timezones.map((tz) => (
                  <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Company Association */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
          <Building2 className="h-4 w-4" />
          Company Association
        </h4>
        <div className="grid gap-2">
          <Label htmlFor="company_id">Company Name</Label>
          <Select
            value={formData.company_id || "none"}
            onValueChange={(value) => {
              if (value === "create_new") {
                onCreateCompany();
              } else {
                onInputChange("company_id", value === "none" ? "" : value);
              }
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select company (optional)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No Company</SelectItem>
              {companies.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
              <SelectItem value="create_new" className="text-primary font-medium">
                <span className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Create New Company
                </span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Additional Information */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-muted-foreground">Additional Information</h4>
        <div className="grid gap-2">
          <Label htmlFor="industry">Industry</Label>
          <Select
            value={formData.industry || "none"}
            onValueChange={(value) => onInputChange("industry", value === "none" ? "" : value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select industry" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Select Industry</SelectItem>
              <SelectItem value="Technology">Technology</SelectItem>
              <SelectItem value="Finance">Finance</SelectItem>
              <SelectItem value="Healthcare">Healthcare</SelectItem>
              <SelectItem value="Retail">Retail</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            placeholder="Additional notes about this client..."
            value={formData.description}
            onChange={(e) => onInputChange("description", e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
