import { useState } from "react";
import { MessageCircle, Loader2, ThumbsUp, ThumbsDown, Star, Filter, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useTeamFeedback } from "@/hooks/useTeamFeedback";

export default function DirectorTeamFeedback() {
  const { feedbacks, pmFeedbackQueue, isLoading, isPmQueueLoading, reviewFeedback } = useTeamFeedback({ forOpsReview: true });
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedFeedback, setSelectedFeedback] = useState<typeof pmFeedbackQueue[0] | null>(null);

  // Use the PM feedback queue for ops/director review
  const allFeedback = pmFeedbackQueue;

  const filteredFeedback = allFeedback.filter(f => {
    if (filterStatus !== "all" && f.status !== filterStatus) return false;
    return true;
  });

  const submittedCount = allFeedback.filter(f => f.status === "submitted").length;
  const reviewedCount = allFeedback.filter(f => f.status === "reviewed").length;
  const completedCount = allFeedback.filter(f => f.status === "completed").length;

  const handleMarkReviewed = async (id: string) => {
    try {
      await reviewFeedback.mutateAsync({ feedbackId: id });
      setSelectedFeedback(null);
    } catch (error) {
      console.error("Failed to mark as reviewed:", error);
    }
  };

  const handleMarkCompleted = async (id: string) => {
    try {
      await reviewFeedback.mutateAsync({ feedbackId: id, markCompleted: true });
      setSelectedFeedback(null);
    } catch (error) {
      console.error("Failed to mark as completed:", error);
    }
  };

  const statusConfig = {
    submitted: { color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
    reviewed: { color: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
    completed: { color: "bg-green-500/10 text-green-600 border-green-500/20" },
    draft: { color: "bg-gray-500/10 text-gray-600 border-gray-500/20" },
  };

  const columns = [
    {
      key: "from",
      header: "From (Manager)",
      render: (item: typeof allFeedback[0]) => (
        <AvatarCell 
          name={item.from_employee ? `${item.from_employee.first_name} ${item.from_employee.last_name}` : "Unknown"} 
        />
      ),
    },
    {
      key: "to",
      header: "Regarding (Employee)",
      render: (item: typeof allFeedback[0]) => (
        <AvatarCell 
          name={item.to_employee ? `${item.to_employee.first_name} ${item.to_employee.last_name}` : "Unknown"} 
        />
      ),
    },
    {
      key: "feedback_month",
      header: "Month",
      render: (item: typeof allFeedback[0]) => (
        <Badge variant="outline">{item.feedback_month}</Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: typeof allFeedback[0]) => (
        <Badge variant="outline" className={statusConfig[item.status as keyof typeof statusConfig]?.color || ""}>
          {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
        </Badge>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (item: typeof allFeedback[0]) => new Date(item.created_at).toLocaleDateString(),
    },
    {
      key: "actions",
      header: "",
      render: (item: typeof allFeedback[0]) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedFeedback(item)}>
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  if (isLoading || isPmQueueLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <MessageCircle className="h-8 w-8 text-primary" />
          Team Feedback
        </h1>
        <p className="text-muted-foreground">Review manager feedback submissions</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CleanStatCard label="Total Feedback" value={allFeedback.length} icon={<MessageCircle className="h-5 w-5" />} />
        <CleanStatCard label="Submitted" value={submittedCount} color="warning" icon={<Star className="h-5 w-5" />} />
        <CleanStatCard label="Reviewed" value={reviewedCount} color="info" icon={<Eye className="h-5 w-5" />} />
        <CleanStatCard label="Completed" value={completedCount} color="success" icon={<ThumbsUp className="h-5 w-5" />} />
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[130px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="reviewed">Reviewed</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredFeedback.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="font-medium">No feedback found</p>
            <p className="text-sm">Manager feedback submissions will appear here</p>
          </CardContent>
        </Card>
      ) : (
        <CleanTable
          data={filteredFeedback}
          columns={columns}
          searchable
          searchKey="feedback_month"
          searchPlaceholder="Search feedback..."
          emptyMessage="No feedback found"
        />
      )}

      {/* View Feedback Dialog */}
      <Dialog open={!!selectedFeedback} onOpenChange={() => setSelectedFeedback(null)}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Feedback Details</DialogTitle>
            <DialogDescription>Review feedback submission</DialogDescription>
          </DialogHeader>
          
          {selectedFeedback && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">From (Manager)</p>
                  <p className="font-medium">
                    {selectedFeedback.from_employee 
                      ? `${selectedFeedback.from_employee.first_name} ${selectedFeedback.from_employee.last_name}`
                      : "Unknown"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Regarding (Employee)</p>
                  <p className="font-medium">
                    {selectedFeedback.to_employee 
                      ? `${selectedFeedback.to_employee.first_name} ${selectedFeedback.to_employee.last_name}`
                      : "Unknown"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Month</p>
                  <p className="font-medium">{selectedFeedback.feedback_month}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">{new Date(selectedFeedback.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-muted-foreground">Content</p>
                <p className="mt-1 p-3 bg-muted rounded-md">{selectedFeedback.content}</p>
              </div>

              {selectedFeedback.review_notes && (
                <div>
                  <p className="text-sm text-muted-foreground">Review Notes</p>
                  <p className="mt-1 p-3 bg-muted rounded-md">{selectedFeedback.review_notes}</p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-4">
                {selectedFeedback.status === "submitted" && (
                  <Button 
                    onClick={() => handleMarkReviewed(selectedFeedback.id)}
                    disabled={reviewFeedback.isPending}
                  >
                    Mark as Reviewed
                  </Button>
                )}
                {selectedFeedback.status !== "completed" && (
                  <Button 
                    variant="outline" 
                    onClick={() => handleMarkCompleted(selectedFeedback.id)}
                    disabled={reviewFeedback.isPending}
                  >
                    Mark as Completed
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
