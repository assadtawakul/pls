import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, Building, BookOpen, Award, Calendar, AlertCircle } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type Education = Database["public"]["Tables"]["employee_education"]["Row"];

interface EducationTabProps {
  data: Education[];
}

export function EducationTab({ data }: EducationTabProps) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="h-12 w-12 mb-4 opacity-50" />
        <p>No education records available</p>
        <p className="text-sm">HR will update this information</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data.map((edu, index) => (
        <Card key={edu.id} className="overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              {/* Icon */}
              <div className="flex-shrink-0">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <GraduationCap className="h-6 w-6 text-primary" />
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 space-y-3">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{edu.degree}</h3>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building className="h-4 w-4" />
                    <span className="text-sm">{edu.university}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  {edu.field_of_study && (
                    <Badge variant="secondary" className="gap-1.5">
                      <BookOpen className="h-3.5 w-3.5" />
                      {edu.field_of_study}
                    </Badge>
                  )}
                  
                  {edu.completion_year && (
                    <Badge variant="outline" className="gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {edu.completion_year}
                    </Badge>
                  )}
                  
                  {edu.cgpa && (
                    <Badge variant="outline" className="gap-1.5 bg-accent/50">
                      <Award className="h-3.5 w-3.5" />
                      CGPA: {edu.cgpa}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Order indicator */}
              <div className="flex-shrink-0">
                <span className="text-sm text-muted-foreground">#{index + 1}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
