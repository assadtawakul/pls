import { useState } from "react";
import { MessageCircle, Send, Loader2, Star, TrendingUp, TrendingDown, Minus, Calendar, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useEmployeeFeedbackHistory } from "@/hooks/useEmployeeFeedbackHistory";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";

export default function EmployeeFeedback() {
  const { toast } = useToast();
  const { employee } = useCurrentEmployee();
  const { organization } = useUserOrganization();
  const { feedbackHistory, stats, isLoading } = useEmployeeFeedbackHistory(employee?.id || null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    type: "",
    message: "",
  });
  const [formErrors, setFormErrors] = useState<string[]>([]);

  const validate = (): string[] => {
    const errors: string[] = [];
    if (!formData.type) errors.push("Feedback type is required");
    if (formData.message.trim().length < 10) errors.push("Message must be at least 10 characters");
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors = validate();
    setFormErrors(errors);
    if (errors.length > 0) return;

    if (!employee?.id || !organization?.id) {
      toast({ title: "Error", description: "Unable to submit feedback", variant: "destructive" });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const { error } = await supabase
        .from("general_feedback")
        .insert({
          organization_id: organization.id,
          employee_id: employee.id,
          type: formData.type,
          message: formData.message,
        });

      if (error) throw error;

      toast({
        title: "Feedback Submitted",
        description: "Thank you for your feedback! HR will review it shortly.",
      });
      
      setFormData({ type: "", message: "" });
      setFormErrors([]);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to submit feedback",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRatingColor = (rating: number) => {
    if (rating >= 4) return "text-green-600";
    if (rating >= 3) return "text-yellow-600";
    return "text-red-600";
  };

  const TrendIcon = stats.trend === "up" ? TrendingUp : stats.trend === "down" ? TrendingDown : Minus;
  const trendColor = stats.trend === "up" ? "text-green-600" : stats.trend === "down" ? "text-red-600" : "text-muted-foreground";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Feedback</h1>
        <p className="text-muted-foreground">View your performance feedback and submit suggestions</p>
      </div>

      <Tabs defaultValue="received" className="space-y-6">
        <TabsList>
          <TabsTrigger value="received" className="gap-2">
            <Star className="h-4 w-4" />
            Performance Feedback
          </TabsTrigger>
          <TabsTrigger value="submit" className="gap-2">
            <Send className="h-4 w-4" />
            Submit Feedback
          </TabsTrigger>
        </TabsList>

        {/* Received Feedback Tab */}
        <TabsContent value="received" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Average Rating</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                  <span className="text-2xl font-bold">
                    {stats.totalFeedbacks > 0 ? stats.averageRating.toFixed(1) : "N/A"}
                  </span>
                  {stats.totalFeedbacks > 0 && <span className="text-muted-foreground">/ 5</span>}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Reviews</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <TrendIcon className={`h-5 w-5 ${trendColor}`} />
                  <span className="text-2xl font-bold">{stats.totalFeedbacks}</span>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Latest Review</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-muted-foreground" />
                  <span className="text-lg font-medium">
                    {feedbackHistory[0]?.month 
                      ? format(new Date(feedbackHistory[0].month + "-01"), "MMM yyyy")
                      : "No reviews yet"}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Feedback History
              </CardTitle>
              <CardDescription>Your performance reviews from managers</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <Skeleton key={i} className="h-24 w-full" />
                  ))}
                </div>
              ) : feedbackHistory.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No feedback received yet</p>
                  <p className="text-sm">Your manager's feedback will appear here</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {feedbackHistory.map((entry) => (
                    <div key={entry.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Badge variant="outline">
                            {entry.month 
                              ? format(new Date(entry.month + "-01"), "MMMM yyyy")
                              : "N/A"}
                          </Badge>
                          <div className="flex items-center gap-1">
                            <Star className={`h-4 w-4 ${getRatingColor(entry.average_rating)} fill-current`} />
                            <span className={`font-semibold ${getRatingColor(entry.average_rating)}`}>
                              {entry.average_rating > 0 ? entry.average_rating.toFixed(1) : "N/A"}
                            </span>
                          </div>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          By: {entry.manager_name}
                        </div>
                      </div>
                      
                      {entry.comment && (
                        <div className="bg-muted/50 rounded-md p-3">
                          <p className="text-sm font-medium mb-1">Manager Comments:</p>
                          <p className="text-sm text-muted-foreground">{entry.comment}</p>
                        </div>
                      )}

                      {entry.ratings && entry.ratings.length > 0 && (
                        <div className="pt-2 border-t">
                          <p className="text-xs font-medium text-muted-foreground mb-2">KPI Breakdown:</p>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                            {entry.ratings.slice(0, 6).map((kpi, idx) => (
                              <div key={idx} className="flex items-center justify-between text-xs bg-background rounded px-2 py-1">
                                <span className="truncate">{kpi.kpi_name}</span>
                                <span className="font-medium ml-2">{kpi.star_rating}/5</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Submit Feedback Tab */}
        <TabsContent value="submit">
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Submit Feedback
              </CardTitle>
              <CardDescription>Share your thoughts and suggestions with the organization</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Feedback Type <span className="text-destructive">*</span></Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => { setFormData({ ...formData, type: value }); setFormErrors([]); }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select feedback type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="suggestion">Suggestion</SelectItem>
                      <SelectItem value="complaint">Complaint</SelectItem>
                      <SelectItem value="appreciation">Appreciation</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Your Feedback <span className="text-destructive">*</span></Label>
                  <Textarea
                    id="message"
                    placeholder="Share your thoughts (min 10 characters)..."
                    rows={6}
                    value={formData.message}
                    onChange={(e) => { setFormData({ ...formData, message: e.target.value }); setFormErrors([]); }}
                    maxLength={1000}
                  />
                  <p className="text-xs text-muted-foreground">{formData.message.length}/1000 characters</p>
                </div>

                {formErrors.length > 0 && (
                  <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 space-y-1">
                    {formErrors.map((err, i) => (
                      <p key={i} className="text-xs text-destructive flex items-center gap-1">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        {err}
                      </p>
                    ))}
                  </div>
                )}

                <Button 
                  type="submit" 
                  disabled={isSubmitting || !formData.type || formData.message.trim().length < 10} 
                  className="w-full"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Submit Feedback
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
