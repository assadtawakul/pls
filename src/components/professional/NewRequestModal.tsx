import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Loader2, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface NewRequestModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: any) => Promise<void>;
  isLoading?: boolean;
}

const REQUEST_TYPES = [
  { value: "leave", label: "Leave Request", hasDateRange: true },
  { value: "half_day", label: "Half Day Request", hasDateRange: false },
  { value: "work_on_holiday", label: "Work on Holiday Request", hasDateRange: false },
  { value: "profile_change", label: "Change Profile Info", hasDateRange: false },
  { value: "time_change", label: "Time Change Request", hasDateRange: false },
  { value: "experience_letter", label: "Experience Letter Request", hasDateRange: false },
  { value: "field_work", label: "Field Work Request", hasDateRange: true },
  { value: "insurance_update", label: "Insurance Update Request", hasDateRange: false },
  { value: "insurance_cancel", label: "Insurance Cancel Request", hasDateRange: false },
  { value: "engagement_change", label: "Engagement Type Change", hasDateRange: false },
  { value: "add_hours", label: "Add Hours Request", hasDateRange: false },
];

const LEAVE_TYPES = [
  { value: "annual", label: "Annual Leave" },
  { value: "sick", label: "Sick Leave" },
  { value: "casual", label: "Casual Leave" },
  { value: "unpaid", label: "Unpaid Leave" },
  { value: "maternity", label: "Maternity Leave" },
  { value: "marriage", label: "Marriage Leave" },
];

const HALF_DAY_OPTIONS = [
  { value: "morning", label: "Morning (First Half)" },
  { value: "afternoon", label: "Afternoon (Second Half)" },
];

