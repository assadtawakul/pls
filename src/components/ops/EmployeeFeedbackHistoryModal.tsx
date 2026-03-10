import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Star, TrendingUp, TrendingDown, Minus, Loader2, MessageSquare, Calendar } from "lucide-react";
import { useEmployeeFeedbackHistory } from "@/hooks/useEmployeeFeedbackHistory";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface EmployeeFeedbackHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: {
    id: string;
    first_name: string;
    last_name: string;
    designation?: string | null;
    avatar_url?: string | null;
    employee_code?: string;
  } | null;
}

function StarRatingDisplay({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            "h-4 w-4",
            star <= value ? "text-warning fill-current" : "text-muted-foreground/30"
          )}
        />
      ))}
    </div>
  );
}

function getRatingColor(rating: number): string {
  if (rating >= 4) return "bg-success/10 text-success border-success/20";
  if (rating >= 3) return "bg-warning/10 text-warning border-warning/20";
  return "bg-destructive/10 text-destructive border-destructive/20";
}

function getTrendIcon(trend: "up" | "down" | "stable") {
  switch (trend) {
    case "up":
      return <TrendingUp className="h-4 w-4 text-success" />;
    case "down":
      return <TrendingDown className="h-4 w-4 text-destructive" />;
    default:
      return <Minus className="h-4 w-4 text-muted-foreground" />;
  }
}

export function EmployeeFeedbackHistoryModal({ open, onOpenChange, employee }: EmployeeFeedbackHistoryModalProps) {
  const { feedbackHistory, stats, isLoading } = useEmployeeFeedbackHistory(employee?.id || null);

  if (!employee) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarImage src={employee.avatar_url || ""} />
              <AvatarFallback className="text-lg bg-primary/10 text-primary">
                {employee.first_name?.[0]}{employee.last_name?.[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <DialogTitle className="text-xl">
                {employee.first_name} {employee.last_name}
              </DialogTitle>
              <p className="text-sm text-muted-foreground">{employee.designation || "Employee"}</p>
              {employee.employee_code && (
                <Badge variant="outline" className="mt-1 text-xs">{employee.employee_code}</Badge>
              )}
            </div>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {/* Stats Summary */}
            <div className="grid grid-cols-3 gap-4 mt-4">
              <Card>
                <CardContent className="pt-4 pb-3 text-center">
                  <div className="text-2xl font-bold text-primary">{stats.totalFeedbacks}</div>
                  <p className="text-xs text-muted-foreground">Total Reviews</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 pb-3 text-center">
                  <div className="text-2xl font-bold text-primary">
                    {stats.averageRating > 0 ? stats.averageRating.toFixed(1) : "—"}
                  </div>
                  <p className="text-xs text-muted-foreground">Avg Rating</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 pb-3 text-center">
                  <div className="flex items-center justify-center gap-2">
                    {getTrendIcon(stats.trend)}
                    <span className="text-sm font-medium capitalize">{stats.trend}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Trend</p>
                </CardContent>
              </Card>
            </div>

            <Separator className="my-4" />

            {/* Feedback History */}
            <ScrollArea className="flex-1 max-h-[400px]">
              {feedbackHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <MessageSquare className="h-12 w-12 text-muted-foreground/40 mb-4" />
                  <p className="text-muted-foreground">No feedback history available</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    Feedback will appear here once submitted
                  </p>
                </div>
              ) : (
                <div className="space-y-4 pr-4">
                  {feedbackHistory.map((feedback) => (
                    <Card key={feedback.id} className="overflow-hidden">
                      <CardHeader className="py-3 px-4 bg-muted/30">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <Badge variant="secondary">
                              {feedback.month ? format(new Date(feedback.month), "MMMM yyyy") : "Unknown"}
                            </Badge>
                          </div>
                          <Badge className={cn("border", getRatingColor(feedback.average_rating))}>
                            {feedback.average_rating.toFixed(1)} ★
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Feedback by: {feedback.manager_name}
                        </p>
                      </CardHeader>
                      <CardContent className="py-4">
                        {/* KPI Ratings */}
                        {feedback.ratings.length > 0 && (
                          <div className="space-y-2 mb-4">
                            {feedback.ratings.map((rating, idx) => (
                              <div key={idx} className="flex items-center justify-between">
                                <span className="text-sm text-muted-foreground">{rating.kpi_name}</span>
                                <StarRatingDisplay value={rating.star_rating} />
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Comment */}
                        {feedback.comment && (
                          <>
                            <Separator className="my-3" />
                            <div className="mt-3">
                              <p className="text-xs font-medium text-muted-foreground mb-1">Manager's Comment</p>
                              <p className="text-sm">{feedback.comment}</p>
                            </div>
                          </>
                        )}

                        {/* Submitted date */}
                        {feedback.submitted_at && (
                          <p className="text-xs text-muted-foreground mt-3">
                            Submitted: {format(new Date(feedback.submitted_at), "MMM d, yyyy")}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
