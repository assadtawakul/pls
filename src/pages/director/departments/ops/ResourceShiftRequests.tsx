import { useState } from "react";
import { Shuffle, Clock, CheckCircle, XCircle, Loader2, User, ArrowRight } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useResourceShiftRequests } from "@/hooks/useResourceShiftRequests";
import { toast } from "sonner";
import { format } from "date-fns";

export default function ResourceShiftRequests() {
  const { requests, pendingRequests, isLoading, approveRequest, rejectRequest } = useResourceShiftRequests();
  const [selectedTab, setSelectedTab] = useState("pending");

  const handleApprove = async (requestId: string) => {
    try {
      await approveRequest.mutateAsync(requestId);
      toast.success("Request approved successfully");
    } catch (error) {
      toast.error("Failed to approve request");
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      await rejectRequest.mutateAsync(requestId);
      toast.success("Request rejected");
    } catch (error) {
      toast.error("Failed to reject request");
    }
  };

  const approvedRequests = requests.filter(r => r.status === "approved");
  const rejectedRequests = requests.filter(r => r.status === "rejected");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      case "approved":
        return <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30"><CheckCircle className="h-3 w-3 mr-1" />Approved</Badge>;
      case "rejected":
        return <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-500/30"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>;
      default:
        return null;
    }
  };

  const renderRequestCard = (request: typeof requests[0], showActions = false) => (
    <Card key={request.id} className="mb-3">
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={request.employee?.avatar_url || undefined} />
              <AvatarFallback>
                {request.employee?.first_name?.[0]}{request.employee?.last_name?.[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">
                {request.employee?.first_name} {request.employee?.last_name}
              </p>
              <p className="text-sm text-muted-foreground">
                {request.employee?.designation || "No designation"}
              </p>
            </div>
          </div>
          {getStatusBadge(request.status)}
        </div>

        <div className="mt-4 flex items-center gap-2 text-sm">
          <div className="flex-1 p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground mb-1">From Project</p>
            <p className="font-medium">{request.from_project?.name || "Unassigned"}</p>
            {request.from_manager && (
              <p className="text-xs text-muted-foreground mt-1">
                Manager: {request.from_manager.first_name} {request.from_manager.last_name}
              </p>
            )}
          </div>
          <ArrowRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
          <div className="flex-1 p-3 rounded-lg bg-primary/5 border border-primary/20">
            <p className="text-xs text-muted-foreground mb-1">To Project</p>
            <p className="font-medium text-primary">{request.to_project?.name || "To be assigned"}</p>
            {request.to_manager && (
              <p className="text-xs text-muted-foreground mt-1">
                Manager: {request.to_manager.first_name} {request.to_manager.last_name}
              </p>
            )}
          </div>
        </div>

        {request.reason && (
          <div className="mt-3 p-3 rounded-lg bg-muted/30">
            <p className="text-xs text-muted-foreground mb-1">Reason</p>
            <p className="text-sm">{request.reason}</p>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <User className="h-3 w-3" />
            Requested by: {request.requester?.first_name} {request.requester?.last_name}
          </div>
          <span>{format(new Date(request.created_at), "MMM d, yyyy 'at' h:mm a")}</span>
        </div>

        {showActions && request.status === "pending" && (
          <div className="mt-4 flex gap-2 justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleReject(request.id)}
              disabled={rejectRequest.isPending}
            >
              <XCircle className="h-4 w-4 mr-1" />
              Reject
            </Button>
            <Button
              size="sm"
              onClick={() => handleApprove(request.id)}
              disabled={approveRequest.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-1" />
              Approve
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <DepartmentPage
      title="Resource Shift Requests"
      description="Review and approve resource shift requests from managers"
      icon={Shuffle}
      department="ops"
    >
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-amber-500/10 to-amber-500/5 border-amber-500/20">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-500/20">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{pendingRequests.length}</p>
                  <p className="text-sm text-muted-foreground">Pending</p>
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
                  <p className="text-2xl font-bold">{approvedRequests.length}</p>
                  <p className="text-sm text-muted-foreground">Approved</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-red-500/10 to-red-500/5 border-red-500/20">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-500/20">
                  <XCircle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{rejectedRequests.length}</p>
                  <p className="text-sm text-muted-foreground">Rejected</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab}>
          <TabsList>
            <TabsTrigger value="pending" className="gap-2">
              Pending
              {pendingRequests.length > 0 && (
                <Badge variant="secondary">{pendingRequests.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected">Rejected</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-4">
            {isLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : pendingRequests.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Shuffle className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>No pending shift requests</p>
              </div>
            ) : (
              pendingRequests.map(r => renderRequestCard(r, true))
            )}
          </TabsContent>

          <TabsContent value="approved" className="mt-4">
            {approvedRequests.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No approved requests
              </div>
            ) : (
              approvedRequests.map(r => renderRequestCard(r))
            )}
          </TabsContent>

          <TabsContent value="rejected" className="mt-4">
            {rejectedRequests.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No rejected requests
              </div>
            ) : (
              rejectedRequests.map(r => renderRequestCard(r))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DepartmentPage>
  );
}
