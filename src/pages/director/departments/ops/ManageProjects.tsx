import { useState } from "react";
import { FolderKanban, Plus, Pencil, Trash2, Users, Search, Code, X, Check, Clock, UserPlus, UserMinus, Loader2, Eye } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useProjects } from "@/hooks/useProjects";
import { useClients } from "@/hooks/useClients";
import { useEmployees } from "@/hooks/useEmployees";
import { useProjectAssignments } from "@/hooks/useProjectAssignments";
import { useProjectCreationRequests } from "@/hooks/useProjectCreationRequests";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useToast } from "@/hooks/use-toast";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProjectDetailModal } from "@/components/manager/ProjectDetailModal";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";

const statusColors: Record<string, string> = {
  planning: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  active: "bg-green-500/10 text-green-600 border-green-500/20",
  on_hold: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  completed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  cancelled: "bg-red-500/10 text-red-600 border-red-500/20",
};

export default function OpsManageProjects() {
  const { projects, stats, isLoading, createProject, updateProject, deleteProject } = useProjects();
  const { clients } = useClients();
  const { employees } = useEmployees();
  const { assignments, assignEmployee, updateAssignment, removeAssignment } = useProjectAssignments();
  const { requests, approveRequest, rejectRequest } = useProjectCreationRequests("pending");
  const { employee: currentEmployee } = useCurrentEmployee();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [isTechStackOpen, setIsTechStackOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [detailProject, setDetailProject] = useState<any>(null);
  const [deleteProjectId, setDeleteProjectId] = useState<string | null>(null);
  const [removeAssignmentId, setRemoveAssignmentId] = useState<string | null>(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectRequestId, setRejectRequestId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [newTech, setNewTech] = useState("");
  const [newTechCategory, setNewTechCategory] = useState("frontend");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    client_id: "",
    status: "planning" as const,
    start_date: "",
    end_date: "",
  });
  
  // Allocation state
  const [allocateProject, setAllocateProject] = useState<any>(null);
  const [allocateEmployee, setAllocateEmployee] = useState("");
  const [allocateHours, setAllocateHours] = useState("");
  const [allocateRole, setAllocateRole] = useState<"professional" | "project_manager" | "engagement_manager">("professional");
  const [allocateRoleText, setAllocateRoleText] = useState("");

  const filteredProjects = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description?.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async () => {
    try {
      await createProject.mutateAsync({
        name: formData.name,
        description: formData.description || null,
        client_id: formData.client_id || null,
        status: formData.status,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
      });
      toast({ title: "Project created successfully" });
      setIsCreateOpen(false);
      resetForm();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleUpdate = async () => {
    if (!selectedProject) return;
    try {
      await updateProject.mutateAsync({
        id: selectedProject.id,
        name: formData.name,
        description: formData.description || null,
        client_id: formData.client_id || null,
        status: formData.status,
        start_date: formData.start_date || null,
        end_date: formData.end_date || null,
      });
      toast({ title: "Project updated successfully" });
      setIsEditOpen(false);
      resetForm();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteProjectId) return;
    try {
      await deleteProject.mutateAsync(deleteProjectId);
      toast({ title: "Project deleted successfully" });
      setDeleteProjectId(null);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleAssignEmployee = async () => {
    if (!allocateProject || !allocateEmployee) return;
    try {
      await assignEmployee.mutateAsync({
        project_id: allocateProject.id,
        employee_id: allocateEmployee,
        role: allocateRole,
        committed_hours: parseFloat(allocateHours) || 0,
        role_description: allocateRoleText || undefined,
      } as any);
      toast({ title: "Employee assigned successfully" });
      setAllocateEmployee("");
      setAllocateHours("");
      setAllocateRoleText("");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleUpdateCommittedHours = async (assignmentId: string, hours: number) => {
    try {
      await updateAssignment.mutateAsync({
        id: assignmentId,
        committed_hours: hours,
      });
      toast({ title: "Hours updated" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleRemoveAssignment = async () => {
    if (!removeAssignmentId) return;
    try {
      await removeAssignment.mutateAsync(removeAssignmentId);
      toast({ title: "Team member removed" });
      setRemoveAssignmentId(null);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleApproveRequest = async (requestId: string) => {
    if (!currentEmployee?.id) return;
    try {
      await approveRequest.mutateAsync({ requestId, reviewerId: currentEmployee.id });
      toast({ title: "Project request approved and project created" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleRejectRequest = async () => {
    if (!rejectRequestId || !currentEmployee?.id) return;
    try {
      await rejectRequest.mutateAsync({ requestId: rejectRequestId, reviewerId: currentEmployee.id, reason: rejectReason || undefined });
      toast({ title: "Project request rejected" });
      setRejectDialogOpen(false);
      setRejectRequestId(null);
      setRejectReason("");
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      client_id: "",
      status: "planning",
      start_date: "",
      end_date: "",
    });
    setSelectedProject(null);
  };

  const openEdit = (project: any) => {
    setSelectedProject(project);
    setFormData({
      name: project.name,
      description: project.description || "",
      client_id: project.client_id || "",
      status: project.status,
      start_date: project.start_date || "",
      end_date: project.end_date || "",
    });
    setIsEditOpen(true);
  };

  const openAssign = (project: any) => {
    setSelectedProject(project);
    setIsAssignOpen(true);
  };

  const getProjectAssignments = (projectId: string) => {
    return assignments.filter(a => a.project_id === projectId);
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase();
  };

  const pendingRequestsCount = requests.length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Manage Projects</h1>
          <p className="text-muted-foreground">Create and manage projects, assign teams, handle requests</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="mr-2 h-4 w-4" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
              <DialogDescription>Add a new project to your organization</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
              <Label>Project Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter project name"
                />
              </div>
              <div className="grid gap-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Project description"
                />
              </div>
              <div className="grid gap-2">
                <Label>Client</Label>
                <Select value={formData.client_id || "none"} onValueChange={(v) => setFormData({ ...formData, client_id: v === "none" ? "" : v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Client</SelectItem>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name} {client.company && `(${client.company})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label>Status</Label>
                <Select value={formData.status} onValueChange={(v: any) => setFormData({ ...formData, status: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planning">Planning</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="on_hold">On Hold</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={!formData.name || createProject.isPending}>
                Create Project
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <CleanStatCard label="Total" value={stats.total} />
        <CleanStatCard label="Active" value={stats.active} color="success" />
        <CleanStatCard label="Planning" value={stats.planning} color="warning" />
        <CleanStatCard label="On Hold" value={stats.onHold} color="destructive" />
        <CleanStatCard label="Completed" value={stats.completed} color="info" />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="projects" className="space-y-4">
        <TabsList>
          <TabsTrigger value="projects" className="gap-2">
            <FolderKanban className="h-4 w-4" />
            Projects
          </TabsTrigger>
          <TabsTrigger value="allocate" className="gap-2">
            <Users className="h-4 w-4" />
            Allocate/Deallocate
          </TabsTrigger>
          <TabsTrigger value="requests" className="gap-2 relative">
            <Clock className="h-4 w-4" />
            Requests
            {pendingRequestsCount > 0 && (
              <Badge variant="destructive" className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-xs">
                {pendingRequestsCount}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Projects Tab */}
        <TabsContent value="projects" className="space-y-4">
          {/* Search */}
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Projects List */}
          <div className="grid gap-4">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32" />
              ))
            ) : filteredProjects.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <FolderKanban className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">No projects found</p>
                </CardContent>
              </Card>
            ) : (
              filteredProjects.map((project) => {
                const projectAssignments = getProjectAssignments(project.id);
                const totalCommitted = projectAssignments.reduce((sum, a) => sum + (a.committed_hours || 0), 0);
                const totalCurrent = projectAssignments.reduce((sum, a) => sum + (a.current_hours || 0), 0);

                return (
                  <Card key={project.id} className="border-border/70">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <CardTitle className="text-base leading-tight">{project.name}</CardTitle>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            {project.clients && <span>{project.clients.name}</span>}
                            {project.start_date && <span>• {format(new Date(project.start_date), "MMM d, yyyy")}</span>}
                            {project.end_date && <span>→ {format(new Date(project.end_date), "MMM d, yyyy")}</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={statusColors[project.status]}>
                            {project.status.replace("_", " ").toUpperCase()}
                          </Badge>
                        <TooltipProvider>
                          <Tooltip><TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={() => setDetailProject(project)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          </TooltipTrigger><TooltipContent>View Details</TooltipContent></Tooltip>
                          <Tooltip><TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={() => openAssign(project)}>
                            <Users className="h-4 w-4" />
                          </Button>
                          </TooltipTrigger><TooltipContent>Manage Team</TooltipContent></Tooltip>
                          <Tooltip><TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={() => openEdit(project)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          </TooltipTrigger><TooltipContent>Edit</TooltipContent></Tooltip>
                          <Tooltip><TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={() => setDeleteProjectId(project.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                          </TooltipTrigger><TooltipContent>Delete</TooltipContent></Tooltip>
                        </TooltipProvider>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="grid gap-2 text-sm text-muted-foreground md:grid-cols-4">
                        <span>Resources: <strong className="text-foreground">{projectAssignments.length}</strong></span>
                        <span>Committed: <strong className="text-foreground">{totalCommitted}h</strong></span>
                        <span>Current: <strong className="text-foreground">{totalCurrent}h</strong></span>
                        <Button variant="link" className="h-auto justify-start px-0 text-sm" onClick={() => setDetailProject(project)}>
                          Read description
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </TabsContent>

        {/* Allocate/Deallocate Tab */}
        <TabsContent value="allocate" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Team Allocation</CardTitle>
              <CardDescription>Add or remove team members from projects and manage their committed hours</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Select value={allocateProject?.id || ""} onValueChange={(v) => setAllocateProject(projects.find(p => p.id === v))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Select value={allocateEmployee} onValueChange={setAllocateEmployee}>
                      <SelectTrigger className="pl-9">
                        <SelectValue placeholder="Search Employee..." />
                      </SelectTrigger>
                      <SelectContent className="max-h-[300px]">
                        {employees
                          .filter(e => e.status === "active")
                          .sort((a, b) => `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`))
                          .map((e) => (
                            <SelectItem key={e.id} value={e.id}>
                              {e.first_name} {e.last_name} - {e.designation || e.department}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Select value={allocateRole} onValueChange={(v: any) => setAllocateRole(v)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="project_manager">Project Manager</SelectItem>
                      <SelectItem value="engagement_manager">Engagement Manager</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    placeholder="Role Description (e.g. Backend Developer)"
                    value={allocateRoleText}
                    onChange={(e) => setAllocateRoleText(e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Committed Hours"
                    value={allocateHours}
                    onChange={(e) => setAllocateHours(e.target.value)}
                  />
                  <Button onClick={handleAssignEmployee} disabled={!allocateProject || !allocateEmployee}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add to Project
                  </Button>
                </div>

                {allocateProject && (
                  <div className="mt-6">
                    <h4 className="font-medium mb-4">Team for: {allocateProject.name}</h4>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Committed Hours</TableHead>
                          <TableHead>Current Hours</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {getProjectAssignments(allocateProject.id).map((assignment) => (
                          <TableRow key={assignment.id}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                  <AvatarFallback className="text-xs">
                                    {getInitials(assignment.employee?.first_name, assignment.employee?.last_name)}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="font-medium">{assignment.employee?.first_name} {assignment.employee?.last_name}</p>
                                  <p className="text-xs text-muted-foreground">{assignment.employee?.email}</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {assignment.role?.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                className="w-20"
                                defaultValue={assignment.committed_hours || 0}
                                onBlur={(e) => {
                                  const val = parseFloat(e.target.value);
                                  if (val !== (assignment.committed_hours || 0)) {
                                    handleUpdateCommittedHours(assignment.id, val);
                                  }
                                }}
                              />
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {assignment.current_hours || 0}h
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setRemoveAssignmentId(assignment.id)}
                              >
                                <UserMinus className="h-4 w-4 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                        {getProjectAssignments(allocateProject.id).length === 0 && (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                              No team members assigned
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Requests Tab */}
        <TabsContent value="requests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Project Creation Requests</CardTitle>
              <CardDescription>Review and approve project requests from managers</CardDescription>
            </CardHeader>
            <CardContent>
              {requests.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No pending project requests</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map((request) => (
                    <Card key={request.id} className="border-dashed">
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <h4 className="font-semibold">{request.project_name}</h4>
                              <Badge variant="outline">Pending</Badge>
                            </div>
                            {request.project_description && (
                              <p className="text-sm text-muted-foreground">{request.project_description}</p>
                            )}
                            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                              <span>
                                Requested by: <strong>{request.requester?.first_name} {request.requester?.last_name}</strong>
                              </span>
                              {request.client && (
                                <span>Client: <strong>{request.client.name}</strong></span>
                              )}
                              {request.start_date && (
                                <span>Start: {format(new Date(request.start_date), "MMM d, yyyy")}</span>
                              )}
                              {request.end_date && (
                                <span>End: {format(new Date(request.end_date), "MMM d, yyyy")}</span>
                              )}
                              <span>Submitted: {format(new Date(request.created_at), "MMM d, yyyy")}</span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => { setRejectRequestId(request.id); setRejectDialogOpen(true); }}
                              disabled={rejectRequest.isPending || approveRequest.isPending}
                            >
                              {rejectRequest.isPending ? (
                                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                              ) : (
                                <X className="h-4 w-4 mr-1" />
                              )}
                              Decline
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleApproveRequest(request.id)}
                              disabled={approveRequest.isPending || rejectRequest.isPending}
                            >
                              {approveRequest.isPending ? (
                                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4 mr-1" />
                              )}
                              Approve
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>Update project details</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Project Name</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label>Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label>Client</Label>
              <Select value={formData.client_id || "none"} onValueChange={(v) => setFormData({ ...formData, client_id: v === "none" ? "" : v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Client</SelectItem>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Status</Label>
              <Select value={formData.status} onValueChange={(v: any) => setFormData({ ...formData, status: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planning">Planning</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={updateProject.isPending}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Project Confirmation */}
      <AlertDialog open={!!deleteProjectId} onOpenChange={() => setDeleteProjectId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to delete this project? This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove Assignment Confirmation */}
      <AlertDialog open={!!removeAssignmentId} onOpenChange={() => setRemoveAssignmentId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Team Member</AlertDialogTitle>
            <AlertDialogDescription>Are you sure you want to remove this team member from the project?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveAssignment} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject Request Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Project Request</DialogTitle>
            <DialogDescription>Provide a reason for rejecting this request (optional).</DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Rejection reason..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleRejectRequest} disabled={rejectRequest.isPending}>
              {rejectRequest.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : null}
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ProjectDetailModal
        project={detailProject}
        open={!!detailProject}
        onOpenChange={(open) => !open && setDetailProject(null)}
      />
    </div>
  );
}
