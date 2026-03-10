import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

const FIELD_OPTIONS = [
  { value: "personal_email", label: "Personal Email" },
  { value: "primary_mobile", label: "Primary Mobile" },
  { value: "secondary_mobile", label: "Secondary Mobile" },
  { value: "current_address", label: "Current Address" },
  { value: "permanent_address", label: "Permanent Address" },
  { value: "city", label: "City" },
  { value: "emergency_contact_name", label: "Emergency Contact Name" },
  { value: "emergency_contact_number", label: "Emergency Contact Number" },
  { value: "bank_account_number", label: "Bank Account Number" },
  { value: "vehicle_type", label: "Vehicle Type" },
  { value: "vehicle_number", label: "Vehicle Number" },
  { value: "marital_status", label: "Marital Status" },
  { value: "other", label: "Other" },
];

const changeRequestSchema = z.object({
  fieldName: z.string().min(1, "Please select a field"),
  currentValue: z.string().optional(),
  requestedValue: z.string().min(1, "Please enter the new value"),
  reason: z.string().min(10, "Please provide a reason (at least 10 characters)"),
});

type ChangeRequestForm = z.infer<typeof changeRequestSchema>;

interface ChangeRequestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId: string;
  onSubmit: (data: {
    employee_id: string;
    field_name: string;
    current_value: string | null;
    requested_value: string;
    reason: string;
  }) => Promise<void>;
}

export function ChangeRequestModal({
  open,
  onOpenChange,
  employeeId,
  onSubmit,
}: ChangeRequestModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ChangeRequestForm>({
    resolver: zodResolver(changeRequestSchema),
    defaultValues: {
      fieldName: "",
      currentValue: "",
      requestedValue: "",
      reason: "",
    },
  });

  const handleSubmit = async (data: ChangeRequestForm) => {
    setIsSubmitting(true);
    try {
      await onSubmit({
        employee_id: employeeId,
        field_name: data.fieldName,
        current_value: data.currentValue || null,
        requested_value: data.requestedValue,
        reason: data.reason,
      });

      toast({
        title: "Request Submitted",
        description: "Your change request has been sent to HR for review.",
      });

      form.reset();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to submit request",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Request Profile Change</DialogTitle>
          <DialogDescription>
            Submit a request to HR to update your profile information. All
            changes require approval.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fieldName">Field to Change</Label>
            <Select
              value={form.watch("fieldName")}
              onValueChange={(value) => form.setValue("fieldName", value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select field..." />
              </SelectTrigger>
              <SelectContent>
                {FIELD_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.fieldName && (
              <p className="text-sm text-destructive">
                {form.formState.errors.fieldName.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="currentValue">Current Value (if known)</Label>
            <Input
              id="currentValue"
              placeholder="Enter current value..."
              {...form.register("currentValue")}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="requestedValue">New Value</Label>
            <Input
              id="requestedValue"
              placeholder="Enter the new value..."
              {...form.register("requestedValue")}
            />
            {form.formState.errors.requestedValue && (
              <p className="text-sm text-destructive">
                {form.formState.errors.requestedValue.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Change</Label>
            <Textarea
              id="reason"
              placeholder="Explain why this change is needed..."
              rows={3}
              {...form.register("reason")}
            />
            {form.formState.errors.reason && (
              <p className="text-sm text-destructive">
                {form.formState.errors.reason.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
