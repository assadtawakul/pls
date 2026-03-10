import { MessageCircle, BarChart3, History, Calendar } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useEmployeeGoals } from "@/hooks/useEmployeeGoals";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { format } from "date-fns";

export default function EmployeeGoals() {
  const { employee, isLoading: employeeLoading } = useCurrentEmployee();
  const { feedbackComments, isLoading } = useEmployeeGoals();

  if (employeeLoading || isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">KPI History</h1>
          <p className="text-muted-foreground">View your performance feedback history</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  // Group feedback by month
  const feedbackByMonth = feedbackComments.reduce((acc, feedback) => {
    const month = feedback.cycle_month 
      ? format(new Date(feedback.cycle_month), "MMMM yyyy")
      : "Undated";
    if (!acc[month]) {
      acc[month] = [];
    }
    acc[month].push(feedback);
    return acc;
  }, {} as Record<string, typeof feedbackComments>);

  const months = Object.keys(feedbackByMonth).sort((a, b) => {
    if (a === "Undated") return 1;
    if (b === "Undated") return -1;
    return new Date(b).getTime() - new Date(a).getTime();
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <History className="h-8 w-8 text-primary" />
          KPI History
        </h1>
        <p className="text-muted-foreground">
          Manager feedback comments from monthly performance reviews
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Feedback Received</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{feedbackComments.length}</div>
            <p className="text-sm text-muted-foreground mt-1">
              Comments from your manager
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Review Months</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{months.filter(m => m !== "Undated").length}</div>
            <p className="text-sm text-muted-foreground mt-1">
              Monthly reviews completed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Feedback History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            Feedback Comments History
          </CardTitle>
          <CardDescription>
            Performance feedback rolled out by your manager, organized by month
          </CardDescription>
        </CardHeader>
        <CardContent>
          {feedbackComments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <MessageCircle className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <p className="text-lg font-medium text-muted-foreground">No feedback received yet</p>
              <p className="text-sm text-muted-foreground mt-1 max-w-md">
                Your manager's feedback comments will appear here after they complete monthly performance reviews and roll them out to you.
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-8">
                {months.map((month) => (
                  <div key={month}>
                    {/* Month Header */}
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        <Calendar className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{month}</h3>
                        <p className="text-sm text-muted-foreground">
                          {feedbackByMonth[month].length} feedback{feedbackByMonth[month].length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>

                    {/* Feedback Cards for the Month */}
                    <div className="space-y-3 ml-5 border-l-2 border-border pl-6">
                      {feedbackByMonth[month].map((feedback) => (
                        <div
                          key={feedback.id}
                          className="p-4 rounded-lg border bg-card hover:shadow-sm transition-shadow"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <Badge variant="outline" className="text-xs">
                              {feedback.cycle_month 
                                ? format(new Date(feedback.cycle_month), "MMMM yyyy")
                                : "N/A"}
                            </Badge>
                            {feedback.rolled_out_at && (
                              <span className="text-xs text-muted-foreground">
                                Rolled out {format(new Date(feedback.rolled_out_at), "MMM d, yyyy")}
                              </span>
                            )}
                          </div>
                          
                          <p className="text-sm leading-relaxed text-foreground">
                            {feedback.comments || "No comments provided"}
                          </p>
                        </div>
                      ))}
                    </div>

                    {month !== months[months.length - 1] && (
                      <Separator className="mt-8" />
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Info Note */}
      <Card className="bg-muted/30 border-dashed">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <BarChart3 className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="font-medium">About KPI History</p>
              <p className="text-sm text-muted-foreground mt-1">
                This page shows the performance feedback comments your manager has shared with you. 
                Your manager evaluates your work against KPIs monthly and provides constructive feedback. 
                Star ratings are used internally for analytics and are not displayed here.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
