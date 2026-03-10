import { useState } from "react";
import { format, subDays, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { Calendar, Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Badge } from "@/components/ui/badge";
import { SearchableEmployeeSelect } from "./SearchableEmployeeSelect";

export interface ReportFilterValues {
  dateRange: { from: Date; to: Date };
  department?: string;
  employee?: string;
  project?: string;
  client?: string;
  status?: string;
  manager?: string;
}

interface ReportFiltersProps {
  filters: ReportFilterValues;
  onFiltersChange: (filters: ReportFilterValues) => void;
  availableFilters?: ("department" | "employee" | "project" | "client" | "status" | "manager")[];
  departments?: { id: string; name: string }[];
  employees?: { id: string; name: string; department?: string }[];
  projects?: { id: string; name: string }[];
  clients?: { id: string; name: string }[];
  statuses?: { id: string; name: string }[];
  managers?: { id: string; name: string }[];
}

const presetRanges = [
  { label: "Today", getValue: () => ({ from: new Date(), to: new Date() }) },
  { label: "Last 7 days", getValue: () => ({ from: subDays(new Date(), 7), to: new Date() }) },
  { label: "Last 30 days", getValue: () => ({ from: subDays(new Date(), 30), to: new Date() }) },
  { label: "This Month", getValue: () => ({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) }) },
  { label: "Last Month", getValue: () => ({ from: startOfMonth(subMonths(new Date(), 1)), to: endOfMonth(subMonths(new Date(), 1)) }) },
  { label: "Last 3 Months", getValue: () => ({ from: subMonths(new Date(), 3), to: new Date() }) },
  { label: "Last 6 Months", getValue: () => ({ from: subMonths(new Date(), 6), to: new Date() }) },
];

export function ReportFilters({
  filters,
  onFiltersChange,
  availableFilters = [],
  departments = [],
  employees = [],
  projects = [],
  clients = [],
  statuses = [],
  managers = [],
}: ReportFiltersProps) {
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // Filter employees by selected department
  const filteredEmployees = filters.department
    ? employees.filter((e) => e.department === filters.department)
    : employees;

  const handleDateRangeChange = (range: { from: Date; to: Date }) => {
    onFiltersChange({ ...filters, dateRange: range });
    setIsDatePickerOpen(false);
  };

  const clearAllFilters = () => {
    onFiltersChange({
      dateRange: { from: subDays(new Date(), 30), to: new Date() },
    });
  };

  const activeFilterCount = [
    filters.department,
    filters.employee,
    filters.project,
    filters.client,
    filters.status,
    filters.manager,
  ].filter(Boolean).length;

  return (
    <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-gradient-to-r from-muted/50 to-muted/30 border border-border/50">
      {/* Date Range Picker */}
      <Popover open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-9 gap-2 bg-background">
            <Calendar className="h-4 w-4" />
            <span className="text-xs">
              {format(filters.dateRange.from, "MMM d")} - {format(filters.dateRange.to, "MMM d, yyyy")}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="flex">
            <div className="border-r p-2 space-y-1">
              <p className="text-xs font-medium text-muted-foreground px-2 mb-2">Quick Select</p>
              {presetRanges.map((preset) => (
                <Button
                  key={preset.label}
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-xs"
                  onClick={() => handleDateRangeChange(preset.getValue())}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
            <div className="p-2">
              <CalendarComponent
                mode="range"
                selected={{ from: filters.dateRange.from, to: filters.dateRange.to }}
                onSelect={(range) => {
                  if (range?.from && range?.to) {
                    handleDateRangeChange({ from: range.from, to: range.to });
                  }
                }}
                numberOfMonths={2}
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {/* Department Filter */}
      {availableFilters.includes("department") && departments.length > 0 && (
        <Select
          value={filters.department || "all"}
          onValueChange={(value) => 
            onFiltersChange({ ...filters, department: value === "all" ? undefined : value, employee: undefined })
          }
        >
          <SelectTrigger className="h-9 w-[140px] text-xs bg-background">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((dept) => (
              <SelectItem key={dept.id} value={dept.id}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Searchable Employee Filter */}
      {availableFilters.includes("employee") && filteredEmployees.length > 0 && (
        <SearchableEmployeeSelect
          employees={filteredEmployees}
          value={filters.employee}
          onValueChange={(value) => 
            onFiltersChange({ ...filters, employee: value })
          }
          placeholder="All Employees"
        />
      )}

      {/* Manager Filter */}
      {availableFilters.includes("manager") && managers.length > 0 && (
        <Select
          value={filters.manager || "all"}
          onValueChange={(value) =>
            onFiltersChange({ ...filters, manager: value === "all" ? undefined : value })
          }
        >
          <SelectTrigger className="h-9 w-[160px] text-xs bg-background">
            <SelectValue placeholder="Manager" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Managers</SelectItem>
            {managers.map((mgr) => (
              <SelectItem key={mgr.id} value={mgr.id}>
                {mgr.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Project Filter */}
      {availableFilters.includes("project") && projects.length > 0 && (
        <Select
          value={filters.project || "all"}
          onValueChange={(value) => 
            onFiltersChange({ ...filters, project: value === "all" ? undefined : value })
          }
        >
          <SelectTrigger className="h-9 w-[160px] text-xs bg-background">
            <SelectValue placeholder="Project" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            {projects.map((proj) => (
              <SelectItem key={proj.id} value={proj.id}>
                {proj.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Client Filter */}
      {availableFilters.includes("client") && clients.length > 0 && (
        <Select
          value={filters.client || "all"}
          onValueChange={(value) => 
            onFiltersChange({ ...filters, client: value === "all" ? undefined : value })
          }
        >
          <SelectTrigger className="h-9 w-[160px] text-xs bg-background">
            <SelectValue placeholder="Client" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Clients</SelectItem>
            {clients.map((client) => (
              <SelectItem key={client.id} value={client.id}>
                {client.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {/* Active Filters Badge & Clear */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1 text-xs">
            <Filter className="h-3 w-3" />
            {activeFilterCount} filter{activeFilterCount > 1 ? "s" : ""}
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={clearAllFilters}
          >
            <X className="h-3 w-3 mr-1" />
            Clear
          </Button>
        </div>
      )}
    </div>
  );
}
