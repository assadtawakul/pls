import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Minus, Save, X, Calendar, Clock } from "lucide-react";
import { useTimeEntries } from "@/hooks/useTimeEntries";
import { useEmployees } from "@/hooks/useEmployees";
import { useProjects } from "@/hooks/useProjects";
import { format, subDays } from "date-fns";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface EditableTaskLogModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface EditableEntry {
  id: string;
  date: string;
  employee_id: string;
  employee_name: string;
  project_id: string;
  project_name: string;
  description: string | null;
  hours_logged: number;
  isEdited: boolean;
  original_project_id: string;
  original_hours: number;
  original_description: string | null;
}

export function EditableTaskLogModal({ open, onOpenChange }: EditableTaskLogModalProps) {
  const [dateFrom, setDateFrom] = useState(format(subDays(new Date(), 30), "yyyy-MM-dd"));
  const [dateTo, setDateTo] = useState(format(new Date(), "yyyy-MM-dd"));
  const [editableEntries, setEditableEntries] = useState<EditableEntry[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [filterEmployee, setFilterEmployee] = useState<string>("all");
  const [filterProject, setFilterProject] = useState<string>("all");

  const { timeEntries, isLoading, updateTimeEntry } = useTimeEntries(undefined, dateFrom, dateTo);
  const { employees } = useEmployees();
  const { projects } = useProjects();

  const employeeMap = useMemo(() => {
    const map = new Map<string, string>();
    employees.forEach(e => map.set(e.id, `${e.first_name} ${e.last_name}`));
    return map;
  }, [employees]);

  const projectMap = useMemo(() => {
    const map = new Map<string, string>();
    projects.forEach(p => map.set(p.id, p.name));
    return map;
  }, [projects]);

  // Initialize editable entries when data loads
  useEffect(() => {
    if (timeEntries && timeEntries.length > 0) {
      const entries: EditableEntry[] = timeEntries.map((entry: any) => ({
        id: entry.id,
        date: entry.date,
        employee_id: entry.employee_id,
        employee_name: employeeMap.get(entry.employee_id) || "Unknown",
        project_id: entry.project_id,
        project_name: projectMap.get(entry.project_id) || "Unknown",
        description: entry.description,
        hours_logged: Number(entry.hours_logged) || 0,
        isEdited: false,
        original_project_id: entry.project_id,
        original_hours: Number(entry.hours_logged) || 0,
        original_description: entry.description,
      }));
      setEditableEntries(entries);
    } else {
      setEditableEntries([]);
    }
  }, [timeEntries, employeeMap, projectMap]);

  const handleHoursChange = (id: string, newHours: number) => {
    setEditableEntries(prev => prev.map(entry => {
      if (entry.id === id) {
        const clampedHours = Math.max(0, Math.min(24, newHours));
        const isEdited = clampedHours !== entry.original_hours || 
                         entry.project_id !== entry.original_project_id ||
                         entry.description !== entry.original_description;
        return { ...entry, hours_logged: clampedHours, isEdited };
      }
      return entry;
    }));
  };

  const handleProjectChange = (id: string, newProjectId: string) => {
    setEditableEntries(prev => prev.map(entry => {
      if (entry.id === id) {
        const newProjectName = projectMap.get(newProjectId) || "Unknown";
        const isEdited = entry.hours_logged !== entry.original_hours || 
                         newProjectId !== entry.original_project_id ||
                         entry.description !== entry.original_description;
        return { ...entry, project_id: newProjectId, project_name: newProjectName, isEdited };
      }
      return entry;
    }));
  };

  const handleDescriptionChange = (id: string, newDescription: string) => {
    setEditableEntries(prev => prev.map(entry => {
      if (entry.id === id) {
        const isEdited = entry.hours_logged !== entry.original_hours || 
                         entry.project_id !== entry.original_project_id ||
                         newDescription !== entry.original_description;
        return { ...entry, description: newDescription, isEdited };
      }
      return entry;
    }));
  };

  const adjustHours = (id: string, delta: number) => {
    const entry = editableEntries.find(e => e.id === id);
    if (entry) {
      handleHoursChange(id, entry.hours_logged + delta);
    }
  };

  const handleRevert = (id: string) => {
    setEditableEntries(prev => prev.map(entry => {
      if (entry.id === id) {
        return {
          ...entry,
          hours_logged: entry.original_hours,
          project_id: entry.original_project_id,
          project_name: projectMap.get(entry.original_project_id) || "Unknown",
          description: entry.original_description,
          isEdited: false,
        };
      }
      return entry;
    }));
  };

  const handleSaveAll = async () => {
    const editedEntries = editableEntries.filter(e => e.isEdited);
    if (editedEntries.length === 0) {
      toast.info("No changes to save");
      return;
    }

    setIsSaving(true);
    try {
      for (const entry of editedEntries) {
        await updateTimeEntry.mutateAsync({
          id: entry.id,
          project_id: entry.project_id,
          hours_logged: entry.hours_logged,
          description: entry.description,
        });
      }
      toast.success(`${editedEntries.length} entries updated successfully`);
      
      // Reset edited flags
      setEditableEntries(prev => prev.map(entry => ({
        ...entry,
        isEdited: false,
        original_hours: entry.hours_logged,
        original_project_id: entry.project_id,
        original_description: entry.description,
      })));
    } catch (error: any) {
      toast.error(error.message || "Failed to save changes");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredEditableEntries = editableEntries.filter(e => {
    if (filterEmployee !== "all" && e.employee_id !== filterEmployee) return false;
    if (filterProject !== "all" && e.project_id !== filterProject) return false;
    return true;
  });

  const totalHours = filteredEditableEntries.reduce((sum, e) => sum + e.hours_logged, 0);
  const editedCount = editableEntries.filter(e => e.isEdited).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">Task Log Summary - Editable</DialogTitle>
          <DialogDescription>
            Edit hours, shift to another project, or adjust task descriptions
          </DialogDescription>
        </DialogHeader>

        {/* Date Filters */}
        <div className="flex flex-wrap items-center gap-4 py-4 border-b">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">From:</span>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-[160px]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">To:</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-[160px]"
            />
          </div>
          <Select value={filterEmployee} onValueChange={setFilterEmployee}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Employees" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Employees</SelectItem>
              {employees.map(e => (
                <SelectItem key={e.id} value={e.id}>
                  {e.first_name} {e.last_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filterProject} onValueChange={setFilterProject}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Projects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Projects</SelectItem>
              {projects.map(p => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{totalHours.toFixed(1)} hours total</span>
          </div>
          {editedCount > 0 && (
            <Badge variant="secondary">{editedCount} modified</Badge>
          )}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredEditableEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Clock className="h-12 w-12 text-muted-foreground/40 mb-4" />
              <p className="text-muted-foreground">No time entries found for the selected date range</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="w-[100px]">Date</TableHead>
                  <TableHead className="w-[150px]">Employee</TableHead>
                  <TableHead className="w-[200px]">Project</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-[150px]">Hours</TableHead>
                  <TableHead className="w-[60px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEditableEntries.map((entry) => (
                  <TableRow 
                    key={entry.id} 
                    className={cn(
                      "hover:bg-muted/20",
                      entry.isEdited && "bg-warning/5 border-l-2 border-l-warning"
                    )}
                  >
                    <TableCell className="text-sm font-medium">
                      {format(new Date(entry.date), "MMM d")}
                    </TableCell>
                    <TableCell className="text-sm">{entry.employee_name}</TableCell>
                    <TableCell>
                      <Select
                        value={entry.project_id}
                        onValueChange={(value) => handleProjectChange(entry.id, value)}
                      >
                        <SelectTrigger className="w-full h-8 text-xs">
                          <SelectValue>{entry.project_name}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {projects.map((project) => (
                            <SelectItem key={project.id} value={project.id}>
                              {project.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input
                        value={entry.description || ""}
                        onChange={(e) => handleDescriptionChange(entry.id, e.target.value)}
                        placeholder="Enter description..."
                        className="h-8 text-xs"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="h-6 w-6"
                          onClick={() => adjustHours(entry.id, -0.5)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <Input
                          type="number"
                          step="0.5"
                          min="0"
                          max="24"
                          value={entry.hours_logged}
                          onChange={(e) => handleHoursChange(entry.id, parseFloat(e.target.value) || 0)}
                          className="w-16 h-8 text-center text-xs"
                        />
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="h-6 w-6"
                          onClick={() => adjustHours(entry.id, 0.5)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      {entry.isEdited && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6 text-muted-foreground hover:text-foreground"
                          onClick={() => handleRevert(entry.id)}
                          title="Revert changes"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t">
          <p className="text-xs text-muted-foreground">
            {filteredEditableEntries.length} entries • {editedCount} modified
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button 
              onClick={handleSaveAll} 
              disabled={editedCount === 0 || isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save All Changes
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
