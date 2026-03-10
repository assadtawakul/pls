import { useState } from "react";
import { FolderKanban, Check, X, Eye, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useProjectCreationRequests } from "@/hooks/useProjectCreationRequests";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { toast } from "sonner";

export default function ProjectRequests() {
  const { requests, isLoading, approveRequest, rejectRequest } = useProjectCreationRequests();
  const { employee } = useCurrentEmployee();
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const stats = {
    total: requests.length,
    pending: requests.filter(r => r.status === "pending").length,
    approved: requests.filter(r => r.status === "approved").length,
    rejected: requests.filter(r => r.status === "rejected").length,
  };

  const handleApprove = async (request: any) => {
    if (!employee?.id) {
      toast.error("No employee found");
      return;
    }

    try {
      await approveRequest.mutateAsync({
        requestId: request.id,
        reviewerId: employee.id,
      });
      toast.success("Project request approved and project created");
    } catch (error: any) {
      toast.error(error.message || "Failed to approve request");
    }
  };

  const handleReject = async () => {
    if (!selectedRequest || !employee?.id) return;

    try {
      await rejectRequest.mutateAsync({
        requestId: selectedRequest.id,
        reviewerId: employee.id,
        reason: rejectionReason,
      });
      toast.success("Request rejected");
      setIsRejectOpen(false);
      setRejectionReason("");
      setSelectedRequest(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to reject request");
    }
  };

  const openRejectDialog = (request: any) => {
    setSelectedRequest(request);
    setIsRejectOpen(true);
  };

  const openViewDialog = (request: any) => {
    setSelectedRequest(request);
    setIsViewOpen(true);
  };

  const columns = [
    {
      key: "requester",
      header: "Requested By",
      render: (r: any) => (
        <AvatarCell
          name={`${r.requester?.first_name || ""} ${r.requester?.last_name || ""}`}
          subtitle={r.requester?.email}
        />
      ),
    },
    {
      key: "project_name",
      header: "Project Name",
      render: (r: any) => <span className="font-medium">{r.project_name}</span>,
    },
    {
      key: "client",
      header: "Client",
      render: (r: any) => r.client?.name || "—",
    },
    {
      key: "dates",
      header: "Dates",
      render: (r: any) => (
        <div className="text-sm text-muted-foreground">
          {r.start_date ? new Date(r.start_date).toLocaleDateString() : "—"}
          {r.end_date && ` → ${new Date(r.end_date).toLocaleDateString()}`}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r: any) => (
        <StatusBadge
          status={r.status.charAt(0).toUpperCase() + r.status.slice(1)}
          variant={r.status === "approved" ? "success" : r.status === "rejected" ? "destructive" : "warning"}
        />
      ),
    },
    {
      key: "created_at",
      header: "Requested On",
      render: (r: any) => new Date(r.created_at).toLocaleDateString(),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r: any) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => openViewDialog(r)}>
            <Eye className="h-4 w-4" />
          </Button>
          {r.status === "pending" && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="text-primary hover:text-primary hover:bg-primary/10"
                onClick={() => handleApprove(r)}
                disabled={approveRequest.isPending}
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => openRejectDialog(r)}
              >
                <X className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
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
          <FolderKanban className="h-8 w-8 text-primary" />
          Project Creation Requests
        </h1>
        <p className="text-muted-foreground">Review and approve project creation requests from managers</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CleanStatCard label="Total Requests" value={stats.total} />
        <CleanStatCard label="Pending" value={stats.pending} color="warning" />
        <CleanStatCard label="Approved" value={stats.approved} color="success" />
        <CleanStatCard label="Rejected" value={stats.rejected} color="destructive" />
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">Pending ({stats.pending})</TabsTrigger>
          <TabsTrigger value="all">All Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4">
          <CleanTable
            data={requests.filter(r => r.status === "pending")}
            columns={columns}
            emptyMessage="No pending project requests"
          />
        </TabsContent>

        <TabsContent value="all" className="mt-4">
          <CleanTable
            data={requests}
            columns={columns}
            searchable
            searchKey="project_name"
            searchPlaceholder="Search by project name..."
            emptyMessage="No project requests found"
          />
        </TabsContent>
      </Tabs>

      {/* View Dialog */}
      <Dialog open={isViewOpen} onOpenChange={setIsViewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Project Request Details</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-muted-foreground">Project Name</Label>
                <p className="font-medium">{selectedRequest.project_name}</p>
              </div>
              {selectedRequest.project_description && (
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Description</Label>
                  <p className="text-sm">{selectedRequest.project_description}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Client</Label>
                  <p>{selectedRequest.client?.name || "—"}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Status</Label>
                  <Badge variant={selectedRequest.status === "approved" ? "default" : selectedRequest.status === "rejected" ? "destructive" : "secondary"}>
                    {selectedRequest.status}
                  </Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Start Date</Label>
                  <p>{selectedRequest.start_date ? new Date(selectedRequest.start_date).toLocaleDateString() : "—"}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-muted-foreground">End Date</Label>
                  <p>{selectedRequest.end_date ? new Date(selectedRequest.end_date).toLocaleDateString() : "—"}</p>
                </div>
              </div>
              {selectedRequest.rejection_reason && (
                <div className="space-y-2">
                  <Label className="text-muted-foreground">Rejection Reason</Label>
                  <p className="text-sm text-destructive">{selectedRequest.rejection_reason}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={isRejectOpen} onOpenChange={setIsRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Project Request</DialogTitle>
            <DialogDescription>
              Provide a reason for rejecting this project creation request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Rejection Reason</Label>
              <Textarea
                placeholder="Enter reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRejectOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={rejectRequest.isPending}
            >
              Reject Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
