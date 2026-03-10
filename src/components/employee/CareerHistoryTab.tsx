import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Briefcase, MapPin, Calendar, Clock, AlertCircle } from "lucide-react";
import { format, differenceInMonths, differenceInYears } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

type CareerHistory = Database["public"]["Tables"]["employee_career_history"]["Row"];

interface CareerHistoryTabProps {
  data: CareerHistory[];
}

function getDuration(startDate: string, endDate: string | null) {
  const start = new Date(startDate);
  const end = endDate ? new Date(endDate) : new Date();
  
  const years = differenceInYears(end, start);
  const months = differenceInMonths(end, start) % 12;
  
  if (years === 0 && months === 0) return "< 1 month";
  if (years === 0) return `${months} month${months > 1 ? "s" : ""}`;
  if (months === 0) return `${years} year${years > 1 ? "s" : ""}`;
  return `${years}y ${months}m`;
}

export function CareerHistoryTab({ data }: CareerHistoryTabProps) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="h-12 w-12 mb-4 opacity-50" />
        <p>No career history available</p>
        <p className="text-sm">HR will update this information</p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Timeline line */}
      <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />

      <div className="space-y-6">
        {data.map((history, index) => (
          <div key={history.id} className="relative pl-14">
            {/* Timeline dot */}
            <div className={`absolute left-4 top-2 h-5 w-5 rounded-full border-4 ${
              history.is_current 
                ? "bg-primary border-background" 
                : "bg-muted border-background"
            }`} />

            <Card className={history.is_current ? "border-primary/50 bg-primary/5" : ""}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold text-foreground">
                        {history.role_title}
                      </h3>
                      {history.is_current && (
                        <Badge className="bg-primary text-primary-foreground">
                          Current
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                      {history.department && (
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="h-4 w-4" />
                          <span>{history.department}</span>
                        </div>
                      )}
                      
                      {history.location && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-4 w-4" />
                          <span>{history.location}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-sm">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>
                          {format(new Date(history.start_date), "MMM yyyy")}
                          {" - "}
                          {history.end_date 
                            ? format(new Date(history.end_date), "MMM yyyy")
                            : "Present"
                          }
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-primary" />
                        <span className="text-primary font-medium">
                          {getDuration(history.start_date, history.end_date)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
