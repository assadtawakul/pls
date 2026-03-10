import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Filter, Check, Archive, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { format } from "date-fns";
import { toast } from "sonner";
import DepartmentPage from "../DepartmentPage";

interface GeneralFeedback {
  id: string;
  organization_id: string;
  employee_id: string;
  type: string;
  message: string;
  status: string;
  created_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  employee?: {
    first_name: string;
    last_name: string;
    designation: string | null;
  };
}

const typeColors: Record<string, string> = {
  suggestion: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  complaint: "bg-red-500/10 text-red-600 border-red-500/20",
  appreciation: "bg-green-500/10 text-green-600 border-green-500/20",
  other: "bg-muted text-muted-foreground",
};

const statusColors: Record<string, string> = {
  new: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  reviewed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  archived: "bg-muted text-muted-foreground",
};

export default function HRGeneralFeedback() {
  const { organization } = useUserOrganization();
  const { employee } = useCurrentEmployee();
  const queryClient = useQueryClient();
  
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedFeedback, setSelectedFeedback] = useState<GeneralFeedback | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");
  const [confirmReview, setConfirmReview] = useState(false);

  const { data: feedbacks = [], isLoading } = useQuery({
    queryKey: ["general-feedback", organization?.id, typeFilter, statusFilter],
    queryFn: async () => {
      if (!organization?.id) return [];

      let query = supabase
        .from("general_feedback")
        .select(`
          *,
          employee:employees!general_feedback_employee_id_fkey(first_name, last_name, designation)
        `)
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: false });

      if (typeFilter !== "all") query = query.eq("type", typeFilter);
      if (statusFilter !== "all") query = query.eq("status", statusFilter);

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as GeneralFeedback[];
    },
    enabled: !!organization?.id,
  });

  const updateFeedback = useMutation({
    mutationFn: async ({ id, status, review_notes }: { id: string; status: string; review_notes?: string }) => {
      const updateData: Record<string, unknown> = { status };
      if (review_notes !== undefined) updateData.review_notes = review_notes;
      if (employee?.id) {
        updateData.reviewed_by = employee.id;
        updateData.reviewed_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from("general_feedback")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["general-feedback"] });
      toast.success("Feedback updated successfully");
      setSelectedFeedback(null);
      setReviewNotes("");
    },
    onError: (error: Error) => {
      toast.error("Failed to update feedback", { description: error.message });
    },
  });

  const handleMarkReviewed = (feedback: GeneralFeedback) => {
    setSelectedFeedback(feedback);
    setReviewNotes(feedback.review_notes || "");
  };

  const handleSubmitReview = () => {
    if (!selectedFeedback) return;
    if (!reviewNotes || reviewNotes.trim().length < 5) {
      toast.error("Please add review notes (at least 5 characters)");
      return;
    }
    setConfirmReview(true);
  };

  const handleConfirmReview = () => {
    if (!selectedFeedback) return;
    updateFeedback.mutate({
      id: selectedFeedback.id,
      status: "reviewed",
      review_notes: reviewNotes,
    });
    setConfirmReview(false);
  };

  const handleArchive = (id: string) => {
    updateFeedback.mutate({ id, status: "archived" });
  };

  const stats = {
    total: feedbacks.length,
    new: feedbacks.filter(f => f.status === "new").length,
    reviewed: feedbacks.filter(f => f.status === "reviewed").length,
    archived: feedbacks.filter(f => f.status === "archived").length,
  };

  return (
    <DepartmentPage
      title="General Feedback"
      description="View and manage feedback submitted by employees"
      icon={MessageCircle}
      department="hr"
    >
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-bold">{stats.total}</p>
              <p className="text-sm text-muted-foreground">Total</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-bold text-amber-600">{stats.new}</p>
              <p className="text-sm text-muted-foreground">New</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-bold text-blue-600">{stats.reviewed}</p>
              <p className="text-sm text-muted-foreground">Reviewed</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-bold text-muted-foreground">{stats.archived}</p>
              <p className="text-sm text-muted-foreground">Archived</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">Filters:</span>
              </div>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="suggestion">Suggestion</SelectItem>
                  <SelectItem value="complaint">Complaint</SelectItem>
                  <SelectItem value="appreciation">Appreciation</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="reviewed">Reviewed</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            ) : feedbacks.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No feedback found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {feedbacks.map((feedback) => (
                    <TableRow key={feedback.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="text-xs">
                              {feedback.employee?.first_name?.[0]}{feedback.employee?.last_name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">
                              {feedback.employee?.first_name} {feedback.employee?.last_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {feedback.employee?.designation}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={typeColors[feedback.type]}>
                          {feedback.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[300px]">
                        <p className="truncate">{feedback.message}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusColors[feedback.status]}>
                          {feedback.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(new Date(feedback.created_at), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button 
                                size="sm" 
                                variant="ghost"
                                onClick={() => handleMarkReviewed(feedback)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>View & Review</TooltipContent>
                          </Tooltip>
                          {feedback.status !== "archived" && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleArchive(feedback.id)}
                                >
                                  <Archive className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Archive</TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Review Modal */}
        <Dialog open={!!selectedFeedback} onOpenChange={(open) => !open && setSelectedFeedback(null)}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Review Feedback</DialogTitle>
              <DialogDescription>
                View feedback details and add review notes
              </DialogDescription>
            </DialogHeader>
            {selectedFeedback && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>
                      {selectedFeedback.employee?.first_name?.[0]}{selectedFeedback.employee?.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">
                      {selectedFeedback.employee?.first_name} {selectedFeedback.employee?.last_name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(selectedFeedback.created_at), "PPP")}
                    </p>
                  </div>
                  <Badge variant="outline" className={`ml-auto ${typeColors[selectedFeedback.type]}`}>
                    {selectedFeedback.type}
                  </Badge>
                </div>

                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm">{selectedFeedback.message}</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="review-notes">Review Notes</Label>
                  <Textarea
                    id="review-notes"
                    placeholder="Add notes about this feedback..."
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    rows={4}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedFeedback(null)}>
                Cancel
              </Button>
              <Button onClick={handleSubmitReview} disabled={updateFeedback.isPending || !reviewNotes || reviewNotes.trim().length < 5}>
                {selectedFeedback?.status === "reviewed" ? "Update" : "Mark as Reviewed"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Confirm Review Dialog */}
        <AlertDialog open={confirmReview} onOpenChange={setConfirmReview}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Review</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to mark this feedback as reviewed?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmReview}>
                Mark as Reviewed
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DepartmentPage>
  );
}
