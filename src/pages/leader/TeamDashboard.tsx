import { useState } from "react";
import { Users, TrendingUp, Clock, BarChart3, AlertTriangle, CheckCircle2, KeyRound, Plus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { useProjects } from "@/hooks/useProjects";
import { useEmployees } from "@/hooks/useEmployees";
import { useProjectAssignments } from "@/hooks/useProjectAssignments";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useCredentialRequests, CREDENTIAL_TYPES } from "@/hooks/useCredentialRequests";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))"];

export default function TeamDashboard() {
  const { employee, isLoading: employeeLoading } = useCurrentEmployee();
  const { projects, isLoading: projectsLoading } = useProjects();
  const { employees, isLoading: employeesLoading } = useEmployees();
  const { assignments } = useProjectAssignments();
  const { createRequest, requests } = useCredentialRequests();

  const [activeTab, setActiveTab] = useState("overview");
  const [isCredentialModalOpen, setIsCredentialModalOpen] = useState(false);
  const [credentialForm, setCredentialForm] = useState({
    employee_id: "",
    credential_type: "",
    reason: "",
  });

  const isLoading = employeeLoading || projectsLoading || employeesLoading;

  // Get projects where user is PM or EM
  const myProjects = projects.filter(p => {
    const projectAssignments = assignments.filter(a => a.project_id === p.id);
    return projectAssignments.some(
      a => a.employee_id === employee?.id && (a.role === "project_manager" || a.role === "engagement_manager")
    );
  });

  // Get team members from my projects
  const myTeamIds = new Set<string>();
  myProjects.forEach(p => {
    const projectAssignments = assignments.filter(a => a.project_id === p.id);
    projectAssignments.forEach(a => myTeamIds.add(a.employee_id));
  });
  const myTeam = employees.filter(e => myTeamIds.has(e.id));

  // My credential requests
  const myCredentialRequests = requests.filter(r => 
    myTeam.some(t => t.id === r.employee_id)
  );

  // Mock productivity data per team member
  const teamProductivity = myTeam.slice(0, 5).map(member => ({
    name: `${member.first_name} ${member.last_name.charAt(0)}.`,
    hours: Math.floor(Math.random() * 20) + 30,
    productivity: Math.floor(Math.random() * 30) + 70,
  }));

  // Mock weekly data
  const weeklyData = [
    { day: "Mon", hours: 38, target: 40 },
    { day: "Tue", hours: 42, target: 40 },
    { day: "Wed", hours: 35, target: 40 },
    { day: "Thu", hours: 41, target: 40 },
    { day: "Fri", hours: 39, target: 40 },
  ];

  const projectStatusData = [
    { name: "Active", value: myProjects.filter(p => p.status === "active").length },
    { name: "Planning", value: myProjects.filter(p => p.status === "planning").length },
    { name: "On Hold", value: myProjects.filter(p => p.status === "on_hold").length },
    { name: "Completed", value: myProjects.filter(p => p.status === "completed").length },
  ].filter(d => d.value > 0);

  const stats = {
    totalProjects: myProjects.length,
    activeProjects: myProjects.filter(p => p.status === "active").length,
    teamSize: myTeam.length,
    avgProgress: myProjects.length > 0 
      ? Math.round(myProjects.reduce((sum, p) => sum + (p.progress || 0), 0) / myProjects.length)
      : 0,
  };

  const projectColumns = [
    {
      key: "name",
      header: "Project",
      render: (row: typeof projects[0]) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-sm text-muted-foreground">{row.clients?.name || "No client"}</p>
        </div>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (row: typeof projects[0]) => (
        <div className="flex items-center gap-2 min-w-[100px]">
          <Progress value={row.progress || 0} className="h-2 flex-1" />
          <span className="text-sm">{row.progress || 0}%</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row: typeof projects[0]) => (
        <StatusBadge
          status={row.status.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase())}
          variant={row.status === "active" ? "success" : row.status === "on_hold" ? "warning" : "muted"}
        />
      ),
    },
    {
      key: "team",
      header: "Team Size",
      render: (row: typeof projects[0]) => {
        const teamCount = assignments.filter(a => a.project_id === row.id).length;
        return (
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span>{teamCount}</span>
          </div>
        );
      },
    },
  ];

  const teamColumns = [
    {
      key: "name",
      header: "Team Member",
      render: (row: typeof employees[0]) => (
        <AvatarCell
          name={`${row.first_name} ${row.last_name}`}
          subtitle={row.designation || row.department}
          avatarUrl={row.avatar_url}
        />
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (row: typeof employees[0]) => (
        <Badge variant="outline">
          {row.employee_role?.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase()) || "Professional"}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row: typeof employees[0]) => (
        <StatusBadge status={row.status} variant={row.status === "active" ? "success" : "muted"} />
      ),
    },
  ];

  const handleRequestCredential = async () => {
    if (!credentialForm.employee_id || !credentialForm.credential_type) {
      toast.error("Please select employee and credential type");
      return;
    }

    const selectedEmployee = myTeam.find(e => e.id === credentialForm.employee_id);
    if (!selectedEmployee) return;

    try {
      await createRequest.mutateAsync({
        employee_id: credentialForm.employee_id,
        credential_type: credentialForm.credential_type,
        reason: credentialForm.reason,
      });
      toast.success("Credential request submitted to Operations");
      setIsCredentialModalOpen(false);
      setCredentialForm({ employee_id: "", credential_type: "", reason: "" });
    } catch {
      toast.error("Failed to submit request");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24" />)}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <BarChart3 className="h-8 w-8 text-primary" />
            Team Dashboard
          </h1>
          <p className="text-muted-foreground">Overview of your projects and team performance</p>
        </div>
        <Button onClick={() => setIsCredentialModalOpen(true)}>
          <KeyRound className="h-4 w-4 mr-2" />
          Request Credentials
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CleanStatCard label="My Projects" value={stats.totalProjects} icon={<TrendingUp className="h-5 w-5" />} />
        <CleanStatCard label="Active Projects" value={stats.activeProjects} color="success" icon={<CheckCircle2 className="h-5 w-5" />} />
        <CleanStatCard label="Team Size" value={stats.teamSize} color="info" icon={<Users className="h-5 w-5" />} />
        <CleanStatCard label="Avg Progress" value={`${stats.avgProgress}%`} color="warning" icon={<Clock className="h-5 w-5" />} />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="team-hours">Team Hours</TabsTrigger>
          <TabsTrigger value="productivity">Productivity</TabsTrigger>
          <TabsTrigger value="credentials">Credential Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Weekly Hours Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Team Hours This Week</CardTitle>
                <CardDescription>Daily logged hours vs target</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="day" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--background))", 
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px"
                      }} 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="hours" 
                      stroke="hsl(var(--primary))" 
                      fill="hsl(var(--primary) / 0.2)" 
                      name="Hours"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="target" 
                      stroke="hsl(var(--muted-foreground))" 
                      fill="transparent" 
                      strokeDasharray="5 5"
                      name="Target"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Project Status Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Project Status</CardTitle>
                <CardDescription>Distribution of project statuses</CardDescription>
              </CardHeader>
              <CardContent>
                {projectStatusData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={projectStatusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {projectStatusData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[250px] text-muted-foreground">
                    No projects assigned
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* My Projects */}
          <Card>
            <CardHeader>
              <CardTitle>My Projects</CardTitle>
              <CardDescription>Projects where you are PM or EM</CardDescription>
            </CardHeader>
            <CardContent>
              {myProjects.length > 0 ? (
                <CleanTable
                  data={myProjects}
                  columns={projectColumns}
                  searchable={false}
                />
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>You are not assigned as PM or EM to any projects yet</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Team Members */}
          <Card>
            <CardHeader>
              <CardTitle>Team Members</CardTitle>
              <CardDescription>People working on your projects</CardDescription>
            </CardHeader>
            <CardContent>
              {myTeam.length > 0 ? (
                <CleanTable
                  data={myTeam}
                  columns={teamColumns}
                  searchable
                  searchKey="first_name"
                  searchPlaceholder="Search team members..."
                />
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No team members assigned to your projects</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="team-hours" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Team Hours Logged</CardTitle>
              <CardDescription>Hours logged by each team member this week</CardDescription>
            </CardHeader>
            <CardContent>
              {teamProductivity.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={teamProductivity} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={100} className="text-xs" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--background))", 
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px"
                      }} 
                    />
                    <Bar dataKey="hours" fill="hsl(var(--primary))" name="Hours" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No hours data available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="productivity" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Team Productivity</CardTitle>
              <CardDescription>Productivity percentage by team member</CardDescription>
            </CardHeader>
            <CardContent>
              {teamProductivity.length > 0 ? (
                <div className="space-y-4">
                  {teamProductivity.map((member, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <span className="w-32 text-sm font-medium truncate">{member.name}</span>
                      <Progress value={member.productivity} className="flex-1 h-3" />
                      <span className="w-12 text-sm text-right">{member.productivity}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No productivity data available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="credentials" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>My Credential Requests</CardTitle>
                  <CardDescription>Requests you've submitted for your team</CardDescription>
                </div>
                <Button size="sm" onClick={() => setIsCredentialModalOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" />
                  New Request
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {myCredentialRequests.length > 0 ? (
                <div className="space-y-3">
                  {myCredentialRequests.map((request) => {
                    const emp = employees.find(e => e.id === request.employee_id);
                    const employeeName = emp ? `${emp.first_name} ${emp.last_name}` : request.employee?.first_name 
                      ? `${request.employee.first_name} ${request.employee.last_name}` 
                      : "Unknown Employee";
                    return (
                      <div key={request.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <p className="font-medium">{employeeName}</p>
                          <p className="text-sm text-muted-foreground">
                            {CREDENTIAL_TYPES.find(t => t.value === request.credential_type)?.label || request.credential_type}
                          </p>
                        </div>
                        <Badge variant={
                          request.status === "approved" ? "default" :
                          request.status === "rejected" ? "destructive" : "secondary"
                        }>
                          {request.status}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <KeyRound className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No credential requests submitted yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Credential Request Modal */}
      <Dialog open={isCredentialModalOpen} onOpenChange={setIsCredentialModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Credentials</DialogTitle>
            <DialogDescription>Request access credentials for a team member. This will be sent to Operations for approval.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Team Member</Label>
              <Select
                value={credentialForm.employee_id}
                onValueChange={(v) => setCredentialForm({ ...credentialForm, employee_id: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select team member" />
                </SelectTrigger>
                <SelectContent>
                  {myTeam.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.first_name} {member.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Credential Type</Label>
              <Select
                value={credentialForm.credential_type}
                onValueChange={(v) => setCredentialForm({ ...credentialForm, credential_type: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select credential type" />
                </SelectTrigger>
                <SelectContent>
                  {CREDENTIAL_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Reason (optional)</Label>
              <Textarea
                value={credentialForm.reason}
                onChange={(e) => setCredentialForm({ ...credentialForm, reason: e.target.value })}
                placeholder="Why is this access needed?"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCredentialModalOpen(false)}>Cancel</Button>
            <Button onClick={handleRequestCredential} disabled={createRequest.isPending}>
              {createRequest.isPending ? "Submitting..." : "Submit Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
