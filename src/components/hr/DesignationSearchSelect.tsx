import { useState, useMemo } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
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
import { DESIGNATIONS } from "@/lib/designations";

interface DesignationSearchSelectProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

// Group designations by category for better UX
const DESIGNATION_GROUPS = {
  "Engineering": DESIGNATIONS.filter(d => 
    d.includes("Software Engineer") || d.includes("Solutions Architect") || d.includes("Head of Engineering")
  ),
  "Quality Assurance": DESIGNATIONS.filter(d => 
    d.includes("QA") || d.includes("Quality Assurance")
  ),
  "DevOps": DESIGNATIONS.filter(d => d.includes("DevOps")),
  "Design & Animation": DESIGNATIONS.filter(d => 
    d.includes("Graphic") || d.includes("UIUX") || d.includes("Animation") || d.includes("Designer")
  ),
  "Product": DESIGNATIONS.filter(d => 
    d.includes("Product") && !d.includes("Director Of Professional")
  ),
  "Project & Engagement Management": DESIGNATIONS.filter(d => 
    d.includes("Project Manager") || d.includes("Engagement") || d.includes("Director Of Professional")
  ),
  "Business Development": DESIGNATIONS.filter(d => d.includes("Business Development")),
  "Sales": DESIGNATIONS.filter(d => 
    d.includes("Sales") || d.includes("Account Executive") || d.includes("SDR")
  ),
  "HR & Operations": DESIGNATIONS.filter(d => 
    d.includes("HR") || d.includes("Operations") || d.includes("TA")
  ),
  "Finance & Accounts": DESIGNATIONS.filter(d => d.includes("Finance") || d.includes("Accounts")),
  "Marketing": DESIGNATIONS.filter(d => d.includes("Marketing") || d.includes("Marketer")),
  "IT & Infrastructure": DESIGNATIONS.filter(d => d.includes("IT Assets") || d.includes("Infrastructure")),
  "Admin": DESIGNATIONS.filter(d => d.includes("Admin")),
  "L&D, PMO, RP": DESIGNATIONS.filter(d => 
    d.includes("L&D") || d.includes("PMO") || d.includes("RP")
  ),
  "Content & Other": DESIGNATIONS.filter(d => 
    d.includes("Content") || d.includes("DE, FD") || d.includes("CTO") || d.includes("Chief")
  ),
};

export function DesignationSearchSelect({ value, onChange, placeholder = "Select designation..." }: DesignationSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredDesignations = useMemo(() => {
    if (!searchQuery.trim()) return DESIGNATIONS;
    const query = searchQuery.toLowerCase();
    return DESIGNATIONS.filter(d => d.toLowerCase().includes(query));
  }, [searchQuery]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          {value || placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput 
            placeholder="Search designations..." 
            value={searchQuery}
            onValueChange={setSearchQuery}
          />
          <CommandList className="max-h-[300px]">
            <CommandEmpty>No designation found.</CommandEmpty>
            {filteredDesignations.length > 0 && (
              <CommandGroup>
                {filteredDesignations.map((designation) => (
                  <CommandItem
                    key={designation}
                    value={designation}
                    onSelect={() => {
                      onChange(designation);
                      setOpen(false);
                      setSearchQuery("");
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === designation ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {designation}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
