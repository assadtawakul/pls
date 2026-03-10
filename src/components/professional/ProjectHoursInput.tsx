import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";

interface ProjectHour {
  id: string;
  projectId: string;
  projectName: string;
  hours: number;
}

interface ProjectOption {
  id: string;
  name: string;
}

interface ProjectHoursInputProps {
  projects: ProjectOption[];
  value: ProjectHour[];
  onChange: (value: ProjectHour[]) => void;
  maxHours?: number;
}

export function ProjectHoursInput({
  projects,
  value,
  onChange,
  maxHours = 24,
}: ProjectHoursInputProps) {
  const totalHours = value.reduce((sum, item) => sum + item.hours, 0);
  const remainingHours = maxHours - totalHours;

  const addProjectHour = () => {
    const newItem: ProjectHour = {
      id: crypto.randomUUID(),
      projectId: "",
      projectName: "",
      hours: 0,
    };
    onChange([...value, newItem]);
  };

  const updateProjectHour = (id: string, updates: Partial<ProjectHour>) => {
    onChange(
      value.map((item) => {
        if (item.id === id) {
          const updated = { ...item, ...updates };
          // If projectId changed, update projectName
          if (updates.projectId) {
            const project = projects.find((p) => p.id === updates.projectId);
            updated.projectName = project?.name || "";
          }
          return updated;
        }
        return item;
      })
    );
  };

  const removeProjectHour = (id: string) => {
    onChange(value.filter((item) => item.id !== id));
  };

  // Get available projects (not already selected)
  const getAvailableProjects = (currentId: string) => {
    const selectedIds = value.filter((v) => v.id !== currentId).map((v) => v.projectId);
    return projects.filter((p) => !selectedIds.includes(p.id));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>Project Hours Breakdown</Label>
        <div className="text-sm text-muted-foreground">
          <span className={totalHours > maxHours ? "text-destructive font-medium" : ""}>
            {totalHours.toFixed(1)}
          </span>
          <span> / {maxHours} hours</span>
        </div>
      </div>

      {value.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <p className="text-sm mb-2">No project hours added yet</p>
            <Button type="button" variant="outline" size="sm" onClick={addProjectHour}>
              <Plus className="h-4 w-4 mr-2" />
              Add Project Hours
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {value.map((item, index) => (
            <div key={item.id} className="flex items-end gap-3 p-3 bg-muted/50 rounded-lg">
              <div className="flex-1 space-y-2">
                <Label className="text-xs text-muted-foreground">Project</Label>
                <Select
                  value={item.projectId}
                  onValueChange={(projectId) => updateProjectHour(item.id, { projectId })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {getAvailableProjects(item.id).map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-24 space-y-2">
                <Label className="text-xs text-muted-foreground">Hours</Label>
                <Input
                  type="number"
                  min="0.5"
                  max={remainingHours + item.hours}
                  step="0.5"
                  value={item.hours || ""}
                  onChange={(e) =>
                    updateProjectHour(item.id, { hours: parseFloat(e.target.value) || 0 })
                  }
                  placeholder="0"
                />
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive"
                onClick={() => removeProjectHour(item.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}

          {projects.length > value.length && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addProjectHour}
              className="w-full"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Another Project
            </Button>
          )}
        </div>
      )}

      {totalHours > maxHours && (
        <p className="text-sm text-destructive">
          Total hours ({totalHours.toFixed(1)}) exceeds available hours ({maxHours})
        </p>
      )}
    </div>
  );
}
