import { useState } from "react";
import { Eye, EyeOff, Lock, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface SensitiveFieldProps {
  label: string;
  value: string | null | undefined;
  icon?: React.ElementType;
  fieldName: string;
  employeeId: string;
  employeeName: string;
}

export function SensitiveField({
  label,
  value,
  icon: Icon,
  fieldName,
  employeeId,
  employeeName,
}: SensitiveFieldProps) {
  const [isRevealed, setIsRevealed] = useState(false);
  const [showReasonDialog, setShowReasonDialog] = useState(false);
  const [reason, setReason] = useState("");
  const [isLogging, setIsLogging] = useState(false);
  const { organization } = useUserOrganization();
  const { user } = useAuth();

  const handleRevealClick = () => {
    if (!value) return;
    setShowReasonDialog(true);
  };

  const handleSubmitReason = async () => {
    if (!reason.trim() || reason.trim().length < 10) {
      toast.error("Please provide a reason (at least 10 characters)");
      return;
    }

    if (!organization?.id || !user?.id) {
      toast.error("Organization context not found");
      return;
    }

    setIsLogging(true);
    try {
      // Log to activity feed
      const { error } = await supabase.from("activity_feed").insert({
        organization_id: organization.id,
        user_id: user.id,
        employee_id: employeeId,
        activity_type: "sensitive_data_access",
        description: `Viewed ${label} of ${employeeName}`,
        metadata: {
          field_name: fieldName,
          reason: reason.trim(),
          accessed_at: new Date().toISOString(),
        },
      });

      if (error) throw error;

      setIsRevealed(true);
      setShowReasonDialog(false);
      setReason("");
      toast.success("Access logged successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to log access");
    } finally {
      setIsLogging(false);
    }
  };

  const maskedValue = value ? "•".repeat(Math.min(value.length, 12)) : null;

  return (
    <>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {label}
          </span>
          <Lock className="h-3 w-3 text-warning" />
        </div>
        <div className="flex items-center gap-2 pl-6">
          {!value ? (
            <span className="text-sm text-muted-foreground italic">Not provided</span>
          ) : isRevealed ? (
            <>
              <span className="text-sm font-medium text-foreground">{value}</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                onClick={() => setIsRevealed(false)}
              >
                <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </>
          ) : (
            <>
              <span 
                className="text-sm font-medium text-foreground blur-sm select-none cursor-pointer hover:blur-none transition-all"
                onClick={handleRevealClick}
              >
                {maskedValue}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={handleRevealClick}
              >
                <Eye className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
              </Button>
            </>
          )}
        </div>
      </div>

      <Dialog open={showReasonDialog} onOpenChange={setShowReasonDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-warning" />
              Access Sensitive Information
            </DialogTitle>
            <DialogDescription>
              You are about to view <strong>{label}</strong> of <strong>{employeeName}</strong>.
              This access will be logged for security purposes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Access *</Label>
              <Textarea
                id="reason"
                placeholder="Please provide a valid reason for accessing this information (min 10 characters)..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground">
                This will be recorded in the activity feed and visible to directors.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReasonDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmitReason}
              disabled={isLogging || reason.trim().length < 10}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {isLogging ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Logging...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Submit & View
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
