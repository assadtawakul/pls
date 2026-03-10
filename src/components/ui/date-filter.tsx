import { useState } from "react";
import { format, subDays } from "date-fns";
import { Calendar as CalendarIcon, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type DatePreset = "today" | "yesterday" | "last7days" | "last30days" | "custom";

interface DateFilterProps {
  date: Date;
  onDateChange: (date: Date) => void;
  className?: string;
}

export function DateFilter({ date, onDateChange, className }: DateFilterProps) {
  const [preset, setPreset] = useState<DatePreset>("today");
  const [isOpen, setIsOpen] = useState(false);

  const handlePresetChange = (value: DatePreset) => {
    setPreset(value);
    switch (value) {
      case "today":
        onDateChange(new Date());
        break;
      case "yesterday":
        onDateChange(subDays(new Date(), 1));
        break;
      case "last7days":
        onDateChange(subDays(new Date(), 7));
        break;
      case "last30days":
        onDateChange(subDays(new Date(), 30));
        break;
    }
  };

  const handleDateSelect = (selectedDate: Date | undefined) => {
    if (selectedDate) {
      setPreset("custom");
      onDateChange(selectedDate);
      setIsOpen(false);
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Select value={preset} onValueChange={handlePresetChange}>
        <SelectTrigger className="w-[140px] h-9 bg-card">
          <SelectValue placeholder="Select range" />
        </SelectTrigger>
        <SelectContent className="bg-popover">
          <SelectItem value="today">Today</SelectItem>
          <SelectItem value="yesterday">Yesterday</SelectItem>
          <SelectItem value="last7days">Last 7 days</SelectItem>
          <SelectItem value="last30days">Last 30 days</SelectItem>
          <SelectItem value="custom">Custom</SelectItem>
        </SelectContent>
      </Select>

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "h-9 justify-start text-left font-normal bg-card",
              !date && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date ? format(date, "MMM d, yyyy") : "Pick a date"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0 bg-popover" align="start">
          <Calendar
            mode="single"
            selected={date}
            onSelect={handleDateSelect}
            initialFocus
            className="pointer-events-auto"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

interface DepartmentFilterProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function DepartmentFilter({ value, onChange, className }: DepartmentFilterProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn("w-[150px] h-9 bg-card", className)}>
        <SelectValue placeholder="All Departments" />
      </SelectTrigger>
      <SelectContent className="bg-popover">
        <SelectItem value="all">All Departments</SelectItem>
        <SelectItem value="ops">Operations</SelectItem>
        <SelectItem value="hr">HR</SelectItem>
        <SelectItem value="accounts">Accounts</SelectItem>
        <SelectItem value="finance">Finance</SelectItem>
      </SelectContent>
    </Select>
  );
}
