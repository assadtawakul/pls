import { useState } from "react";
import { UserMinus, Plus, CheckCircle, Clock, AlertTriangle, Loader2, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useOffboarding, OffboardingRequest } from "@/hooks/useOffboarding";
import { useEmployees } from "@/hooks/useEmployees";
import { toast } from "sonner";

export default function OffboardingManagement() {
  const { offboardingRequests, isLoading, stats, createOffboardingRequest, updateOffboardingRequest } = useOffboarding();
  const { employees } = useEmployees();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<OffboardingRequest | null>(null);
  const [createForm, setCreateForm] = useState({
    employee_id: "",
    reason: "",
    last_working_day: "",
  });

  const activeEmployees = employees.filter(e => e.status === "active");

  const handleCreate = async () => {
    if (!createForm.employee_id) {
      toast.error("Please select an employee");
      return;
    }
    try {
      await createOffboardingRequest.mutateAsync({
        employee_id: createForm.employee_id,
        reason: createForm.reason,
        last_working_day: createForm.last_working_day || undefined,
      });
      setIsCreateOpen(false);
      setCreateForm({ employee_id: "", reason: "", last_working_day: "" });
    } catch (error) {
      toast.error("Failed to create offboarding request");
    }
  };

  const handleUpdateChecklist = async (request: OffboardingRequest, field: string, value: boolean) => {
    try {
      await updateOffboardingRequest.mutateAsync({
        id: request.id,
        [field]: value,
      });
    } catch (error) {
      toast.error("Failed to update");
    }
  };

  const handleUpdateStatus = async (request: OffboardingRequest, status: string) => {
    try {
      await updateOffboardingRequest.mutateAsync({
        id: request.id,
        status,
      });
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const getProgress = (request: OffboardingRequest) => {
    let completed = 0;
    if (request.exit_interview_completed) completed++;
    if (request.assets_returned) completed++;
    if (request.access_revoked) completed++;
    if (request.final_settlement_cleared) completed++;
    return Math.round((completed / 4) * 100);
  };

  const columns = [
    {
      key: "employee",
      header: "Employee",
      render: (row: OffboardingRequest) => (
        <AvatarCell
          name={`${row.employee?.first_name} ${row.employee?.last_name}`}
          subtitle={row.employee?.department}
        />
      ),
    },
    {
      key: "last_working_day",
      header: "Last Day",
      render: (row: OffboardingRequest) =>
        row.last_working_day ? new Date(row.last_working_day).toLocaleDateString() : "-",
    },
    {
      key: "reason",
      header: "Reason",
      render: (row: OffboardingRequest) => (
        <span className="text-muted-foreground">{row.reason || "-"}</span>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (row: OffboardingRequest) => {
        const progress = getProgress(row);
        return (
          <div className="flex items-center gap-2 min-w-[120px]">
            <Progress value={progress} className="h-2 flex-1" />
            <span className="text-sm text-muted-foreground">{progress}%</span>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row: OffboardingRequest) => (
        <StatusBadge
          status={row.status.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase())}
          variant={row.status === "completed" ? "success" : row.status === "in_progress" ? "info" : "warning"}
        />
      ),
    },
    {
      key: "actions",
      header: "",
      render: (row: OffboardingRequest) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedRequest(row)}>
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <UserMinus className="h-8 w-8 text-primary" />
            Offboarding Management
          </h1>
          <p className="text-muted-foreground">Manage employee offboarding processes</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Initiate Offboarding
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CleanStatCard label="Total" value={stats.total} icon={<UserMinus className="h-5 w-5" />} />
        <CleanStatCard label="Pending" value={stats.pending} color="warning" icon={<Clock className="h-5 w-5" />} />
        <CleanStatCard label="In Progress" value={stats.inProgress} color="info" icon={<AlertTriangle className="h-5 w-5" />} />
        <CleanStatCard label="Completed" value={stats.completed} color="success" icon={<CheckCircle className="h-5 w-5" />} />
      </div>

      <CleanTable
        data={offboardingRequests}
        columns={columns}
        searchable
        searchKey="reason"
        searchPlaceholder="Search offboarding requests..."
        emptyMessage="No offboarding requests"
      />

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Initiate Offboarding</DialogTitle>
            <DialogDescription>Start the offboarding process for an employee</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Employee</Label>
              <Select value={createForm.employee_id} onValueChange={(v) => setCreateForm({ ...createForm, employee_id: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {activeEmployees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} - {emp.department}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea
                value={createForm.reason}
                onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                placeholder="Reason for leaving"
              />
            </div>
            <div className="space-y-2">
              <Label>Last Working Day</Label>
              <Input
                type="date"
                value={createForm.last_working_day}
                onChange={(e) => setCreateForm({ ...createForm, last_working_day: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createOffboardingRequest.isPending}>
              Initiate Offboarding
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Offboarding Details</DialogTitle>
            <DialogDescription>Manage offboarding checklist and status</DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Employee</p>
                  <p className="font-medium">{selectedRequest.employee?.first_name} {selectedRequest.employee?.last_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Department</p>
                  <p className="font-medium">{selectedRequest.employee?.department}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Last Working Day</p>
                  <p className="font-medium">{selectedRequest.last_working_day ? new Date(selectedRequest.last_working_day).toLocaleDateString() : "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Select value={selectedRequest.status} onValueChange={(v) => handleUpdateStatus(selectedRequest, v)}>
                    <SelectTrigger className="w-[140px] h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Progress</p>
                <div className="flex items-center gap-2">
                  <Progress value={getProgress(selectedRequest)} className="h-3 flex-1" />
                  <span className="font-medium">{getProgress(selectedRequest)}%</span>
                </div>
              </div>

              {/* Stage Comments */}
              <div className="space-y-3">
                <p className="text-sm font-medium">Stage Comments</p>
                {["manager", "it_admin", "accounts", "hr"].map((stage) => {
                  const stageNotes = (selectedRequest as any)[`${stage}_notes`];
                  const completedAt = (selectedRequest as any)[`${stage}_completed_at`];
                  if (!completedAt) return null;
                  return (
                    <div key={stage} className="p-3 border rounded-lg bg-muted/30 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium capitalize">{stage.replace("_", "/")}</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(completedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{stageNotes || "No comments."}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
