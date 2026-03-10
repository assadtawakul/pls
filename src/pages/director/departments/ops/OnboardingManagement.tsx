import { useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { UserPlus, Plus, Pencil, Trash2, CheckCircle, Clock, AlertTriangle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useOnboardingTasks, useOnboardingProgress } from "@/hooks/useOnboarding";
import { useEmployees } from "@/hooks/useEmployees";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type OnboardingTask = Database["public"]["Tables"]["onboarding_tasks"]["Row"];

export default function OnboardingManagement() {
  const { tasks, isLoading: tasksLoading, createTask, updateTask, deleteTask } = useOnboardingTasks();
  const { progress, isLoading: progressLoading } = useOnboardingProgress();
  const { employees } = useEmployees();
  const [activeTab, setActiveTab] = useState("employees");
  const [isTaskOpen, setIsTaskOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<OnboardingTask | null>(null);
  const [deleteTaskId, setDeleteTaskId] = useState<string | null>(null);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    department: "" as Database["public"]["Enums"]["department_type"] | "",
    is_required: true,
    order_index: 0,
  });

  const newEmployees = employees.filter(e => e.onboarding_status === "pending" || e.onboarding_status === "in_progress");
  const isLoading = tasksLoading || progressLoading;

  const getEmployeeProgress = (employeeId: string) => {
    const empProgress = progress.find(p => p.employee.id === employeeId);
    return empProgress?.progress || 0;
  };

  const handleSaveTask = async () => {
    try {
      const taskData = {
        title: taskForm.title,
        description: taskForm.description || null,
        department: (taskForm.department || null) as Database["public"]["Enums"]["department_type"] | null,
        is_required: taskForm.is_required,
        order_index: taskForm.order_index,
      };
      if (selectedTask) {
        await updateTask.mutateAsync({ id: selectedTask.id, ...taskData });
      } else {
        await createTask.mutateAsync(taskData);
      }
      setIsTaskOpen(false);
      setSelectedTask(null);
      setTaskForm({ title: "", description: "", department: "", is_required: true, order_index: 0 });
    } catch (error) {
      toast.error("Failed to save task");
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTaskId) return;
    try {
      await deleteTask.mutateAsync(deleteTaskId);
      setDeleteTaskId(null);
    } catch (error) {
      toast.error("Failed to delete task");
    }
  };


  const openEditTask = (task: OnboardingTask) => {
    setSelectedTask(task);
    setTaskForm({
      title: task.title,
      description: task.description || "",
      department: task.department || "",
      is_required: task.is_required ?? true,
      order_index: task.order_index ?? 0,
    });
    setIsTaskOpen(true);
  };

  const stats = {
    total: newEmployees.length,
    pending: newEmployees.filter(e => e.onboarding_status === "pending").length,
    inProgress: newEmployees.filter(e => e.onboarding_status === "in_progress").length,
    completed: employees.filter(e => e.onboarding_status === "completed").length,
  };

  const employeeColumns = [
    {
      key: "employee",
      header: "Employee",
      render: (emp: typeof employees[0]) => (
        <AvatarCell
          name={`${emp.first_name} ${emp.last_name}`}
          subtitle={emp.designation || emp.department}
          avatarUrl={emp.avatar_url}
        />
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (emp: typeof employees[0]) => {
        const progress = getEmployeeProgress(emp.id);
        return (
          <div className="flex items-center gap-2 min-w-[120px]">
            <Progress value={progress} className="h-2 flex-1" />
            <span className="text-sm text-muted-foreground">{progress}%</span>
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (emp: typeof employees[0]) => (
        <StatusBadge
          status={emp.onboarding_status?.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase()) || "Pending"}
          variant={emp.onboarding_status === "completed" ? "success" : emp.onboarding_status === "in_progress" ? "info" : "warning"}
        />
      ),
    },
    {
      key: "hire_date",
      header: "Hire Date",
      render: (emp: typeof employees[0]) => emp.hire_date ? new Date(emp.hire_date).toLocaleDateString() : "-",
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
            <UserPlus className="h-8 w-8 text-primary" />
            Onboarding Management
          </h1>
          <p className="text-muted-foreground">Manage onboarding tasks and track new employee progress</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CleanStatCard label="New Employees" value={stats.total} icon={<UserPlus className="h-5 w-5" />} />
        <CleanStatCard label="Pending" value={stats.pending} color="warning" icon={<Clock className="h-5 w-5" />} />
        <CleanStatCard label="In Progress" value={stats.inProgress} color="info" icon={<AlertTriangle className="h-5 w-5" />} />
        <CleanStatCard label="Completed" value={stats.completed} color="success" icon={<CheckCircle className="h-5 w-5" />} />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="employees">New Employees</TabsTrigger>
          <TabsTrigger value="tasks">Onboarding Tasks</TabsTrigger>
        </TabsList>

        <TabsContent value="employees" className="mt-4">
          <CleanTable
            data={newEmployees}
            columns={employeeColumns}
            searchable
            searchKey="first_name"
            searchPlaceholder="Search employees..."
            emptyMessage="No employees in onboarding"
          />
        </TabsContent>

        <TabsContent value="tasks" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Onboarding Tasks</CardTitle>
              <Button onClick={() => { setSelectedTask(null); setTaskForm({ title: "", description: "", department: "", is_required: true, order_index: tasks.length }); setIsTaskOpen(true); }}>
                <Plus className="h-4 w-4 mr-2" />
                Add Task
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {tasks.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No onboarding tasks defined yet</p>
                ) : (
                  tasks.map((task, index) => (
                    <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-muted-foreground w-6">{index + 1}</span>
                        <div>
                          <p className="font-medium">{task.title}</p>
                          {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {task.is_required && <Badge variant="secondary">Required</Badge>}
                        {task.department && <Badge variant="outline">{task.department}</Badge>}
                        <TooltipProvider>
                          <Tooltip><TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => openEditTask(task)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                          </TooltipTrigger><TooltipContent>Edit</TooltipContent></Tooltip>
                          <Tooltip><TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTaskId(task.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                          </TooltipTrigger><TooltipContent>Delete</TooltipContent></Tooltip>
                        </TooltipProvider>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Task Dialog */}
      <Dialog open={isTaskOpen} onOpenChange={setIsTaskOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedTask ? "Edit Task" : "Add Onboarding Task"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Task Title</Label>
              <Input
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                placeholder="e.g., Complete I-9 form"
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                placeholder="Optional description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Department (Optional)</Label>
                <Select value={taskForm.department || "all"} onValueChange={(v) => setTaskForm({ ...taskForm, department: v === "all" ? "" : v as Database["public"]["Enums"]["department_type"] })}>
                  <SelectTrigger>
                    <SelectValue placeholder="All departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Departments</SelectItem>
                    <SelectItem value="ops">Operations</SelectItem>
                    <SelectItem value="hr">Human Resources</SelectItem>
                    <SelectItem value="accounts">Accounts</SelectItem>
                    <SelectItem value="finance">Finance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Order</Label>
                <Input
                  type="number"
                  value={taskForm.order_index}
                  onChange={(e) => setTaskForm({ ...taskForm, order_index: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_required"
                checked={taskForm.is_required}
                onChange={(e) => setTaskForm({ ...taskForm, is_required: e.target.checked })}
                className="rounded border-border"
              />
              <Label htmlFor="is_required">Required task</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTaskOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveTask} disabled={!taskForm.title || createTask.isPending || updateTask.isPending}>
              {selectedTask ? "Save Changes" : "Add Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Task Confirmation */}
      <AlertDialog open={!!deleteTaskId} onOpenChange={() => setDeleteTaskId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to delete this onboarding task? This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTask} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
