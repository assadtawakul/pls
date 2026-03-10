import { useState } from "react";
import { Plus, FileQuestion, Clock, CheckCircle2, XCircle, Loader2, Filter } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { useRequests } from "@/hooks/useRequests";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { NewRequestModal } from "@/components/professional/NewRequestModal";

const statusConfig = {
  pending: { label: "Pending", icon: Clock, color: "bg-amber-500", variant: "outline" as const },
  approved: { label: "Approved", icon: CheckCircle2, color: "bg-emerald-500", variant: "default" as const },
  rejected: { label: "Rejected", icon: XCircle, color: "bg-destructive", variant: "destructive" as const },
};

const requestTypeLabels: Record<string, string> = {
  leave: "Leave Request",
  half_day: "Half Day",
  work_on_holiday: "Work on Holiday",
  profile_change: "Profile Info Change",
  time_change: "Time Change",
  experience_letter: "Experience Letter",
  field_work: "Field Work",
  insurance_update: "Insurance Update",
  insurance_cancel: "Insurance Cancellation",
  engagement_change: "Engagement Type Change",
  add_hours: "Add Hours",
};

export default function EmployeeRequests() {
  const [activeTab, setActiveTab] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const { employee, isLoading: employeeLoading } = useCurrentEmployee();
  const { requests, isLoading, createRequest } = useRequests({ 
    employeeId: employee?.id 
  });

  const filteredRequests = requests?.filter((req) => {
    if (activeTab === "all") return true;
    return req.status === activeTab;
  }) || [];

  const requestCounts = {
    all: requests?.length || 0,
    pending: requests?.filter((r) => r.status === "pending").length || 0,
    approved: requests?.filter((r) => r.status === "approved").length || 0,
    rejected: requests?.filter((r) => r.status === "rejected").length || 0,
  };

  const handleCreateRequest = async (data: any) => {
    if (!employee?.id) return;
    await createRequest.mutateAsync({
      ...data,
      requested_by: employee.id,
    });
    setModalOpen(false);
  };

  if (isLoading || employeeLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Requests</h1>
          <p className="text-muted-foreground">Submit and track your requests</p>
        </div>
        <Button onClick={() => setModalOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New Request
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-primary/15">
                <FileQuestion className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{requestCounts.all}</p>
                <p className="text-sm text-muted-foreground">Total Requests</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-amber-500/15">
                <Clock className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{requestCounts.pending}</p>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-emerald-500/15">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{requestCounts.approved}</p>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-2 rounded-lg bg-destructive/15">
                <XCircle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{requestCounts.rejected}</p>
                <p className="text-sm text-muted-foreground">Rejected</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All ({requestCounts.all})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({requestCounts.pending})</TabsTrigger>
          <TabsTrigger value="approved">Approved ({requestCounts.approved})</TabsTrigger>
          <TabsTrigger value="rejected">Rejected ({requestCounts.rejected})</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {filteredRequests.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <FileQuestion className="h-12 w-12 mb-4 opacity-30" />
                <p className="text-lg font-medium">No requests found</p>
                <p className="text-sm mb-4">
                  {activeTab === "all"
                    ? "You haven't submitted any requests yet"
                    : `No ${activeTab} requests`}
                </p>
                <Button onClick={() => setModalOpen(true)} variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create your first request
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredRequests.map((request) => {
                const status = statusConfig[request.status as keyof typeof statusConfig] || statusConfig.pending;
                const StatusIcon = status.icon;

                return (
                  <Card key={request.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <Badge variant="secondary">
                              {requestTypeLabels[request.type] || request.type}
                            </Badge>
                            <Badge variant={status.variant} className="gap-1.5">
                              <StatusIcon className="h-3.5 w-3.5" />
                              {status.label}
                            </Badge>
                          </div>
                          <h3 className="text-lg font-semibold">{request.title}</h3>
                          {request.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {request.description}
                            </p>
                          )}
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span>
                              Submitted: {format(new Date(request.created_at), "MMM d, yyyy")}
                            </span>
                            {request.start_date && (
                              <span>
                                From: {format(new Date(request.start_date), "MMM d, yyyy")}
                              </span>
                            )}
                            {request.end_date && (
                              <span>
                                To: {format(new Date(request.end_date), "MMM d, yyyy")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* New Request Modal */}
      <NewRequestModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSubmit={handleCreateRequest}
        isLoading={createRequest.isPending}
      />
    </div>
  );
}
