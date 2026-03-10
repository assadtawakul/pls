import { useState } from "react";
import { UserMinus, Loader2, CheckCircle, Clock, AlertTriangle, Eye } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useOffboarding, OffboardingRequest } from "@/hooks/useOffboarding";
import { OffboardingTimeline } from "@/components/offboarding/OffboardingTimeline";

export default function DirectorOffBoarding() {
  const { offboardingRequests, stats, isLoading } = useOffboarding();
  const [selectedRecord, setSelectedRecord] = useState<OffboardingRequest | null>(null);

  const getProgress = (record: OffboardingRequest) => {
    const stages = ["manager", "it_admin", "accounts", "hr", "completed"];
    const currentIndex = stages.indexOf(record.current_stage || "manager");
    return Math.round(((currentIndex + 1) / stages.length) * 100);
  };

  const columns = [
    {
      key: "employee",
      header: "Employee",
      render: (item: OffboardingRequest) => (
        <AvatarCell 
          name={item.employee ? `${item.employee.first_name} ${item.employee.last_name}` : "Unknown"} 
          subtitle={item.employee?.department?.toUpperCase() || ""} 
        />
      ),
    },
    {
      key: "last_working_day",
      header: "Last Day",
      render: (item: OffboardingRequest) => (
        <span className={item.last_working_day && new Date(item.last_working_day) < new Date() ? "text-muted-foreground" : "font-medium"}>
          {item.last_working_day ? new Date(item.last_working_day).toLocaleDateString() : "—"}
        </span>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      render: (item: OffboardingRequest) => (
        <span className="text-muted-foreground">{item.reason || "—"}</span>
      ),
    },
    {
      key: "current_stage",
      header: "Current Stage",
      render: (item: OffboardingRequest) => (
        <Badge variant="outline" className="capitalize">
          {(item.current_stage || "manager").replace("_", " ")}
        </Badge>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (item: OffboardingRequest) => {
        const progress = getProgress(item);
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
      render: (item: OffboardingRequest) => (
        <StatusBadge 
          status={item.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} 
          variant={
            item.status === "completed" ? "success" : 
            item.status === "in_progress" ? "warning" : 
            item.status === "cancelled" ? "muted" : "warning"
          } 
        />
      ),
    },
    {
      key: "actions",
      header: "",
      render: (item: OffboardingRequest) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedRecord(item)}>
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
          <UserMinus className="h-8 w-8 text-primary" />
          Off-Boarding
        </h1>
        <p className="text-muted-foreground">Review employee off-boarding progress</p>
      </div>

      {/* Info banner */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-3">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Note:</span> Off-boarding processes are managed by HR. This is a read-only view of current off-boarding status.
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CleanStatCard label="Total" value={stats.total} icon={<UserMinus className="h-5 w-5" />} />
        <CleanStatCard label="Pending" value={stats.pending} color="warning" icon={<Clock className="h-5 w-5" />} />
        <CleanStatCard label="In Progress" value={stats.inProgress} color="info" icon={<AlertTriangle className="h-5 w-5" />} />
        <CleanStatCard label="Completed" value={stats.completed} color="success" icon={<CheckCircle className="h-5 w-5" />} />
      </div>

      {offboardingRequests.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <UserMinus className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="font-medium">No offboarding records</p>
            <p className="text-sm">Offboarding requests will appear here when initiated</p>
          </CardContent>
        </Card>
      ) : (
        <CleanTable
          data={offboardingRequests}
          columns={columns}
          searchable
          searchKey="reason"
          searchPlaceholder="Search off-boarding records..."
          emptyMessage="No off-boarding records found"
        />
      )}

      {/* View Details Dialog */}
      <Dialog open={!!selectedRecord} onOpenChange={() => setSelectedRecord(null)}>
        <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Off-Boarding Details</DialogTitle>
            <DialogDescription>Review off-boarding progress and stages</DialogDescription>
          </DialogHeader>
          
          {selectedRecord && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Employee</p>
                  <p className="font-medium">
                    {selectedRecord.employee 
                      ? `${selectedRecord.employee.first_name} ${selectedRecord.employee.last_name}`
                      : "Unknown"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Department</p>
                  <p className="font-medium">{selectedRecord.employee?.department?.toUpperCase() || "—"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Last Working Day</p>
                  <p className="font-medium">
                    {selectedRecord.last_working_day 
                      ? new Date(selectedRecord.last_working_day).toLocaleDateString() 
                      : "Not set"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Reason</p>
                  <p className="font-medium">{selectedRecord.reason || "—"}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Progress</p>
                <div className="flex items-center gap-2">
                  <Progress value={getProgress(selectedRecord)} className="h-3 flex-1" />
                  <span className="font-medium">{getProgress(selectedRecord)}%</span>
                </div>
              </div>

              <OffboardingTimeline 
                currentStage={selectedRecord.current_stage || "manager"} 
                stages={{
                  manager_completed_at: selectedRecord.manager_completed_at,
                  manager_completed_by: selectedRecord.manager_completed_by,
                  it_admin_completed_at: selectedRecord.it_admin_completed_at,
                  it_admin_completed_by: selectedRecord.it_admin_completed_by,
                  accounts_completed_at: selectedRecord.accounts_completed_at,
                  accounts_completed_by: selectedRecord.accounts_completed_by,
                  hr_completed_at: selectedRecord.hr_completed_at,
                  hr_completed_by: selectedRecord.hr_completed_by,
                }}
              />

              {/* Stage Comments */}
              {["manager", "it_admin", "accounts", "hr"].map((stage) => {
                const stageNotes = (selectedRecord as any)[`${stage}_notes`];
                const completedAt = (selectedRecord as any)[`${stage}_completed_at`];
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
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
