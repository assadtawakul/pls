import { useState, useEffect, useRef } from "react";
import { Settings, Building2, Palette, Clock, Save, Loader2, Upload } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useOrganizationSettings } from "@/hooks/useOrganizationSettings";
import { Skeleton } from "@/components/ui/skeleton";

const TIMEZONES = [
  { value: "Asia/Karachi", label: "Pakistan (PKT)" },
  { value: "America/New_York", label: "Eastern Time (ET)" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT)" },
  { value: "Europe/London", label: "London (GMT/BST)" },
  { value: "Asia/Dubai", label: "Dubai (GST)" },
];

const COMPANY_SIZES = [
  { value: "1-10", label: "1-10 employees" },
  { value: "11-50", label: "11-50 employees" },
  { value: "51-200", label: "51-200 employees" },
  { value: "201-500", label: "201-500 employees" },
  { value: "500+", label: "500+ employees" },
];

const INDUSTRIES = [
  { value: "technology", label: "Technology" },
  { value: "finance", label: "Finance" },
  { value: "healthcare", label: "Healthcare" },
  { value: "education", label: "Education" },
  { value: "retail", label: "Retail" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "consulting", label: "Consulting" },
  { value: "other", label: "Other" },
];

export default function DirectorOrganizationSettings() {
  const { settings, isLoading, updateSettings, uploadLogo } = useOrganizationSettings();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Company Info State
  const [companyInfo, setCompanyInfo] = useState({
    name: "",
    address: "",
    industry: "",
    company_size: "",
    country: "",
    timezone: "Asia/Karachi",
  });

  // Branding State
  const [branding, setBranding] = useState({
    logo_url: "",
    primary_color: "#329488",
  });

  // Work Settings State
  const [workSettings, setWorkSettings] = useState({
    working_hours_start: "09:00",
    working_hours_end: "18:00",
    week_start_day: "monday",
    break_duration: 60,
    overtime_enabled: true,
    flexible_hours: false,
  });

  // Load settings when data is available
  useEffect(() => {
    if (settings) {
      setCompanyInfo({
        name: settings.name || "",
        address: settings.address || "",
        industry: settings.industry || "",
        company_size: settings.company_size || "",
        country: settings.country || "",
        timezone: settings.timezone || "Asia/Karachi",
      });
      setBranding({
        logo_url: settings.logo_url || "",
        primary_color: settings.primary_color || "#329488",
      });
      setWorkSettings({
        working_hours_start: settings.working_hours_start || "09:00",
        working_hours_end: settings.working_hours_end || "18:00",
        week_start_day: settings.week_start_day || "monday",
        break_duration: settings.break_duration || 60,
        overtime_enabled: settings.overtime_enabled ?? true,
        flexible_hours: settings.flexible_hours ?? false,
      });
    }
  }, [settings]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettings.mutateAsync({
        ...companyInfo,
        ...branding,
        ...workSettings,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const url = await uploadLogo(file);
      setBranding(prev => ({ ...prev, logo_url: url }));
    } catch (error) {
      console.error("Upload failed:", error);
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Organization Settings</h1>
          <p className="text-muted-foreground">Manage your organization's configuration</p>
        </div>
        <Button onClick={handleSave} disabled={isSaving || updateSettings.isPending} className="gap-2">
          {isSaving || updateSettings.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Changes
        </Button>
      </div>

      <Tabs defaultValue="company" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
          <TabsTrigger value="company" className="gap-2">
            <Building2 className="h-4 w-4 hidden sm:block" />
            Company
          </TabsTrigger>
          <TabsTrigger value="branding" className="gap-2">
            <Palette className="h-4 w-4 hidden sm:block" />
            Branding
          </TabsTrigger>
          <TabsTrigger value="work" className="gap-2">
            <Clock className="h-4 w-4 hidden sm:block" />
            Work Settings
          </TabsTrigger>
        </TabsList>

        {/* Company Info Tab */}
        <TabsContent value="company">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Company Information
              </CardTitle>
              <CardDescription>Basic information about your organization</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    value={companyInfo.name}
                    onChange={(e) => setCompanyInfo({ ...companyInfo, name: e.target.value })}
                    placeholder="Your company name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="industry">Industry</Label>
                  <Select
                    value={companyInfo.industry}
                    onValueChange={(v) => setCompanyInfo({ ...companyInfo, industry: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select industry" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDUSTRIES.map((ind) => (
                        <SelectItem key={ind.value} value={ind.value}>
                          {ind.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="companySize">Company Size</Label>
                  <Select
                    value={companyInfo.company_size}
                    onValueChange={(v) => setCompanyInfo({ ...companyInfo, company_size: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select size" />
                    </SelectTrigger>
                    <SelectContent>
                      {COMPANY_SIZES.map((size) => (
                        <SelectItem key={size.value} value={size.value}>
                          {size.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select
                    value={companyInfo.timezone}
                    onValueChange={(v) => setCompanyInfo({ ...companyInfo, timezone: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMEZONES.map((tz) => (
                        <SelectItem key={tz.value} value={tz.value}>
                          {tz.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  value={companyInfo.address}
                  onChange={(e) => setCompanyInfo({ ...companyInfo, address: e.target.value })}
                  placeholder="Company address"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Branding Tab */}
        <TabsContent value="branding">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Branding
              </CardTitle>
              <CardDescription>Customize your organization's appearance</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Company Logo</Label>
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-20 rounded-lg bg-muted flex items-center justify-center border-2 border-dashed overflow-hidden">
                      {branding.logo_url ? (
                        <img src={branding.logo_url} alt="Company logo" className="h-full w-full object-contain" />
                      ) : (
                        <Building2 className="h-8 w-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="space-y-2">
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleLogoUpload}
                        accept="image/*"
                        className="hidden"
                      />
                      <Button 
                        variant="outline" 
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                      >
                        {isUploading ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4 mr-2" />
                        )}
                        Upload Logo
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Recommended: 200x200px, PNG or SVG format
                      </p>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Primary Color</Label>
                  <div className="flex items-center gap-4">
                    <Input
                      type="color"
                      value={branding.primary_color}
                      onChange={(e) => setBranding({ ...branding, primary_color: e.target.value })}
                      className="w-20 h-10 p-1 cursor-pointer"
                    />
                    <Input 
                      value={branding.primary_color} 
                      onChange={(e) => setBranding({ ...branding, primary_color: e.target.value })}
                      className="w-32 font-mono" 
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Work Settings Tab */}
        <TabsContent value="work">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Work Settings
              </CardTitle>
              <CardDescription>Configure working hours and policies</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Working Hours Start</Label>
                  <Input
                    type="time"
                    value={workSettings.working_hours_start}
                    onChange={(e) =>
                      setWorkSettings({ ...workSettings, working_hours_start: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Working Hours End</Label>
                  <Input
                    type="time"
                    value={workSettings.working_hours_end}
                    onChange={(e) =>
                      setWorkSettings({ ...workSettings, working_hours_end: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Week Starts On</Label>
                  <Select
                    value={workSettings.week_start_day}
                    onValueChange={(v) => setWorkSettings({ ...workSettings, week_start_day: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sunday">Sunday</SelectItem>
                      <SelectItem value="monday">Monday</SelectItem>
                      <SelectItem value="saturday">Saturday</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Break Duration (minutes)</Label>
                  <Input
                    type="number"
                    value={workSettings.break_duration}
                    onChange={(e) =>
                      setWorkSettings({ ...workSettings, break_duration: parseInt(e.target.value) || 0 })
                    }
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Enable Overtime Tracking</Label>
                    <p className="text-sm text-muted-foreground">
                      Track hours worked beyond regular schedule
                    </p>
                  </div>
                  <Switch
                    checked={workSettings.overtime_enabled}
                    onCheckedChange={(v) => setWorkSettings({ ...workSettings, overtime_enabled: v })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Flexible Hours</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow employees to set their own schedule
                    </p>
                  </div>
                  <Switch
                    checked={workSettings.flexible_hours}
                    onCheckedChange={(v) => setWorkSettings({ ...workSettings, flexible_hours: v })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
