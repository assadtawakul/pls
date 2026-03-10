import { useMemo } from "react";
import {
  Briefcase,
  CheckCircle2,
  Clock,
  FolderKanban,
  KeyRound,
  Loader2,
  Shuffle,
  XCircle,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import DepartmentPage from "../director/departments/DepartmentPage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useCredentialRequests } from "@/hooks/useCredentialRequests";
import { useProjectCreationRequests } from "@/hooks/useProjectCreationRequests";
import { useRequests } from "@/hooks/useRequests";
import { useResourceShiftRequests } from "@/hooks/useResourceShiftRequests";

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "warning" | "destructive"> = {
  pending: "warning",
  approved: "default",
  rejected: "destructive",
};

function EmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border/60 bg-muted/20 px-6 py-12 text-center text-sm text-muted-foreground">
      {label}
    </div>
  );
}

export default function OpsApprovals() {
  const { employee: currentEmployee } = useCurrentEmployee();
  const general = useRequests({ targetDepartment: "ops" });
  const credentials = useCredentialRequests();
  const projects = useProjectCreationRequests();
  const shifts = useResourceShiftRequests();

  const isLoading =
    general.isLoading || credentials.isLoading || projects.isLoading || shifts.isLoading;

  const pendingCounts = useMemo(
    () => ({
      general: general.requests.filter((request) => request.status === "pending").length,
      credentials: credentials.pendingRequests.length,
      projects: projects.requests.filter((request) => request.status === "pending").length,
      shifts: shifts.pendingRequests.length,
    }),
    [general.requests, credentials.pendingRequests, projects.requests, shifts.pendingRequests],
  );

  const totalPending =
    pendingCounts.general +
    pendingCounts.credentials +
    pendingCounts.projects +
    pendingCounts.shifts;

  const handleGeneralAction = async (id: string, action: "approve" | "reject") => {
    try {
      if (action === "approve") {
        await general.approveRequest.mutateAsync(id);
      } else {
        await general.rejectRequest.mutateAsync(id);
      }
      toast.success(`Request ${action}d successfully`);
    } catch (error: any) {
      toast.error(error?.message || `Failed to ${action} request`);
    }
  };

  const handleCredentialAction = async (id: string, action: "approve" | "reject") => {
    try {
      if (action === "approve") {
        await credentials.approveRequest.mutateAsync({ id });
      } else {
        await credentials.rejectRequest.mutateAsync({ id });
      }
      toast.success(`Credential request ${action}d successfully`);
    } catch (error: any) {
      toast.error(error?.message || `Failed to ${action} credential request`);
    }
  };

  const handleProjectAction = async (id: string, action: "approve" | "reject") => {
    if (!currentEmployee?.id) {
      toast.error("Current employee not found");
      return;
    }

    try {
      if (action === "approve") {
        await projects.approveRequest.mutateAsync({ requestId: id, reviewerId: currentEmployee.id });
      } else {
        await projects.rejectRequest.mutateAsync({ requestId: id, reviewerId: currentEmployee.id });
      }
      toast.success(`Project request ${action}d successfully`);
    } catch (error: any) {
      toast.error(error?.message || `Failed to ${action} project request`);
    }
  };

  const handleShiftAction = async (id: string, action: "approve" | "reject") => {
    try {
      if (action === "approve") {
        await shifts.approveRequest.mutateAsync(id);
      } else {
        await shifts.rejectRequest.mutateAsync(id);
      }
      toast.success(`Shift request ${action}d successfully`);
    } catch (error: any) {
      toast.error(error?.message || `Failed to ${action} shift request`);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <DepartmentPage
      title="Approvals"
      description="Review and action all Operations approval queues from one place"
      icon={Briefcase}
      department="ops"
    >
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-4">
          <CleanStatCard label="Total Pending" value={totalPending} color="warning" icon={<Clock className="h-4 w-4" />} />
          <CleanStatCard label="Credential Requests" value={pendingCounts.credentials} color="primary" icon={<KeyRound className="h-4 w-4" />} />
          <CleanStatCard label="Project Requests" value={pendingCounts.projects} color="info" icon={<FolderKanban className="h-4 w-4" />} />
          <CleanStatCard label="Shift Requests" value={pendingCounts.shifts} color="success" icon={<Shuffle className="h-4 w-4" />} />
        </div>

        <Tabs defaultValue="credentials" className="space-y-4">
          <TabsList className="h-auto flex-wrap justify-start gap-2 bg-transparent p-0">
            <TabsTrigger value="credentials">Credentials ({pendingCounts.credentials})</TabsTrigger>
            <TabsTrigger value="projects">Projects ({pendingCounts.projects})</TabsTrigger>
            <TabsTrigger value="shifts">Shifts ({pendingCounts.shifts})</TabsTrigger>
            <TabsTrigger value="general">General ({pendingCounts.general})</TabsTrigger>
          </TabsList>

          <TabsContent value="credentials">
            <Card>
              <CardHeader>
                <CardTitle>Credential Requests</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {credentials.pendingRequests.length === 0 ? (
                  <EmptyState label="No pending credential requests." />
                ) : (
                  credentials.pendingRequests.map((request) => (
                    <div key={request.id} className="rounded-xl border border-border/60 bg-card p-4">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-foreground">
                              {request.employee?.first_name} {request.employee?.last_name}
                            </p>
                            <Badge variant={STATUS_VARIANTS[request.status || "pending"]}>{request.status}</Badge>
                          </div>
                          <p className="text-sm text-foreground">{request.credential_type.replace(/_/g, " ")}</p>
                          {request.reason && <p className="text-sm text-muted-foreground">{request.reason}</p>}
                          <p className="text-xs text-muted-foreground">
                            Requested by {request.requested_by_employee?.first_name} {request.requested_by_employee?.last_name} • {format(new Date(request.created_at || ""), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleCredentialAction(request.id, "reject")} disabled={credentials.rejectRequest.isPending}>
                            <XCircle className="h-4 w-4" />
                            Reject
                          </Button>
                          <Button size="sm" onClick={() => handleCredentialAction(request.id, "approve")} disabled={credentials.approveRequest.isPending}>
                            <CheckCircle2 className="h-4 w-4" />
                            Approve
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="projects">
            <Card>
              <CardHeader>
                <CardTitle>Project Creation Requests</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {projects.requests.filter((request) => request.status === "pending").length === 0 ? (
                  <EmptyState label="No pending project creation requests." />
                ) : (
                  projects.requests
                    .filter((request) => request.status === "pending")
                    .map((request) => (
                      <div key={request.id} className="rounded-xl border border-border/60 bg-card p-4">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-medium text-foreground">{request.project_name}</p>
                              <Badge variant={STATUS_VARIANTS[request.status]}>{request.status}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Requested by {request.requester?.first_name} {request.requester?.last_name}
                              {request.client?.name ? ` • ${request.client.name}` : ""}
                            </p>
                            {request.project_description && <p className="text-sm text-muted-foreground">{request.project_description}</p>}
                            <p className="text-xs text-muted-foreground">
                              {format(new Date(request.created_at), "MMM d, yyyy 'at' h:mm a")}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleProjectAction(request.id, "reject")} disabled={projects.rejectRequest.isPending}>
                              <XCircle className="h-4 w-4" />
                              Reject
                            </Button>
                            <Button size="sm" onClick={() => handleProjectAction(request.id, "approve")} disabled={projects.approveRequest.isPending}>
                              <CheckCircle2 className="h-4 w-4" />
                              Approve
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="shifts">
            <Card>
              <CardHeader>
                <CardTitle>Resource Shift Requests</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {shifts.pendingRequests.length === 0 ? (
                  <EmptyState label="No pending resource shift requests." />
                ) : (
                  shifts.pendingRequests.map((request) => (
                    <div key={request.id} className="rounded-xl border border-border/60 bg-card p-4">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-foreground">
                              {request.employee?.first_name} {request.employee?.last_name}
                            </p>
                            <Badge variant={STATUS_VARIANTS[request.status]}>{request.status}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {request.from_project?.name || "Unassigned"} → {request.to_project?.name || "Pending assignment"}
                          </p>
                          {request.reason && <p className="text-sm text-muted-foreground">{request.reason}</p>}
                          <p className="text-xs text-muted-foreground">
                            Requested by {request.requester?.first_name} {request.requester?.last_name} • {format(new Date(request.created_at), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleShiftAction(request.id, "reject")} disabled={shifts.rejectRequest.isPending}>
                            <XCircle className="h-4 w-4" />
                            Reject
                          </Button>
                          <Button size="sm" onClick={() => handleShiftAction(request.id, "approve")} disabled={shifts.approveRequest.isPending}>
                            <CheckCircle2 className="h-4 w-4" />
                            Approve
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>General Operations Requests</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {general.requests.filter((request) => request.status === "pending").length === 0 ? (
                  <EmptyState label="No pending general Operations requests." />
                ) : (
                  general.requests
                    .filter((request) => request.status === "pending")
                    .map((request) => {
                      const employeeData = request.employees as { first_name?: string; last_name?: string } | null;

                      return (
                        <div key={request.id} className="rounded-xl border border-border/60 bg-card p-4">
                          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-medium text-foreground">
                                  {employeeData?.first_name} {employeeData?.last_name}
                                </p>
                                <Badge variant={STATUS_VARIANTS[request.status || "pending"]}>{request.status}</Badge>
                              </div>
                              <p className="text-sm text-foreground">
                                {request.type?.replace(/_/g, " ")} • {request.title}
                              </p>
                              {request.description && <p className="text-sm text-muted-foreground">{request.description}</p>}
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(request.created_at), "MMM d, yyyy 'at' h:mm a")}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" onClick={() => handleGeneralAction(request.id, "reject")} disabled={general.rejectRequest.isPending}>
                                <XCircle className="h-4 w-4" />
                                Reject
                              </Button>
                              <Button size="sm" onClick={() => handleGeneralAction(request.id, "approve")} disabled={general.approveRequest.isPending}>
                                <CheckCircle2 className="h-4 w-4" />
                                Approve
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DepartmentPage>
  );
}
