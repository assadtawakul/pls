import { useState, useMemo } from "react";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  designation?: string | null;
  department?: string | null;
  avatar_url?: string | null;
  status?: string;
}

interface EmployeeSearchSelectProps {
  employees: Employee[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  allowClear?: boolean;
  filterFn?: (employee: Employee) => boolean;
}

export function EmployeeSearchSelect({
  employees,
  value,
  onValueChange,
  placeholder = "Select employee...",
  disabled = false,
  className,
  allowClear = true,
  filterFn,
}: EmployeeSearchSelectProps) {
  const [open, setOpen] = useState(false);

  // Filter to active employees by default and apply custom filter if provided
  const filteredEmployees = useMemo(() => {
    let filtered = employees.filter(e => e.status !== "terminated" && e.status !== "resigned");
    if (filterFn) {
      filtered = filtered.filter(filterFn);
    }
    return filtered;
  }, [employees, filterFn]);

  const selectedEmployee = useMemo(() => {
    return filteredEmployees.find(e => e.id === value);
  }, [filteredEmployees, value]);

  const handleSelect = (employeeId: string) => {
    onValueChange(employeeId === value ? "" : employeeId);
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onValueChange("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn(
            "w-full justify-between font-normal",
            !value && "text-muted-foreground",
            className
          )}
        >
          {selectedEmployee ? (
            <div className="flex items-center gap-2 overflow-hidden">
              <Avatar className="h-5 w-5">
                <AvatarImage src={selectedEmployee.avatar_url || ""} />
                <AvatarFallback className="text-[10px]">
                  {selectedEmployee.first_name?.[0]}{selectedEmployee.last_name?.[0]}
                </AvatarFallback>
              </Avatar>
              <span className="truncate">
                {selectedEmployee.first_name} {selectedEmployee.last_name}
              </span>
            </div>
          ) : (
            <span>{placeholder}</span>
          )}
          <div className="flex items-center gap-1 shrink-0">
            {allowClear && value && (
              <X
                className="h-4 w-4 opacity-50 hover:opacity-100 cursor-pointer"
                onClick={handleClear}
              />
            )}
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          </div>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search employees..." />
          <CommandList>
            <CommandEmpty>No employee found.</CommandEmpty>
            <CommandGroup>
              {filteredEmployees.map((employee) => (
                <CommandItem
                  key={employee.id}
                  value={`${employee.first_name} ${employee.last_name} ${employee.designation || ""} ${employee.department || ""}`}
                  onSelect={() => handleSelect(employee.id)}
                  className="flex items-center gap-2 py-2"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={employee.avatar_url || ""} />
                    <AvatarFallback className="text-[10px]">
                      {employee.first_name?.[0]}{employee.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="font-medium truncate">
                      {employee.first_name} {employee.last_name}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">
                      {employee.designation || employee.department || "No designation"}
                    </span>
                  </div>
                  <Check
                    className={cn(
                      "h-4 w-4 shrink-0",
                      value === employee.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
