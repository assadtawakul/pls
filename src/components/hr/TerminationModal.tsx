import { useState } from "react";
import { AlertTriangle, Calendar, FileText, User, UserMinus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Database } from "@/integrations/supabase/types";

type Employee = Database["public"]["Tables"]["employees"]["Row"];

interface TerminationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
  onConfirm: (data: {
    id: string;
    termination_type: "terminated" | "resigned";
    termination_date: string;
    termination_reason: string;
    exit_date: string;
  }) => Promise<void>;
  isPending?: boolean;
}

export function TerminationModal({
  open,
  onOpenChange,
  employee,
  onConfirm,
  isPending,
}: TerminationModalProps) {
  const [terminationType, setTerminationType] = useState<"terminated" | "resigned">("resigned");
  const [terminationDate, setTerminationDate] = useState(new Date().toISOString().split("T")[0]);
  const [exitDate, setExitDate] = useState(new Date().toISOString().split("T")[0]);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const handleSubmit = async () => {
    if (!employee || !reason || !confirmed) return;

    await onConfirm({
      id: employee.id,
      termination_type: terminationType,
      termination_date: terminationDate,
      termination_reason: reason,
      exit_date: exitDate,
    });

    // Reset form
    setTerminationType("resigned");
    setTerminationDate(new Date().toISOString().split("T")[0]);
    setExitDate(new Date().toISOString().split("T")[0]);
    setReason("");
    setConfirmed(false);
  };

  const isValid = employee && reason.trim().length >= 10 && confirmed;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <UserMinus className="h-5 w-5" />
            Employee Termination / Resignation
          </DialogTitle>
          <DialogDescription>
            Record the termination or resignation of an employee. This action will update their status and is irreversible.
          </DialogDescription>
        </DialogHeader>

        {employee && (
          <div className="space-y-4 py-2">
            {/* Employee Info */}
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="font-medium">{employee.first_name} {employee.last_name}</div>
                <div className="text-sm text-muted-foreground">
                  {employee.employee_code} • {employee.designation || employee.department}
                </div>
              </div>
            </div>

            {/* Termination Type */}
            <div className="space-y-2">
              <Label>Termination Type *</Label>
              <Select value={terminationType} onValueChange={(v) => setTerminationType(v as "terminated" | "resigned")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="resigned">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      <span>Resigned (Voluntary)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="terminated">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Terminated by Company</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {terminationType === "resigned" ? "Resignation Date" : "Termination Date"} *
                </Label>
                <Input
                  type="date"
                  value={terminationDate}
                  onChange={(e) => setTerminationDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Last Working Day *
                </Label>
                <Input
                  type="date"
                  value={exitDate}
                  onChange={(e) => setExitDate(e.target.value)}
                  min={terminationDate}
                />
              </div>
            </div>

            {/* Reason */}
            <div className="space-y-2">
              <Label>Reason * <span className="text-xs text-muted-foreground">(min 10 characters)</span></Label>
              <Textarea
                placeholder={
                  terminationType === "resigned"
                    ? "e.g., Personal reasons, better opportunity, relocation..."
                    : "e.g., Performance issues, policy violation, restructuring..."
                }
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
              />
            </div>

            {/* Warning Alert */}
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                This action will mark the employee as {terminationType} and cannot be undone. 
                Ensure all offboarding tasks are completed.
              </AlertDescription>
            </Alert>

            {/* Confirmation Checkbox */}
            <div className="flex items-start gap-3 p-3 rounded-lg border bg-muted/30">
              <Checkbox
                id="confirm"
                checked={confirmed}
                onCheckedChange={(checked) => setConfirmed(checked === true)}
              />
              <label htmlFor="confirm" className="text-sm leading-relaxed cursor-pointer">
                I confirm that I have reviewed all the details and understand that this action 
                will permanently update the employee's status to <strong>{terminationType}</strong>.
              </label>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleSubmit}
            disabled={!isValid || isPending}
          >
            {isPending ? "Processing..." : `Confirm ${terminationType === "resigned" ? "Resignation" : "Termination"}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
