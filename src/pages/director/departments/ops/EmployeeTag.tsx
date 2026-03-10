import { useState, useMemo } from "react";
import { Tag, X, Search, User, Calendar } from "lucide-react";
import { format } from "date-fns";
import DepartmentPage from "../DepartmentPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useEmployees } from "@/hooks/useEmployees";
import { useEmployeeDailyTags, DAILY_TAG_TYPES, DailyTagType } from "@/hooks/useEmployeeDailyTags";

// Ops should only see these tag types (exclude system-generated late)
const OPS_TAG_TYPES = DAILY_TAG_TYPES.filter(t => !["late"].includes(t.value));
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function OpsEmployeeTag() {
  const { employees } = useEmployees();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const { tags, isLoading, addTag, removeTag } = useEmployeeDailyTags(selectedDate);
  const [searchQuery, setSearchQuery] = useState("");

  // Group tags by employee
  const employeeTagsMap = useMemo(() => {
    return tags.reduce((acc, tag) => {
      if (!acc[tag.employee_id]) {
        acc[tag.employee_id] = [];
      }
      acc[tag.employee_id].push(tag);
      return acc;
    }, {} as Record<string, typeof tags>);
  }, [tags]);

  // Filter employees based on search (exclude terminated)
  const filteredEmployees = useMemo(() => {
    return employees
      .filter(emp => emp.status === "active")
      .filter(emp =>
        emp.first_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.last_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.employee_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (emp.department?.toLowerCase() || "").includes(searchQuery.toLowerCase())
      );
  }, [employees, searchQuery]);

  const handleAddTag = async (employeeId: string, tagType: DailyTagType) => {
    // Check if tag already exists
    const existingTags = employeeTagsMap[employeeId] || [];
    if (existingTags.some(t => t.tag_type === tagType)) {
      toast.error("This employee already has this tag for today");
      return;
    }

    try {
      await addTag.mutateAsync({
        employee_id: employeeId,
        tag_type: tagType,
      });
      toast.success("Tag assigned successfully");
    } catch {
      toast.error("Failed to assign tag");
    }
  };

  const handleRemoveTag = async (tagId: string) => {
    try {
      await removeTag.mutateAsync(tagId);
      toast.success("Tag removed successfully");
    } catch {
      toast.error("Failed to remove tag");
    }
  };

  const getTagColor = (tagType: DailyTagType) => {
    const tagDef = DAILY_TAG_TYPES.find(t => t.value === tagType);
    return tagDef?.color || "bg-muted text-muted-foreground";
  };

  const getTagLabel = (tagType: DailyTagType) => {
    const tagDef = DAILY_TAG_TYPES.find(t => t.value === tagType);
    return tagDef?.label || tagType;
  };

  return (
    <DepartmentPage
      title="Employee Tags"
      description="Assign daily attendance tags to employees"
      icon={Tag}
      department="ops"
    >
      <div className="space-y-4">
        {/* Header */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
              <div className="flex flex-col sm:flex-row gap-4 flex-1">
                {/* Date Picker */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                      <Calendar className="mr-2 h-4 w-4" />
                      {format(selectedDate, "PPP")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={selectedDate}
                      onSelect={(date) => date && setSelectedDate(date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>

                {/* Search */}
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search employees..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tag Types Legend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Available Tags</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {OPS_TAG_TYPES.map(tagType => (
                <Badge key={tagType.value} className={tagType.color}>
                  {tagType.label}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Employees with Tags */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Employee Tags for {format(selectedDate, "MMMM d, yyyy")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : filteredEmployees.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No employees found</div>
            ) : (
              <div className="space-y-2">
                {filteredEmployees.map((employee) => {
                  const empTags = employeeTagsMap[employee.id] || [];
                  return (
                    <div
                      key={employee.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-3 border rounded-lg gap-3 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                          <User className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium truncate">
                            {employee.first_name} {employee.last_name}
                          </div>
                          <div className="text-sm text-muted-foreground truncate">
                            {employee.employee_code} • {employee.department || "No Dept"}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                        {/* Show assigned tags */}
                        {empTags.map((tag) => (
                          <Badge
                            key={tag.id}
                            className={cn(getTagColor(tag.tag_type), "pr-1")}
                          >
                            {getTagLabel(tag.tag_type)}
                            <button
                              onClick={() => handleRemoveTag(tag.id)}
                              className="ml-1 p-0.5 rounded-full hover:bg-black/10"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                        
                        {/* Tag assignment dropdown */}
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" size="sm" className="h-7 px-2">
                              <Tag className="h-3 w-3 mr-1" />
                              Add Tag
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[200px] p-0" align="end">
                            <Command>
                              <CommandInput placeholder="Search tags..." />
                              <CommandList>
                                <CommandEmpty>No tags found.</CommandEmpty>
                                <CommandGroup>
                                  {OPS_TAG_TYPES.map((tagType) => {
                                    const isAssigned = empTags.some(t => t.tag_type === tagType.value);
                                    return (
                                      <CommandItem
                                        key={tagType.value}
                                        disabled={isAssigned}
                                        onSelect={() => handleAddTag(employee.id, tagType.value)}
                                        className={cn(isAssigned && "opacity-50")}
                                      >
                                        <Badge className={cn(tagType.color, "mr-2")}>
                                          {tagType.label}
                                        </Badge>
                                        {isAssigned && <span className="text-xs text-muted-foreground">(assigned)</span>}
                                      </CommandItem>
                                    );
                                  })}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DepartmentPage>
  );
}
