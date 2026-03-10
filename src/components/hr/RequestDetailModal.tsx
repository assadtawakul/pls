import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Clock, 
  FileText, 
  Calendar, 
  Check, 
  X, 
  User,
  Briefcase,
  MessageSquare
} from "lucide-react";

interface RequestDetailModalProps {
  request: {
    id: string;
    type: string;
    title: string;
    description: string | null;
    status: string;
    start_date: string | null;
    end_date: string | null;
    created_at: string;
    employees?: {
      first_name: string;
      last_name: string;
      email: string;
      designation?: string | null;
      avatar_url?: string | null;
    };
  } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  isApproving?: boolean;
  isRejecting?: boolean;
  typeConfig?: Record<string, { label: string; icon: any }>;
}

const typeLabels: Record<string, string> = {
  leave: "Leave Request",
  wfh: "Work From Home",
  equipment: "Equipment Request",
  training: "Training Request",
  half_day: "Half Day",
  work_on_holiday: "Work on Holiday",
  profile_change: "Profile Change",
  time_change: "Time Change",
  experience_letter: "Experience Letter",
  field_work: "Field Work",
  insurance_update: "Insurance Update",
  insurance_cancel: "Insurance Cancel",
  engagement_change: "Engagement Change",
  add_hours: "Add Hours",
  resource_shifting: "Resource Shifting",
  create_project: "Create Project",
  allocate_project: "Allocate Project",
  deallocate_project: "De-allocate Project",
  other: "Other",
};

const statusConfig: Record<string, { color: string; label: string }> = {
  pending: { color: "bg-amber-500/10 text-amber-600 border-amber-500/20", label: "Pending" },
  approved: { color: "bg-green-500/10 text-green-600 border-green-500/20", label: "Approved" },
  rejected: { color: "bg-red-500/10 text-red-600 border-red-500/20", label: "Rejected" },
};

export function RequestDetailModal({
  request,
  open,
  onOpenChange,
  onApprove,
  onReject,
  isApproving,
  isRejecting,
}: RequestDetailModalProps) {
  if (!request) return null;

  const employee = request.employees;
  const status = statusConfig[request.status] || statusConfig.pending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Request Details
          </DialogTitle>
          <DialogDescription>
            {typeLabels[request.type] || request.type}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Status Badge */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Status</span>
            <Badge className={status.color}>{status.label}</Badge>
          </div>

          <Separator />

          {/* Employee Info */}
          {employee && (
            <>
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={employee.avatar_url || undefined} />
                  <AvatarFallback>
                    {employee.first_name[0]}{employee.last_name[0]}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{employee.first_name} {employee.last_name}</p>
                  <p className="text-sm text-muted-foreground">{employee.email}</p>
                </div>
              </div>

              {employee.designation && (
                <div className="flex items-center gap-2 text-sm">
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                  <span>{employee.designation}</span>
                </div>
              )}

              <Separator />
            </>
          )}

          {/* Request Title */}
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-1">Title</h4>
            <p className="font-medium">{request.title}</p>
          </div>

          {/* Description */}
          {request.description && (
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Description
              </h4>
              <p className="text-sm bg-muted/50 p-3 rounded-lg">{request.description}</p>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            {request.start_date && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Start Date
                </h4>
                <p className="text-sm">{format(new Date(request.start_date), "MMM d, yyyy")}</p>
              </div>
            )}
            {request.end_date && (
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  End Date
                </h4>
                <p className="text-sm">{format(new Date(request.end_date), "MMM d, yyyy")}</p>
              </div>
            )}
          </div>

          {/* Submitted Date */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span>Submitted {format(new Date(request.created_at), "MMM d, yyyy 'at' h:mm a")}</span>
          </div>
        </div>

        <DialogFooter>
          {request.status === "pending" && onApprove && onReject ? (
            <>
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => onReject(request.id)}
                disabled={isRejecting}
              >
                <X className="h-4 w-4 mr-2" />
                Reject
              </Button>
              <Button
                className="bg-green-600 hover:bg-green-700"
                onClick={() => onApprove(request.id)}
                disabled={isApproving}
              >
                <Check className="h-4 w-4 mr-2" />
                Approve
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
