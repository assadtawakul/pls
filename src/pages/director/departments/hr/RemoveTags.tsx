import { useState } from "react";
import { Tag, Loader2, Users, Trash2, Search, RefreshCw, CalendarIcon, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CleanTable, AvatarCell } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useEmployees } from "@/hooks/useEmployees";
import { useEmployeeTags, TAG_TYPES, ADHERENCE_TAG_TYPES } from "@/hooks/useEmployeeTags";
import { useToast } from "@/hooks/use-toast";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const ALL_TAG_TYPES = [...TAG_TYPES, ...ADHERENCE_TAG_TYPES];

export default function HRRemoveTags() {
  const { toast } = useToast();
  const { organization } = useUserOrganization();
  const { employees, isLoading } = useEmployees();
  const { tags: allTags, removeTag, updateTag, isLoading: tagsLoading } = useEmployeeTags();
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [tagTypeFilter, setTagTypeFilter] = useState<string>("all");
  const [employeeFilter, setEmployeeFilter] = useState<string>("all");

  const handleRemoveTag = async (tagId: string, tagName: string, employeeName: string) => {
    try {
      await removeTag.mutateAsync(tagId);
      setRefreshKey(prev => prev + 1); // Force refresh
      toast({ title: "Success", description: `Tag "${tagName}" removed from ${employeeName}` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleRemoveAllTags = async (employeeId: string, employeeName: string) => {
    const employeeTags = allTags.filter(t => t.employee_id === employeeId);
    for (const tag of employeeTags) {
      await removeTag.mutateAsync(tag.id);
    }
    setRefreshKey(prev => prev + 1);
    toast({ title: "Success", description: `All tags removed from ${employeeName}` });
  };

  const handleChangeTagType = async (tagId: string, newType: string, employeeName: string) => {
    try {
      await updateTag.mutateAsync({ tagId, tagType: newType });
      setRefreshKey(prev => prev + 1);
      toast({ title: "Success", description: `Tag updated for ${employeeName}` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  // Group tags by employee with filters
  const employeesWithTags = employees.map(emp => {
    let empTags = allTags.filter(t => t.employee_id === emp.id);
    
    // Filter by tag type
    if (tagTypeFilter !== "all") {
      empTags = empTags.filter(t => t.tag_type === tagTypeFilter);
    }
    
  // Filter by date range using tag_date
    if (dateFrom) {
      const fromStr = format(dateFrom, "yyyy-MM-dd");
      empTags = empTags.filter(t => t.tag_date >= fromStr);
    }
    if (dateTo) {
      const toStr = format(dateTo, "yyyy-MM-dd");
      empTags = empTags.filter(t => t.tag_date <= toStr);
    }
    
    // Filter by employee
    if (employeeFilter !== "all") {
      if (emp.id !== employeeFilter) return { ...emp, tags: [] };
    }
    
    return {
      ...emp,
      tags: empTags,
    };
  }).filter(emp => emp.tags.length > 0);

  const filteredEmployees = employeesWithTags.filter(emp => 
    `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalTags = allTags.length;
  const tagsByType = ALL_TAG_TYPES.map(type => ({
    ...type,
    count: allTags.filter(t => t.tag_type === type.value).length,
  }));

  const getTagColor = (tagType: string) => {
    const type = ALL_TAG_TYPES.find(t => t.value === tagType);
    return type?.color || "bg-gray-500/10 text-gray-600 border-gray-500/20";
  };

  const getTagLabel = (tagType: string) => {
    const type = ALL_TAG_TYPES.find(t => t.value === tagType);
    return type?.label || tagType;
  };

  const columns = [
    {
      key: "name",
      header: "Employee",
      render: (item: any) => (
        <AvatarCell 
          name={`${item.first_name} ${item.last_name}`} 
          subtitle={item.department?.toUpperCase()} 
        />
      ),
    },
    {
      key: "tags",
      header: "Tags",
      render: (item: any) => (
        <div className="flex flex-wrap gap-2">
          {item.tags.map((tag: any) => (
            <div key={tag.id} className="flex items-center gap-1">
              <Badge variant="outline" className={`gap-1 ${getTagColor(tag.tag_type)}`}>
                {tag.tag_name}
              </Badge>
              <Select
                value={tag.tag_type}
                onValueChange={(newType) => handleChangeTagType(tag.id, newType, `${item.first_name} ${item.last_name}`)}
              >
                <SelectTrigger className="h-6 w-6 p-0 border-0 bg-transparent">
                  <Edit2 className="h-3 w-3 text-muted-foreground" />
                </SelectTrigger>
                <SelectContent>
                  {ALL_TAG_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      <span className={`inline-block w-2 h-2 rounded-full mr-2 ${type.color.split(' ')[0]}`}></span>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button className="hover:text-destructive transition-colors">
                    <Trash2 className="h-3 w-3" />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remove Tag</AlertDialogTitle>
                    <AlertDialogDescription>
                      Remove "{tag.tag_name}" from {item.first_name} {item.last_name}?
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction 
                      onClick={() => handleRemoveTag(tag.id, tag.tag_name, `${item.first_name} ${item.last_name}`)}
                    >
                      Remove
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))}
        </div>
      ),
    },
    {
      key: "tag_count",
      header: "Count",
      render: (item: any) => (
        <span className="font-medium">{item.tags.length}</span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item: any) => (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
              <Trash2 className="h-4 w-4 mr-1" />
              Remove All
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove All Tags</AlertDialogTitle>
              <AlertDialogDescription>
                Remove all {item.tags.length} tags from {item.first_name} {item.last_name}?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={() => handleRemoveAllTags(item.id, `${item.first_name} ${item.last_name}`)}
              >
                Remove All
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ),
    },
  ];

  if (isLoading || tagsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Tag className="h-8 w-8 text-primary" />
            Remove Tags
          </h1>
          <p className="text-muted-foreground">Remove tags from employees</p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => setRefreshKey(prev => prev + 1)}
          className="gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CleanStatCard label="Employees with Tags" value={employeesWithTags.length} icon={<Users className="h-5 w-5" />} />
        <CleanStatCard label="Total Tags" value={totalTags} color="warning" icon={<Tag className="h-5 w-5" />} />
        <CleanStatCard label="Tag Types" value={TAG_TYPES.length} color="info" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("w-[180px] justify-start text-left font-normal", !dateFrom && "text-muted-foreground")}>
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateFrom ? format(dateFrom, "PPP") : "From date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus />
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("w-[180px] justify-start text-left font-normal", !dateTo && "text-muted-foreground")}>
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateTo ? format(dateTo, "PPP") : "To date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus />
          </PopoverContent>
        </Popover>
        
        <Select value={employeeFilter} onValueChange={setEmployeeFilter}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All Employees" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Employees</SelectItem>
            {employees.map(emp => (
              <SelectItem key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={tagTypeFilter} onValueChange={setTagTypeFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Tag Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Tag Types</SelectItem>
            {ALL_TAG_TYPES.map(type => (
              <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        {(dateFrom || dateTo || tagTypeFilter !== "all" || employeeFilter !== "all") && (
          <Button variant="ghost" size="sm" onClick={() => { setDateFrom(undefined); setDateTo(undefined); setTagTypeFilter("all"); setEmployeeFilter("all"); }}>
            Clear Filters
          </Button>
        )}
      </div>

      {/* Tag type breakdown */}
      <div className="flex flex-wrap gap-2">
        {tagsByType.filter(t => t.count > 0).map(type => (
          <Badge key={type.value} variant="outline" className={type.color}>
            {type.label}: {type.count}
          </Badge>
        ))}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search employees..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 bg-muted/50 border-0"
        />
      </div>
      {filteredEmployees.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Tag className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p>No employees with tags found</p>
          <p className="text-sm mt-2">Tags are assigned from Employee Tag and Manage Adherence modules</p>
        </div>
      ) : (
        <CleanTable
          data={filteredEmployees}
          columns={columns}
          emptyMessage="No employees with tags"
        />
      )}
    </div>
  );
}
