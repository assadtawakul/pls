import { useState } from "react";
import { AlertTriangle, CheckCircle, Lock, MessageSquare } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { OffboardingTimeline, type OffboardingStage } from "./OffboardingTimeline";
import { OffboardingRequest } from "@/hooks/useOffboarding";
import { format } from "date-fns";

interface OffboardingFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: OffboardingRequest | null;
  userRole: "manager" | "it_admin" | "accounts" | "hr" | null;
  onSubmitStage: (requestId: string, notes: string) => Promise<void>;
  isSubmitting?: boolean;
}

const roleStageMap: Record<string, OffboardingStage> = {
  manager: "manager",
  it_admin: "it_admin",
  admin: "it_admin",
  accounts: "accounts",
  hr: "hr",
};

const stageLabels: Record<string, string> = {
  manager: "Manager",
  it_admin: "IT/Admin",
  accounts: "Accounts",
  hr: "HR",
};

export function OffboardingFormModal({
  open,
  onOpenChange,
  request,
  userRole,
  onSubmitStage,
  isSubmitting,
}: OffboardingFormModalProps) {
  const [notes, setNotes] = useState("");

  if (!request) return null;

  const currentStage = (request as any).current_stage as OffboardingStage || "manager";
  const userStage = userRole ? roleStageMap[userRole] : null;
  const isUserTurn = userStage === currentStage;
  const isCompleted = currentStage === "completed";

  const stageOrder: OffboardingStage[] = ["manager", "it_admin", "accounts", "hr"];
  const userStageIndex = userStage ? stageOrder.indexOf(userStage) : -1;
  const currentStageIndex = stageOrder.indexOf(currentStage);
  const hasUserCompletedStage = userStageIndex < currentStageIndex || isCompleted;

  // Collect notes from all completed stages
  const stageNotes = stageOrder
    .map((s) => ({
      stage: s,
      label: stageLabels[s],
      notes: (request as any)[`${s}_notes`] as string | null,
      completedAt: (request as any)[`${s}_completed_at`] as string | null,
    }))
    .filter((s) => s.completedAt);

  const handleSubmit = async () => {
    if (!request.id) return;
    if (!notes.trim()) return;
    await onSubmitStage(request.id, notes);
    setNotes("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Offboarding Process</DialogTitle>
          <DialogDescription>
            Employee: {request.employee?.first_name} {request.employee?.last_name}
            {request.last_working_day && (
              <> · Last Day: {format(new Date(request.last_working_day), "MMM d, yyyy")}</>
            )}
          </DialogDescription>
        </DialogHeader>

        {/* Instructions Alert */}
        {!isUserTurn && !hasUserCompletedStage && (
          <Alert variant="default" className="border-amber-500/50 bg-amber-500/10">
            <Lock className="h-4 w-4 text-amber-500" />
            <AlertTitle className="text-amber-600">Kindly wait</AlertTitle>
            <AlertDescription className="text-amber-600/80">
              The form will remain closed until it's your turn. The current stage is with{" "}
              <strong className="capitalize">{currentStage.replace("_", "/")}</strong>.
            </AlertDescription>
          </Alert>
        )}

        {hasUserCompletedStage && !isCompleted && (
          <Alert className="border-green-500/50 bg-green-500/10">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <AlertTitle className="text-green-600">Thank you!</AlertTitle>
            <AlertDescription className="text-green-600/80">
              You are done from your side. The process is now with{" "}
              <strong className="capitalize">{currentStage.replace("_", "/")}</strong>.
            </AlertDescription>
          </Alert>
        )}

        {isCompleted && (
          <Alert className="border-green-500/50 bg-green-500/10">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <AlertTitle className="text-green-600">Offboarding Complete</AlertTitle>
            <AlertDescription className="text-green-600/80">
              The offboarding process for this employee has been completed by all departments.
            </AlertDescription>
          </Alert>
        )}

        {isUserTurn && (
          <Alert variant="default" className="border-primary/50 bg-primary/10">
            <AlertTriangle className="h-4 w-4 text-primary" />
            <AlertTitle>It's Your Turn</AlertTitle>
            <AlertDescription>
              Add your comments about the offboarding tasks completed from your side and submit.
            </AlertDescription>
          </Alert>
        )}

        {/* Timeline */}
        <OffboardingTimeline
          currentStage={currentStage}
          stages={{
            manager_completed_at: (request as any).manager_completed_at,
            manager_completed_by: (request as any).manager_completed_by,
            it_admin_completed_at: (request as any).it_admin_completed_at,
            it_admin_completed_by: (request as any).it_admin_completed_by,
            accounts_completed_at: (request as any).accounts_completed_at,
            accounts_completed_by: (request as any).accounts_completed_by,
            hr_completed_at: (request as any).hr_completed_at,
            hr_completed_by: (request as any).hr_completed_by,
          }}
        />

        {/* Previous Stage Comments */}
        {stageNotes.length > 0 && (
          <div className="space-y-3">
            <p className="text-sm font-medium flex items-center gap-2">
              <MessageSquare className="h-4 w-4" /> Comments from previous stages
            </p>
            {stageNotes.map((s) => (
              <div key={s.stage} className="p-3 border rounded-lg bg-muted/30 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{s.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {s.completedAt && format(new Date(s.completedAt), "MMM d, yyyy h:mm a")}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{s.notes || "No comments added."}</p>
              </div>
            ))}
          </div>
        )}

        {/* Comment Form - only show when it's user's turn */}
        {isUserTurn && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="notes">
                Your Comments <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="notes"
                placeholder="Add comments about the offboarding tasks you've completed from your side..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {isUserTurn && (
            <Button onClick={handleSubmit} disabled={isSubmitting || !notes.trim()}>
              {isSubmitting ? "Submitting..." : "Complete My Stage"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
