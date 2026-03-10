import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  CalendarDays, 
  Building2, 
  Briefcase, 
  FileEdit, 
  Mail, 
  Phone, 
  MapPin,
  Clock,
  Award
} from "lucide-react";
import { differenceInMonths, differenceInYears, format } from "date-fns";

interface BambooProfileHeaderProps {
  firstName: string;
  lastName: string;
  designation: string | null;
  department: string;
  hireDate: string | null;
  avatarUrl?: string;
  email?: string;
  phone?: string;
  location?: string;
  employeeCode?: string;
  status?: string;
  onRequestChange?: () => void;
  readOnly?: boolean;
}

export function BambooProfileHeader({
  firstName,
  lastName,
  designation,
  department,
  hireDate,
  avatarUrl,
  email,
  phone,
  location,
  employeeCode,
  status = "active",
  onRequestChange,
  readOnly = true,
}: BambooProfileHeaderProps) {
  const fullName = `${firstName} ${lastName}`;
  const initials = `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();

  // Calculate tenure
  const getTenure = () => {
    if (!hireDate) return null;
    const startDate = new Date(hireDate);
    const now = new Date();
    const years = differenceInYears(now, startDate);
    const months = differenceInMonths(now, startDate) % 12;

    if (years === 0 && months === 0) return "< 1 month";
    if (years === 0) return `${months} month${months > 1 ? "s" : ""}`;
    if (months === 0) return `${years} year${years > 1 ? "s" : ""}`;
    return `${years}y ${months}m`;
  };

  const tenure = getTenure();

  return (
    <Card className="overflow-hidden">
      {/* Cover Image */}
      <div className="h-32 bg-gradient-to-r from-primary via-primary/80 to-primary/60 relative">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzRjMC0yLjIxLTEuNzktNC00LTRzLTQgMS43OS00IDQgMS43OSA0IDQgNCA0LTEuNzkgNC00eiIvPjwvZz48L2c+PC9zdmc+')] opacity-30" />
      </div>

      <CardContent className="relative pt-0">
        {/* Avatar - overlapping cover */}
        <div className="flex flex-col md:flex-row md:items-end gap-4 -mt-12">
          <Avatar className="h-28 w-28 border-4 border-background shadow-xl">
            <AvatarImage src={avatarUrl} alt={fullName} />
            <AvatarFallback className="text-2xl font-bold bg-primary text-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 pb-2 pt-4 md:pt-0">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-foreground">{fullName}</h1>
                <div className="flex items-center gap-2 flex-wrap">
                  {employeeCode && (
                    <Badge variant="outline" className="font-mono text-xs">
                      {employeeCode}
                    </Badge>
                  )}
                  {status === "active" && (
                    <Badge className="bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/20">
                      Active
                    </Badge>
                  )}
                </div>
                {designation && (
                  <p className="text-base text-muted-foreground">{designation}</p>
                )}
              </div>

              {readOnly && onRequestChange && (
                <Button variant="outline" onClick={onRequestChange} className="gap-2">
                  <FileEdit className="h-4 w-4" />
                  Request Change
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Info Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mt-6 pt-6 border-t">
          {/* Department */}
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Building2 className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Department</p>
              <p className="font-medium text-sm capitalize">{department}</p>
            </div>
          </div>

          {/* Tenure */}
          {tenure && (
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Clock className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Tenure</p>
                <p className="font-medium text-sm">{tenure}</p>
              </div>
            </div>
          )}

          {/* Start Date */}
          {hireDate && (
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <CalendarDays className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Start Date</p>
                <p className="font-medium text-sm">{format(new Date(hireDate), "MMM d, yyyy")}</p>
              </div>
            </div>
          )}

          {/* Email */}
          {email && (
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Mail className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-medium text-sm truncate max-w-[150px]">{email}</p>
              </div>
            </div>
          )}

          {/* Phone */}
          {phone && (
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Phone className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="font-medium text-sm">{phone}</p>
              </div>
            </div>
          )}

          {/* Location */}
          {location && (
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <MapPin className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Location</p>
                <p className="font-medium text-sm">{location}</p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
