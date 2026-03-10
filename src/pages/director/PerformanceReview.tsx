import { useState } from "react";
import { ClipboardCheck, Loader2, Eye, Filter } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useEmployeeMonthlyFeedback } from "@/hooks/useEmployeeMonthlyFeedback";
import { format } from "date-fns";

export default function DirectorPerformanceReview() {
  const { feedbackEntries, isLoading } = useEmployeeMonthlyFeedback();
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedReview, setSelectedReview] = useState<any>(null);

  const reviews = feedbackEntries || [];

  const filteredReviews = reviews.filter((r: any) => {
    if (filterStatus !== "all" && r.status !== filterStatus) return false;
    return true;
  });

  const pendingCount = reviews.filter((r: any) => r.status === "pending").length;
  const submittedCount = reviews.filter((r: any) => r.status === "submitted").length;
  const completedCount = reviews.filter((r: any) => r.status === "completed").length;

  const columns = [
    {
      key: "employee_id",
      header: "Employee",
      render: (item: any) => (
        <AvatarCell 
          name={item.employee ? `${item.employee.first_name} ${item.employee.last_name}` : "Unknown"} 
          subtitle={item.employee?.department?.toUpperCase() || ""} 
        />
      ),
    },
    {
      key: "created_at",
      header: "Date",
      render: (item: any) => (
        <span className="text-muted-foreground">
          {format(new Date(item.created_at), "MMM d, yyyy")}
        </span>
      ),
    },
    {
      key: "designation_snapshot",
      header: "Designation",
      render: (item: any) => (
        <Badge variant="outline">{item.designation_snapshot || "—"}</Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: any) => (
        <StatusBadge 
          status={item.status?.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) || "Pending"} 
          variant={
            item.status === "completed" || item.status === "reviewed" ? "success" : 
            item.status === "submitted" ? "info" : "warning"
          } 
        />
      ),
    },
    {
      key: "actions",
      header: "",
      render: (item: any) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedReview(item)}>
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  if (isLoading) {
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
          <ClipboardCheck className="h-8 w-8 text-primary" />
          Performance Reviews
        </h1>
        <p className="text-muted-foreground">Review employee performance evaluations</p>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-3">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Note:</span> Performance reviews are conducted by direct managers.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CleanStatCard label="Total Reviews" value={reviews.length} icon={<ClipboardCheck className="h-5 w-5" />} />
        <CleanStatCard label="Pending/Draft" value={pendingCount} color="warning" icon={<ClipboardCheck className="h-5 w-5" />} />
        <CleanStatCard label="Submitted" value={submittedCount} color="info" icon={<ClipboardCheck className="h-5 w-5" />} />
        <CleanStatCard label="Completed" value={completedCount} color="success" icon={<ClipboardCheck className="h-5 w-5" />} />
      </div>

      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="submitted">Submitted</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredReviews.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <ClipboardCheck className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="font-medium">No performance reviews found</p>
          </CardContent>
        </Card>
      ) : (
        <CleanTable data={filteredReviews} columns={columns} searchable searchKey="designation_snapshot" />
      )}

      <Dialog open={!!selectedReview} onOpenChange={() => setSelectedReview(null)}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Performance Review Details</DialogTitle>
            <DialogDescription>
              Review for {selectedReview?.employee?.first_name} {selectedReview?.employee?.last_name}
            </DialogDescription>
          </DialogHeader>
          {selectedReview && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Employee</p>
                  <p className="font-medium">{selectedReview.employee?.first_name} {selectedReview.employee?.last_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Department</p>
                  <p className="font-medium">{selectedReview.employee?.department?.toUpperCase() || "—"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <StatusBadge status={selectedReview.status} variant={selectedReview.status === "completed" ? "success" : "info"} />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium">{format(new Date(selectedReview.created_at), "MMM d, yyyy")}</p>
                </div>
              </div>
              {selectedReview.comment && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Comments</p>
                  <p className="p-3 bg-muted rounded-md text-sm">{selectedReview.comment}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
