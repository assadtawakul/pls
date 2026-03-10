import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useRequests } from "@/hooks/useRequests";
import { useProjectCreationRequests } from "@/hooks/useProjectCreationRequests";
import { useResourceShiftRequests } from "@/hooks/useResourceShiftRequests";
import { useClients } from "@/hooks/useClients";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useManagerTeam } from "@/hooks/useManagerTeam";
import { useProjects } from "@/hooks/useProjects";
import { toast } from "sonner";
import { 
  ClipboardList, 
  Send, 
  Users, 
  FolderKanban, 
  GitBranch,
  Key,
  Clock,
} from "lucide-react";

const resourceProjectRequests = [
  { value: "resource_shifting", label: "Resource Shifting Request", icon: Users },
  { value: "create_project", label: "Create Project Request", icon: FolderKanban },
  { value: "allocate_project", label: "Allocate Project Request", icon: FolderKanban },
  { value: "deallocate_project", label: "De-allocate Project Request", icon: FolderKanban },
  { value: "shift_project_to_me", label: "Shift Project to Me Request", icon: FolderKanban },
];

const accessToolRequests = [
  { value: "grant_repo_access", label: "Grant Access to Repository Request", icon: GitBranch },
  { value: "create_repository", label: "Create Repository Request", icon: GitBranch },
  { value: "grant_jira_access", label: "Grant Access to JIRA Request", icon: Key },
];

