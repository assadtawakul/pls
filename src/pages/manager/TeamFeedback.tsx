import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useManagerTeam } from "@/hooks/useManagerTeam";
import { useTeamFeedback } from "@/hooks/useTeamFeedback";
import { toast } from "sonner";
import { format, startOfMonth } from "date-fns";
import { MessageSquare, Send, Users, Clock, CheckCircle, Percent, Star, AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { getKpisForDesignation } from "@/lib/designations";

// Check if within feedback window (1st-10th of month)
const isWithinFeedbackWindow = () => {
  const today = new Date();
  const dayOfMonth = today.getDate();
  return dayOfMonth >= 1 && dayOfMonth <= 10;
};

// Star rating component
function StarRating({ value, onChange, readonly = false }: { value: number; onChange?: (val: number) => void; readonly?: boolean }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          className={cn(
            "transition-all",
            readonly ? "cursor-default" : "cursor-pointer hover:scale-110",
            star <= value ? "text-amber-500" : "text-muted-foreground/30"
          )}
        >
          <Star className={cn("h-5 w-5", star <= value && "fill-current")} />
        </button>
      ))}
    </div>
  );
}

export default function ManagerTeamFeedback() {
  const { teamMembers, isLoading: teamLoading } = useManagerTeam();
  const { feedbacks, createFeedback, isLoading: feedbackLoading } = useTeamFeedback();
  
  const [selectedMember, setSelectedMember] = useState<typeof teamMembers[number] | null>(null);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [kpiRatings, setKpiRatings] = useState<Record<string, number>>({});

  const currentMonth = format(startOfMonth(new Date()), "yyyy-MM");
  const showFeedbackAlert = isWithinFeedbackWindow();
  const isLoading = teamLoading || feedbackLoading;

  // Get feedback entries for current month
  const currentMonthFeedbacks = useMemo(() => {
    return feedbacks.filter(f => f.feedback_month?.startsWith(currentMonth));
  }, [feedbacks, currentMonth]);

  // Calculate pending and completed
  const completedMemberIds = new Set(currentMonthFeedbacks.map(f => f.to_employee_id));
  
  const pendingMembers = teamMembers.filter(m => !completedMemberIds.has(m.id));
  const completedMembers = teamMembers.filter(m => completedMemberIds.has(m.id));

  // Stats
  const stats = {
    total: teamMembers.length,
    pending: pendingMembers.length,
    completed: completedMembers.length,
    completionPercent: teamMembers.length > 0 
      ? Math.round((completedMembers.length / teamMembers.length) * 100) 
      : 0,
  };

  const handleOpenFeedback = (member: typeof teamMembers[number]) => {
    setSelectedMember(member);
    setFeedbackComment("");
    
    // Initialize KPI ratings based on designation
    const kpis = getKpisForDesignation(member.designation || "");
    const initialRatings: Record<string, number> = {};
    kpis.forEach((_, idx) => {
      initialRatings[`kpi_${idx}`] = 3;
    });
    setKpiRatings(initialRatings);
  };

  const handleSubmitFeedback = async () => {
    if (!selectedMember || !feedbackComment.trim()) {
      toast.error("Please enter feedback");
      return;
    }

    // Build ratings array from KPI state
    const kpis = getKpisForDesignation(selectedMember.designation || "");
    const ratings = kpis.map((kpi, idx) => ({
      kpi_name: kpi.name,
      star_rating: kpiRatings[`kpi_${idx}`] || 3,
    }));

    try {
      await createFeedback.mutateAsync({
        to_employee_id: selectedMember.id,
        feedback_month: `${currentMonth}-01`,
        content: feedbackComment.trim(),
        ratings,
      });
      setFeedbackComment("");
      setSelectedMember(null);
      setKpiRatings({});
      toast.success("Feedback submitted successfully");
    } catch (error) {
      toast.error("Failed to submit feedback");
    }
  };

  const currentKpis = selectedMember ? getKpisForDesignation(selectedMember.designation || "") : [];

  const renderMemberCard = (member: typeof teamMembers[number], isCompleted: boolean) => (
    <Card 
      key={member.id} 
      className={cn(
        "cursor-pointer transition-all hover:shadow-md",
        isCompleted 
          ? "border-green-500/30 bg-green-500/5" 
          : "border-amber-500/30 bg-amber-500/5 hover:border-amber-500/50"
      )}
      onClick={() => !isCompleted && handleOpenFeedback(member)}
    >
      <CardContent className="pt-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={member.avatar_url || undefined} />
            <AvatarFallback>
              {member.first_name?.[0]}{member.last_name?.[0]}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">
              {member.first_name} {member.last_name}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {member.designation || "No designation"}
            </p>
          </div>
          <Button 
            size="sm" 
            variant={isCompleted ? "outline" : "default"}
            className={cn(
              isCompleted && "border-green-500 text-green-600 hover:bg-green-500/10"
            )}
            onClick={(e) => {
              e.stopPropagation();
              if (!isCompleted) handleOpenFeedback(member);
            }}
          >
            {isCompleted ? (
              <>
                <CheckCircle className="h-4 w-4 mr-1" />
                Done
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-1" />
                Submit
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Team Feedback</h1>
        <p className="text-muted-foreground">
          Provide monthly feedback to your team members
        </p>
      </div>

      {/* Feedback Window Alert */}
      {showFeedbackAlert && stats.pending > 0 && (
        <Card className="border-amber-500/50 bg-gradient-to-r from-amber-500/10 to-amber-500/5">
          <CardContent className="pt-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20">
              <AlertCircle className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="font-medium text-amber-700 dark:text-amber-400">
                Feedback Window Open!
              </p>
              <p className="text-sm text-muted-foreground">
                Submit feedback for {stats.pending} team member{stats.pending !== 1 ? "s" : ""} by the 10th of this month.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-500/5 border-blue-500/20">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total Members</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500/10 to-amber-500/5 border-amber-500/20">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <Clock className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-green-500/10 to-green-500/5 border-green-500/20">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/20">
                <CheckCircle className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.completed}</p>
                <p className="text-xs text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border-purple-500/20">
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Percent className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.completionPercent}%</p>
                <p className="text-xs text-muted-foreground">Completion</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Feedback */}
        <Card className="border-amber-500/30">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/20">
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              <CardTitle className="text-lg">Pending Feedback</CardTitle>
              {pendingMembers.length > 0 && (
                <Badge variant="outline" className="ml-auto bg-amber-500/10 text-amber-600 border-amber-500/30">
                  {pendingMembers.length}
                </Badge>
              )}
            </div>
            <CardDescription>
              Team members awaiting your feedback for {format(new Date(), "MMMM yyyy")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[400px] overflow-y-auto">
            {pendingMembers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-500 opacity-50" />
                <p>All feedback submitted!</p>
              </div>
            ) : (
              pendingMembers.map(member => renderMemberCard(member, false))
            )}
          </CardContent>
        </Card>

        {/* Completed Feedback */}
        <Card className="border-green-500/30">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-green-500/20">
                <CheckCircle className="h-4 w-4 text-green-600" />
              </div>
              <CardTitle className="text-lg">Completed Feedback</CardTitle>
              {completedMembers.length > 0 && (
                <Badge variant="outline" className="ml-auto bg-green-500/10 text-green-600 border-green-500/30">
                  {completedMembers.length}
                </Badge>
              )}
            </div>
            <CardDescription>
              Feedback submitted for {format(new Date(), "MMMM yyyy")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[400px] overflow-y-auto">
            {completedMembers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No feedback submitted yet</p>
              </div>
            ) : (
              completedMembers.map(member => renderMemberCard(member, true))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Feedback Modal */}
      <Dialog open={!!selectedMember} onOpenChange={(open) => !open && setSelectedMember(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {selectedMember && (
                <>
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={selectedMember.avatar_url || undefined} />
                    <AvatarFallback>
                      {selectedMember.first_name?.[0]}{selectedMember.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p>{selectedMember.first_name} {selectedMember.last_name}</p>
                    <p className="text-sm font-normal text-muted-foreground">
                      {selectedMember.designation || "No designation"}
                    </p>
                  </div>
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              Provide feedback for {format(new Date(), "MMMM yyyy")}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* KPI Ratings */}
            {currentKpis.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium">KPI Ratings</p>
                <div className="space-y-3 max-h-[200px] overflow-y-auto pr-2">
                  {currentKpis.map((kpi, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{kpi.name}</p>
                        <p className="text-xs text-muted-foreground">Weight: {kpi.weight}%</p>
                      </div>
                      <StarRating
                        value={kpiRatings[`kpi_${idx}`] || 3}
                        onChange={(val) => setKpiRatings(prev => ({ ...prev, [`kpi_${idx}`]: val }))}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Comment */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Comments</label>
              <Textarea
                placeholder="Enter your feedback for this team member..."
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedMember(null)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitFeedback} 
              disabled={createFeedback.isPending}
              className="gap-2"
            >
              <Send className="h-4 w-4" />
              Submit Feedback
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