export function NewRequestModal({ open, onOpenChange, onSubmit, isLoading }: NewRequestModalProps) {
  const [requestType, setRequestType] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [leaveType, setLeaveType] = useState("");
  const [halfDayOption, setHalfDayOption] = useState("");
  const [newValue, setNewValue] = useState("");
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const selectedType = REQUEST_TYPES.find((t) => t.value === requestType);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const validate = (): string[] => {
    const errors: string[] = [];

    if (!requestType) {
      errors.push("Request type is required");
      return errors;
    }

    if (description.trim().length < 10) {
      errors.push("Description must be at least 10 characters");
    }

    switch (requestType) {
      case "leave":
        if (!leaveType) errors.push("Leave type is required");
        if (!startDate) errors.push("Start date is required");
        if (!endDate) errors.push("End date is required");
        if (startDate && endDate && startDate > endDate) errors.push("End date must be after start date");
        break;
      case "half_day":
        if (!startDate) errors.push("Date is required");
        if (!halfDayOption) errors.push("Please select which half");
        break;
      case "work_on_holiday":
        if (!startDate) errors.push("Holiday date is required");
        break;
      case "profile_change":
      case "time_change":
      case "engagement_change":
        if (!newValue.trim()) errors.push("Requested change value is required");
        break;
      case "field_work":
        if (!startDate) errors.push("Start date is required");
        if (!endDate) errors.push("End date is required");
        if (!newValue.trim()) errors.push("Location is required");
        break;
      case "add_hours":
        if (!startDate) errors.push("Date is required");
        if (!newValue || parseFloat(newValue) <= 0) errors.push("Hours must be greater than 0");
        if (startDate && startDate > today) errors.push("Cannot add hours for a future date");
        break;
      case "experience_letter":
      case "insurance_update":
      case "insurance_cancel":
        // description is already validated above
        break;
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors = validate();
    setValidationErrors(errors);
    if (errors.length > 0) return;

    const data = {
      type: requestType,
      title: title || `${selectedType?.label || "Request"}`,
      description: buildDescription(),
      start_date: startDate?.toISOString().split("T")[0],
      end_date: endDate?.toISOString().split("T")[0],
    };

    await onSubmit(data);
    resetForm();
  };

  const buildDescription = () => {
    let desc = description;
    if (leaveType) desc += `\nLeave Type: ${leaveType}`;
    if (halfDayOption) desc += `\nHalf: ${halfDayOption}`;
    if (newValue) desc += `\nRequested Value: ${newValue}`;
    return desc.trim();
  };

  const resetForm = () => {
    setRequestType("");
    setTitle("");
    setDescription("");
    setStartDate(undefined);
    setEndDate(undefined);
    setLeaveType("");
    setHalfDayOption("");
    setNewValue("");
    setValidationErrors([]);
  };

  const renderTypeSpecificFields = () => {
    switch (requestType) {
      case "leave":
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Leave Type <span className="text-destructive">*</span></Label>
              <Select value={leaveType} onValueChange={setLeaveType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select leave type" />
                </SelectTrigger>
                <SelectContent>
                  {LEAVE_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <DatePicker label="Start Date *" date={startDate} onSelect={setStartDate} disableBefore={today} />
              <DatePicker label="End Date *" date={endDate} onSelect={setEndDate} disableBefore={startDate || today} />
            </div>
          </div>
        );

      case "half_day":
        return (
          <div className="space-y-4">
            <DatePicker label="Date *" date={startDate} onSelect={setStartDate} disableBefore={today} />
            <div className="space-y-2">
              <Label>Which Half <span className="text-destructive">*</span></Label>
              <Select value={halfDayOption} onValueChange={setHalfDayOption}>
                <SelectTrigger>
                  <SelectValue placeholder="Select half" />
                </SelectTrigger>
                <SelectContent>
                  {HALF_DAY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case "work_on_holiday":
        return (
          <div className="space-y-4">
            <DatePicker label="Holiday Date *" date={startDate} onSelect={setStartDate} disableBefore={today} />
          </div>
        );

      case "profile_change":
      case "time_change":
      case "engagement_change":
        return (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Requested Change <span className="text-destructive">*</span></Label>
              <Input
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="Describe the change you're requesting"
              />
            </div>
          </div>
        );

      case "field_work":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <DatePicker label="Start Date *" date={startDate} onSelect={setStartDate} disableBefore={today} />
              <DatePicker label="End Date *" date={endDate} onSelect={setEndDate} disableBefore={startDate || today} />
            </div>
            <div className="space-y-2">
              <Label>Location <span className="text-destructive">*</span></Label>
              <Input
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="Field work location"
              />
            </div>
          </div>
        );

      case "add_hours":
        return (
          <div className="space-y-4">
            <DatePicker label="Date *" date={startDate} onSelect={setStartDate} disableAfter={today} />
            <div className="space-y-2">
              <Label>Hours to Add <span className="text-destructive">*</span></Label>
              <Input
                type="number"
                min="0.5"
                max="12"
                step="0.5"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="Number of hours"
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const isSubmitDisabled = !requestType || isLoading;

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!val) resetForm(); onOpenChange(val); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Request</DialogTitle>
          <DialogDescription>
            Select a request type and fill in the required information
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Request Type */}
          <div className="space-y-2">
            <Label>Request Type <span className="text-destructive">*</span></Label>
            <Select value={requestType} onValueChange={(v) => { setRequestType(v); setValidationErrors([]); }}>
              <SelectTrigger>
                <SelectValue placeholder="Select request type" />
              </SelectTrigger>
              <SelectContent>
                {REQUEST_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {requestType && (
            <>
              {/* Title */}
              <div className="space-y-2">
                <Label>Title</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`${selectedType?.label || "Request"} - Brief description`}
                />
                <p className="text-xs text-muted-foreground">Leave blank for auto-generated title</p>
              </div>

              {/* Type-specific fields */}
              {renderTypeSpecificFields()}

              {/* Reason/Description */}
              <div className="space-y-2">
                <Label>Reason / Additional Details <span className="text-destructive">*</span></Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide details or reason for this request (min 10 characters)..."
                  rows={4}
                  maxLength={500}
                />
                <p className="text-xs text-muted-foreground">{description.length}/500 characters</p>
              </div>

              {/* Validation Errors */}
              {validationErrors.length > 0 && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 space-y-1">
                  {validationErrors.map((err, i) => (
                    <p key={i} className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      {err}
                    </p>
                  ))}
                </div>
              )}

              {/* Submit Button */}
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitDisabled}>
                  {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Submit Request
                </Button>
              </div>
            </>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DatePicker({
  label,
  date,
  onSelect,
  disableBefore,
  disableAfter,
}: {
  label: string;
  date: Date | undefined;
  onSelect: (date: Date | undefined) => void;
  disableBefore?: Date;
  disableAfter?: Date;
}) {
  const disabledDays = (day: Date) => {
    if (disableBefore && day < disableBefore) return true;
    if (disableAfter && day > disableAfter) return true;
    return false;
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal",
              !date && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date ? format(date, "PPP") : "Pick a date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" selected={date} onSelect={onSelect} disabled={disabledDays} initialFocus />
        </PopoverContent>
      </Popover>
    </div>
  );
}