export default function ManagerRequests() {
  const { createRequest } = useRequests();
  const { createRequest: createProjectRequest } = useProjectCreationRequests();
  const { createRequest: createResourceShiftRequest } = useResourceShiftRequests();
  const { clients } = useClients();
  const { employee } = useCurrentEmployee();
  const { teamMembers } = useManagerTeam();
  const { projects } = useProjects();
  const [requestType, setRequestType] = useState<string>("");
  const [requestTitle, setRequestTitle] = useState("");
  const [requestDescription, setRequestDescription] = useState("");
  
  // Project creation form state
  const [projectForm, setProjectForm] = useState({
    project_name: "",
    project_description: "",
    client_id: "",
    start_date: "",
    end_date: "",
  });

  // Resource shift form state
  const [resourceShiftForm, setResourceShiftForm] = useState({
    employee_id: "",
    from_project_id: "",
    to_project_id: "",
    committed_hours: 0,
    reason: "",
  });

  const allRequestTypes = [...resourceProjectRequests, ...accessToolRequests];

  const handleSubmit = async () => {
    if (!employee) {
      toast.error("Employee not found");
      return;
    }

    // Handle resource shifting request
    if (requestType === "resource_shifting") {
      if (!resourceShiftForm.employee_id || !resourceShiftForm.to_project_id) {
        toast.error("Please select a resource and target project");
        return;
      }

      try {
        await createResourceShiftRequest.mutateAsync({
          employee_id: resourceShiftForm.employee_id,
          from_project_id: resourceShiftForm.from_project_id || undefined,
          to_project_id: resourceShiftForm.to_project_id,
          reason: resourceShiftForm.reason || undefined,
          committed_hours: resourceShiftForm.committed_hours || undefined,
        });
        
        setRequestType("");
        setResourceShiftForm({
          employee_id: "",
          from_project_id: "",
          to_project_id: "",
          committed_hours: 0,
          reason: "",
        });
        toast.success("Resource shift request submitted to Operations");
      } catch (error) {
        toast.error("Failed to submit request");
      }
      return;
    }

    // Special handling for create_project requests
    if (requestType === "create_project") {
      if (!projectForm.project_name.trim()) {
        toast.error("Please enter a project name");
        return;
      }

      try {
        await createProjectRequest.mutateAsync({
          requested_by: employee.id,
          project_name: projectForm.project_name.trim(),
          project_description: projectForm.project_description.trim() || undefined,
          client_id: projectForm.client_id || undefined,
          start_date: projectForm.start_date || undefined,
          end_date: projectForm.end_date || undefined,
        });
        
        setRequestType("");
        setProjectForm({
          project_name: "",
          project_description: "",
          client_id: "",
          start_date: "",
          end_date: "",
        });
        toast.success("Project creation request submitted to Operations");
      } catch (error) {
        toast.error("Failed to submit request");
      }
      return;
    }

    // Standard request handling for other types
    if (!requestTitle.trim()) {
      toast.error("Please fill in the required fields");
      return;
    }

    try {
      await createRequest.mutateAsync({
        type: "other",
        title: `[${requestType}] ${requestTitle.trim()}`,
        description: requestDescription.trim() || null,
        requested_by: employee.id,
        start_date: null,
        end_date: null,
      });
      
      setRequestType("");
      setRequestTitle("");
      setRequestDescription("");
      toast.success("Request submitted to Operations");
    } catch (error) {
      toast.error("Failed to submit request");
    }
  };

  const resetForms = () => {
    setRequestType("");
    setRequestTitle("");
    setRequestDescription("");
    setProjectForm({
      project_name: "",
      project_description: "",
      client_id: "",
      start_date: "",
      end_date: "",
    });
    setResourceShiftForm({
      employee_id: "",
      from_project_id: "",
      to_project_id: "",
      committed_hours: 0,
      reason: "",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manager Requests</h1>
        <p className="text-muted-foreground">
          Submit requests to Operations department
        </p>
      </div>

      <Tabs defaultValue="resource" className="space-y-6">
        <TabsList>
          <TabsTrigger value="resource" className="gap-2">
            <Users className="h-4 w-4" />
            Resource & Project
          </TabsTrigger>
          <TabsTrigger value="access" className="gap-2">
            <Key className="h-4 w-4" />
            Access & Tools
          </TabsTrigger>
        </TabsList>

        <TabsContent value="resource">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Resource & Project Requests</CardTitle>
              </div>
              <CardDescription>
                Request resource shifts, project allocations, and more
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {resourceProjectRequests.map((request) => (
                  <Card
                    key={request.value}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      requestType === request.value ? "border-primary ring-1 ring-primary" : ""
                    }`}
                    onClick={() => setRequestType(request.value)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <request.icon className="h-5 w-5 text-primary" />
                        </div>
                        <span className="text-sm font-medium">{request.label}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="access">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Key className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">Access & Tool Requests</CardTitle>
              </div>
              <CardDescription>
                Request repository access, JIRA access, and more
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {accessToolRequests.map((request) => (
                  <Card
                    key={request.value}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      requestType === request.value ? "border-primary ring-1 ring-primary" : ""
                    }`}
                    onClick={() => setRequestType(request.value)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <request.icon className="h-5 w-5 text-primary" />
                        </div>
                        <span className="text-sm font-medium">{request.label}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {requestType && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Request Details</CardTitle>
            <CardDescription>
              {allRequestTypes.find(r => r.value === requestType)?.label}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Resource Shifting Form */}
            {requestType === "resource_shifting" && (
              <>
                <div className="space-y-2">
                  <Label>Select Resource *</Label>
                  <Select
                    value={resourceShiftForm.employee_id}
                    onValueChange={(v) => setResourceShiftForm({ ...resourceShiftForm, employee_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select employee to shift" />
                    </SelectTrigger>
                    <SelectContent>
                      {teamMembers.map((emp) => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.first_name} {emp.last_name}
                          {emp.designation && ` - ${emp.designation}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>From Project (Optional)</Label>
                  <Select
                    value={resourceShiftForm.from_project_id}
                    onValueChange={(v) => setResourceShiftForm({ ...resourceShiftForm, from_project_id: v === "none" ? "" : v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select current project" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Shift to Project *</Label>
                  <Select
                    value={resourceShiftForm.to_project_id}
                    onValueChange={(v) => setResourceShiftForm({ ...resourceShiftForm, to_project_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select target project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Committed Hours (Weekly) *
                  </Label>
                  <Input
                    type="number"
                    min="1"
                    max="200"
                    value={resourceShiftForm.committed_hours || ""}
                    onChange={(e) => setResourceShiftForm({ ...resourceShiftForm, committed_hours: Number(e.target.value) })}
                    placeholder="e.g., 40"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Reason</Label>
                  <Textarea
                    placeholder="Explain why this resource shift is needed..."
                    value={resourceShiftForm.reason}
                    onChange={(e) => setResourceShiftForm({ ...resourceShiftForm, reason: e.target.value })}
                    rows={3}
                  />
                </div>
              </>
            )}

            {/* Create Project Form */}
            {requestType === "create_project" && (
              <>
                <div className="space-y-2">
                  <Label>Project Name *</Label>
                  <Input
                    placeholder="Enter project name"
                    value={projectForm.project_name}
                    onChange={(e) => setProjectForm({ ...projectForm, project_name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Project description..."
                    value={projectForm.project_description}
                    onChange={(e) => setProjectForm({ ...projectForm, project_description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Client</Label>
                  <Select 
                    value={projectForm.client_id} 
                    onValueChange={(v) => setProjectForm({ ...projectForm, client_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select client (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name} {client.company && `(${client.company})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Date</Label>
                    <Input
                      type="date"
                      value={projectForm.start_date}
                      onChange={(e) => setProjectForm({ ...projectForm, start_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End Date</Label>
                    <Input
                      type="date"
                      value={projectForm.end_date}
                      onChange={(e) => setProjectForm({ ...projectForm, end_date: e.target.value })}
                    />
                  </div>
                </div>
              </>
            )}

            {/* Generic Request Form for other types */}
            {requestType !== "create_project" && requestType !== "resource_shifting" && (
              <>
                <div className="space-y-2">
                  <Label>Request Title *</Label>
                  <Input
                    placeholder="Brief title for this request"
                    value={requestTitle}
                    onChange={(e) => setRequestTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Provide additional details about this request..."
                    value={requestDescription}
                    onChange={(e) => setRequestDescription(e.target.value)}
                    rows={4}
                  />
                </div>
              </>
            )}

            <div className="flex gap-2">
              <Button 
                onClick={handleSubmit} 
                disabled={createRequest.isPending || createProjectRequest.isPending || createResourceShiftRequest.isPending}
                className="gap-2"
              >
                <Send className="h-4 w-4" />
                Submit Request
              </Button>
              <Button 
                variant="outline"
                onClick={resetForms}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
