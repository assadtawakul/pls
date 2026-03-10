import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalendarDays, Building2, Briefcase, FileEdit } from "lucide-react";
import { differenceInMonths, differenceInYears, format } from "date-fns";

interface ProfileHeaderProps {
  firstName: string;
  lastName: string;
  designation: string | null;
  department: string;
  hireDate: string | null;
  avatarUrl?: string;
  teamName?: string;
  onRequestChange?: () => void;
  readOnly?: boolean;
}

export function ProfileHeader({
  firstName,
  lastName,
  designation,
  department,
  hireDate,
  avatarUrl,
  teamName,
  onRequestChange,
  readOnly = true,
}: ProfileHeaderProps) {
  const fullName = `${firstName} ${lastName}`;
  const initials = `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
  
  // Calculate tenure
  const getTenure = () => {
    if (!hireDate) return "N/A";
    const startDate = new Date(hireDate);
    const now = new Date();
    const years = differenceInYears(now, startDate);
    const months = differenceInMonths(now, startDate) % 12;
    
    if (years === 0 && months === 0) return "< 1 month";
    if (years === 0) return `${months} month${months > 1 ? "s" : ""}`;
    if (months === 0) return `${years} year${years > 1 ? "s" : ""}`;
    return `${years} year${years > 1 ? "s" : ""}, ${months} month${months > 1 ? "s" : ""}`;
  };

  return (
    <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-xl p-6 border border-border">
      <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
        {/* Avatar */}
        <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
          <AvatarImage src={avatarUrl} alt={fullName} />
          <AvatarFallback className="text-2xl font-bold bg-primary text-primary-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>

        {/* Info */}
        <div className="flex-1 space-y-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">{fullName}</h1>
            {designation && (
              <p className="text-lg text-muted-foreground">{designation}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Department Badge */}
            <Badge variant="secondary" className="gap-1.5">
              <Building2 className="h-3.5 w-3.5" />
              {department.toUpperCase()}
            </Badge>

            {/* Team */}
            {teamName && (
              <Badge variant="outline" className="gap-1.5">
                <Briefcase className="h-3.5 w-3.5" />
                {teamName}
              </Badge>
            )}

            {/* Tenure */}
            <Badge variant="outline" className="gap-1.5 bg-accent/50">
              <CalendarDays className="h-3.5 w-3.5" />
              {getTenure()} tenure
            </Badge>
          </div>

          {hireDate && (
            <p className="text-sm text-muted-foreground">
              Joined on {format(new Date(hireDate), "MMMM d, yyyy")}
            </p>
          )}
        </div>

        {/* Request Change Button */}
        {readOnly && onRequestChange && (
          <Button variant="outline" onClick={onRequestChange} className="gap-2">
            <FileEdit className="h-4 w-4" />
            Request Change
          </Button>
        )}
      </div>
    </div>
  );
}
