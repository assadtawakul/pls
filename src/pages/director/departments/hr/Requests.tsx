import { useState } from "react";
import { 
  MessageSquare, Loader2, Check, X, Clock, FileText, Home, Package, GraduationCap,
  CalendarCheck, UserCog, MapPin, Heart, XCircle, Briefcase, Users, FolderPlus,
  FolderKanban, FolderMinus, GitBranch, Key, Eye
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useRequests } from "@/hooks/useRequests";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { format } from "date-fns";
import { RequestDetailModal } from "@/components/hr/RequestDetailModal";

const typeConfig: Record<string, { label: string; icon: typeof FileText }> = {
  // Core HR types
  leave: { label: "Leave", icon: Clock },
  wfh: { label: "Work From Home", icon: Home },
  equipment: { label: "Equipment", icon: Package },
  training: { label: "Training", icon: GraduationCap },
  other: { label: "Other", icon: FileText },
  // Professional request types
  half_day: { label: "Half Day", icon: Clock },
  work_on_holiday: { label: "Work on Holiday", icon: CalendarCheck },
  profile_change: { label: "Profile Change", icon: UserCog },
  time_change: { label: "Time Change", icon: Clock },
  experience_letter: { label: "Experience Letter", icon: FileText },
  field_work: { label: "Field Work", icon: MapPin },
  insurance_update: { label: "Insurance Update", icon: Heart },
  insurance_cancel: { label: "Insurance Cancel", icon: XCircle },
  engagement_change: { label: "Engagement Change", icon: Briefcase },
  add_hours: { label: "Add Hours", icon: Clock },
  // Manager request types
  resource_shifting: { label: "Resource Shifting", icon: Users },
  create_project: { label: "Create Project", icon: FolderPlus },
  allocate_project: { label: "Allocate Project", icon: FolderKanban },
  deallocate_project: { label: "De-allocate Project", icon: FolderMinus },
  shift_project_to_me: { label: "Shift Project to Me", icon: FolderKanban },
  grant_repo_access: { label: "Repository Access", icon: GitBranch },
  create_repository: { label: "Create Repository", icon: GitBranch },
  grant_jira_access: { label: "JIRA Access", icon: Key },
};

// HR-routed request types
const HR_REQUEST_TYPES = ["insurance_update", "insurance_cancel", "profile_change", "engagement_change"];

export default function HRRequests() {
  const { toast } = useToast();
  const { requests, isLoading, approveRequest, rejectRequest } = useRequests({ targetDepartment: "hr" });
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedRequest, setSelectedRequest] = useState<typeof requests[0] | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ id: string; type: "approve" | "reject" } | null>(null);
  // Also filter by HR request types for backwards compatibility
  const hrRequests = requests.filter(r => 
    HR_REQUEST_TYPES.includes(r.type) || r.target_department === "hr"
  );

  const handleApprove = async (id: string) => {
    setConfirmAction({ id, type: "approve" });
  };

  const handleReject = async (id: string) => {
    setConfirmAction({ id, type: "reject" });
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.type === "approve") {
        await approveRequest.mutateAsync(confirmAction.id);
        toast({ title: "Request Approved" });
      } else {
        await rejectRequest.mutateAsync(confirmAction.id);
        toast({ title: "Request Rejected" });
      }
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setConfirmAction(null);
    }
  };

  const getStatusVariant = (status: string): "success" | "warning" | "destructive" | "muted" => {
    switch (status) {
      case "approved": return "success";
      case "pending": return "warning";
      case "rejected": return "destructive";
      default: return "muted";
    }
  };

  const filteredRequests = hrRequests.filter((r) => 
    statusFilter === "all" || r.status === statusFilter
  );

  const columns = [
    {
      key: "title" as const,
      header: "Request",
      render: (request: typeof requests[0]) => {
        const TypeIcon = typeConfig[request.type]?.icon || FileText;
        return (
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-muted">
              <TypeIcon className="h-4 w-4 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium">{request.title}</p>
              <p className="text-sm text-muted-foreground">
                {typeConfig[request.type]?.label || request.type}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "requested_by" as const,
      header: "Requested By",
      render: (request: typeof requests[0]) => {
        const emp = (request as any).employees;
        return emp ? (
          <AvatarCell name={`${emp.first_name} ${emp.last_name}`} subtitle={emp.email} />
        ) : (
          <span className="text-muted-foreground">Unknown</span>
        );
      },
    },
    {
      key: "start_date" as const,
      header: "Duration",
      render: (request: typeof requests[0]) => (
        <span className="text-muted-foreground">
          {request.start_date ? format(new Date(request.start_date), "MMM d") : "-"}
          {request.end_date && ` - ${format(new Date(request.end_date), "MMM d")}`}
        </span>
      ),
    },
    {
      key: "status" as const,
      header: "Status",
      render: (request: typeof requests[0]) => (
        <StatusBadge status={request.status} variant={getStatusVariant(request.status)} />
      ),
    },
    {
      key: "created_at" as const,
      header: "Submitted",
      render: (request: typeof requests[0]) => (
        <span className="text-muted-foreground">
          {format(new Date(request.created_at), "MMM d, yyyy")}
        </span>
      ),
    },
    {
      key: "view" as const,
      header: "",
      render: (request: typeof requests[0]) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedRequest(request);
          }}
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
    {
      key: "id" as const,
      header: "",
      render: (request: typeof requests[0]) => (
        request.status === "pending" ? (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="text-green-600 hover:text-green-700 hover:bg-green-50"
              onClick={() => handleApprove(request.id)}
              disabled={approveRequest.isPending}
            >
              <Check className="h-4 w-4 mr-1" />
              Approve
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => handleReject(request.id)}
              disabled={rejectRequest.isPending}
            >
              <X className="h-4 w-4 mr-1" />
              Reject
            </Button>
          </div>
        ) : null
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const pendingCount = hrRequests.filter((r) => r.status === "pending").length;
  const approvedCount = hrRequests.filter((r) => r.status === "approved").length;
  const rejectedCount = hrRequests.filter((r) => r.status === "rejected").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Requests</h1>
        <p className="text-muted-foreground">Review and manage employee requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <CleanStatCard label="Total" value={hrRequests.length} icon={<MessageSquare className="h-5 w-5" />} />
        <CleanStatCard label="Pending" value={pendingCount} color="warning" icon={<Clock className="h-5 w-5" />} />
        <CleanStatCard label="Approved" value={approvedCount} color="success" icon={<Check className="h-5 w-5" />} />
        <CleanStatCard label="Rejected" value={rejectedCount} color="destructive" icon={<X className="h-5 w-5" />} />
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px] bg-background">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      {/* Request Detail Modal */}
      <RequestDetailModal
        request={selectedRequest}
        open={!!selectedRequest}
        onOpenChange={(open) => !open && setSelectedRequest(null)}
        onApprove={handleApprove}
        onReject={handleReject}
        isApproving={approveRequest.isPending}
        isRejecting={rejectRequest.isPending}
        typeConfig={typeConfig}
      />

      {filteredRequests.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No requests found
          </CardContent>
        </Card>
      ) : (
        <CleanTable data={filteredRequests} columns={columns} searchable={false} />
      )}

      {/* Confirm Approve/Reject */}
      <AlertDialog open={!!confirmAction} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction?.type === "approve" ? "Approve Request" : "Reject Request"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {confirmAction?.type} this request? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className={confirmAction?.type === "reject" ? "bg-destructive text-destructive-foreground" : ""}
            >
              {confirmAction?.type === "approve" ? "Approve" : "Reject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
