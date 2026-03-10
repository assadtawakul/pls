import { useState } from "react";
import { Boxes, Plus, Trash2, ToggleLeft, ToggleRight, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CleanTable, StatusBadge } from "@/components/ui/clean-table";
import { useInternalProjects } from "@/hooks/useInternalProjects";
import { useProjects } from "@/hooks/useProjects";
import { toast } from "sonner";

export default function InternalProjects() {
  const { internalProjects, isLoading, addInternalProject, updateInternalProject, removeInternalProject } = useInternalProjects();
  const { projects } = useProjects();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [autoAssign, setAutoAssign] = useState(true);

  // Get projects that are not already internal
  const availableProjects = projects.filter(
    p => !internalProjects.some(ip => ip.project_id === p.id)
  );

  const handleAdd = async () => {
    if (!selectedProjectId) {
      toast.error("Please select a project");
      return;
    }

    try {
      await addInternalProject.mutateAsync({
        projectId: selectedProjectId,
        autoAssign,
      });
      toast.success("Internal project added");
      setIsAddOpen(false);
      setSelectedProjectId("");
      setAutoAssign(true);
    } catch (error: any) {
      toast.error(error.message || "Failed to add internal project");
    }
  };

  const handleToggleAutoAssign = async (id: string, currentValue: boolean) => {
    try {
      await updateInternalProject.mutateAsync({
        id,
        autoAssign: !currentValue,
      });
      toast.success("Auto-assign setting updated");
    } catch (error) {
      toast.error("Failed to update setting");
    }
  };

  const handleRemove = async (id: string) => {
    if (!confirm("Remove this project from internal projects list?")) return;
    
    try {
      await removeInternalProject.mutateAsync(id);
      toast.success("Project removed from internal list");
    } catch (error) {
      toast.error("Failed to remove project");
    }
  };

  const columns = [
    {
      key: "project",
      header: "Project Name",
      render: (ip: any) => (
        <span className="font-medium">{ip.project?.name || "Unknown"}</span>
      ),
    },
    {
      key: "status",
      header: "Project Status",
      render: (ip: any) => (
        <StatusBadge
          status={ip.project?.status?.replace("_", " ").toUpperCase() || "—"}
          variant={ip.project?.status === "active" ? "success" : "muted"}
        />
      ),
    },
    {
      key: "auto_assign",
      header: "Auto-Assign New Employees",
      render: (ip: any) => (
        <div className="flex items-center gap-2">
          <Switch
            checked={ip.auto_assign_new_employees}
            onCheckedChange={() => handleToggleAutoAssign(ip.id, ip.auto_assign_new_employees)}
          />
          <span className="text-sm text-muted-foreground">
            {ip.auto_assign_new_employees ? "Enabled" : "Disabled"}
          </span>
        </div>
      ),
    },
    {
      key: "created_at",
      header: "Added On",
      render: (ip: any) => new Date(ip.created_at).toLocaleDateString(),
    },
    {
      key: "actions",
      header: "",
      render: (ip: any) => (
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive hover:bg-destructive/10"
          onClick={() => handleRemove(ip.id)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  if (isLoading) {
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
            <Boxes className="h-8 w-8 text-primary" />
            Internal Projects
          </h1>
          <p className="text-muted-foreground">
            Manage common internal projects that are auto-assigned to new employees
          </p>
        </div>
        <Button onClick={() => setIsAddOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Internal Project
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Auto-Assignment Info</CardTitle>
          <CardDescription>
            Projects marked as "internal" with auto-assign enabled will be automatically 
            assigned to every new employee when they join the organization.
          </CardDescription>
        </CardHeader>
      </Card>

      <CleanTable
        data={internalProjects}
        columns={columns}
        emptyMessage="No internal projects configured. Add projects that should be auto-assigned to new employees."
      />

      {/* Add Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Internal Project</DialogTitle>
            <DialogDescription>
              Select a project to mark as an internal/common project.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Project</Label>
              <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a project" />
                </SelectTrigger>
                <SelectContent>
                  {availableProjects.length === 0 ? (
                    <div className="p-4 text-sm text-muted-foreground text-center">
                      No available projects
                    </div>
                  ) : (
                    availableProjects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-Assign to New Employees</Label>
                <p className="text-sm text-muted-foreground">
                  Automatically assign this project when new employees are added
                </p>
              </div>
              <Switch
                checked={autoAssign}
                onCheckedChange={setAutoAssign}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleAdd} 
              disabled={!selectedProjectId || addInternalProject.isPending}
            >
              Add Project
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
