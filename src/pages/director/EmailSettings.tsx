import { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Mail,
  Send,
  Route,
  ArrowRight,
  CircleAlert,
  Info,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

// Mock data
const distributionLists = [
  {
    id: "1",
    department: "ops",
    name: "Ops Team Updates",
    emails: ["ops-lead@company.com", "ops-team@company.com", "manager@company.com"],
  },
  {
    id: "2",
    department: "hr",
    name: "HR Announcements",
    emails: ["hr-director@company.com", "hr-team@company.com"],
  },
  {
    id: "3",
    department: "accounts",
    name: "Accounts Notifications",
    emails: ["accounts-head@company.com", "accounts@company.com"],
  },
  {
    id: "4",
    department: "finance",
    name: "Finance Reports",
    emails: ["cfo@company.com", "finance-team@company.com", "audit@company.com"],
  },
];

const departments = [
  { value: "ops", label: "Ops Department" },
  { value: "hr", label: "HR Department" },
  { value: "accounts", label: "Accounts Department" },
  { value: "finance", label: "Finance Department" },
];

const routingMatrix = [
  {
    emailType: "check_in",
    sentFrom: "Employee Attendance",
    triggerFile: "src/hooks/useAttendance.ts",
    receivedBy: "Same employee",
    landingPanel: "Informational email only",
    route: "—",
  },
  {
    emailType: "check_out",
    sentFrom: "Employee Attendance",
    triggerFile: "src/hooks/useAttendance.ts",
    receivedBy: "Same employee",
    landingPanel: "Informational email only",
    route: "—",
  },
  {
    emailType: "report_submitted",
    sentFrom: "Employee Submit Report / Daily Reports",
    triggerFile: "src/hooks/useDailyReports.ts",
    receivedBy: "Employee + manager + project stakeholders",
    landingPanel: "Informational email only",
    route: "—",
  },
  {
    emailType: "leave_request",
    sentFrom: "Employee Requests",
    triggerFile: "send-notification",
    receivedBy: "Reporting manager",
    landingPanel: "Director Team Requests",
    route: "/director/team-requests",
  },
  {
    emailType: "wfh_request",
    sentFrom: "Employee Requests",
    triggerFile: "send-notification",
    receivedBy: "Reporting manager",
    landingPanel: "Director Team Requests",
    route: "/director/team-requests",
  },
  {
    emailType: "half_day_request",
    sentFrom: "Employee Requests",
    triggerFile: "send-notification",
    receivedBy: "Reporting manager",
    landingPanel: "Director Team Requests",
    route: "/director/team-requests",
  },
  {
    emailType: "resource_shift_request",
    sentFrom: "Manager Requests",
    triggerFile: "src/hooks/useResourceShiftRequests.ts",
    receivedBy: "Ops department leaders",
    landingPanel: "Ops Resource Shift Requests",
    route: "/director/ops/resource-shift-requests",
  },
  {
    emailType: "project_creation_request",
    sentFrom: "Manager Requests",
    triggerFile: "src/hooks/useProjectCreationRequests.ts",
    receivedBy: "Ops department leaders",
    landingPanel: "Ops Project Requests",
    route: "/director/ops/project-requests",
  },
  {
    emailType: "credential_request",
    sentFrom: "Leader Team Dashboard",
    triggerFile: "src/hooks/useCredentialRequests.ts",
    receivedBy: "Ops department leaders",
    landingPanel: "Ops Credential Request",
    route: "/director/ops/credential-request",
  },
  {
    emailType: "ticket_resolved",
    sentFrom: "Ops Helpdesk management",
    triggerFile: "src/hooks/useHelpdesk.ts",
    receivedBy: "Original ticket submitter",
    landingPanel: "Employee Helpdesk",
    route: "/employee/helpdesk",
  },
  {
    emailType: "employee_credentials",
    sentFrom: "HR Employment Status / HR Manage Employees",
    triggerFile:
      "src/pages/director/departments/hr/EmploymentStatus.tsx + src/pages/director/departments/hr/ManageEmployees.tsx",
    receivedBy: "Employee whose account was created/reset",
    landingPanel: "Login / app entry",
    route: "/login",
  },
  {
    emailType: "promotion",
    sentFrom: "HR employee edit flow",
    triggerFile: "src/components/hr/HREmployeeEditModal.tsx",
    receivedBy: "Employee + manager",
    landingPanel: "Informational email only",
    route: "—",
  },
  {
    emailType: "probation_completion",
    sentFrom: "HR employee edit flow",
    triggerFile: "src/components/hr/HREmployeeEditModal.tsx",
    receivedBy: "Employee + manager",
    landingPanel: "Informational email only",
    route: "—",
  },
  {
    emailType: "termination",
    sentFrom: "HR Employment Status",
    triggerFile: "src/pages/director/departments/hr/EmploymentStatus.tsx",
    receivedBy: "Employee + manager",
    landingPanel: "Informational email only",
    route: "—",
  },
  {
    emailType: "internship_completion",
    sentFrom: "HR Employment Status",
    triggerFile: "src/pages/director/departments/hr/EmploymentStatus.tsx",
    receivedBy: "Employee + manager",
    landingPanel: "Informational email only",
    route: "—",
  },
] as const;

const missingHandlers = [
  "promotion",
  "termination",
  "probation_completion",
  "internship_completion",
  "monthly_leave_quota",
  "feedback_rollout",
];

const catalogOnlyFlows = [
  "announcement",
  "birthday",
  "work_anniversary",
  "offboarding_started",
  "request_approved",
  "request_rejected",
  "ticket_created",
  "allocate_project_request",
  "deallocate_project_request",
  "shift_project_to_me_request",
  "profile_change_request",
  "time_change_request",
];

export default function DirectorEmailSettings() {
  const { toast } = useToast();
  const [selectedDepartment, setSelectedDepartment] = useState("ops");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [activeView, setActiveView] = useState("distribution-lists");

  const actionableFlows = useMemo(
    () => routingMatrix.filter((flow) => flow.route !== "—").length,
    []
  );

  const currentLists = distributionLists.filter(
    (list) => list.department === selectedDepartment
  );

  const handleAddEmail = (_listId: string) => {
    if (!newEmail || !newEmail.includes("@")) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Email Added",
      description: `${newEmail} has been added to the distribution list`,
    });
    setNewEmail("");
  };

  const handleRemoveEmail = (_listId: string, email: string) => {
    toast({
      title: "Email Removed",
      description: `${email} has been removed from the distribution list`,
    });
  };

  const handleCreateList = () => {
    if (!newListName) {
      toast({
        title: "Validation Error",
        description: "Please enter a list name",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "List Created",
      description: `${newListName} has been created successfully`,
    });
    setNewListName("");
    setIsAddDialogOpen(false);
  };

  const handleTestEmail = (_listId: string) => {
    toast({
      title: "Test Email Sent",
      description: "A test email has been sent to all recipients",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Email Settings</h1>
        <p className="text-muted-foreground">
          Configure distribution lists and review the current sender-to-receiver email routing.
        </p>
      </div>

      <Tabs value={activeView} onValueChange={setActiveView} className="space-y-6">
        <TabsList>
          <TabsTrigger value="distribution-lists">Distribution Lists</TabsTrigger>
          <TabsTrigger value="routing-matrix">Routing Matrix</TabsTrigger>
        </TabsList>

        <TabsContent value="distribution-lists" className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <Tabs
              value={selectedDepartment}
              onValueChange={setSelectedDepartment}
              className="w-full"
            >
              <div className="mb-6 flex items-center justify-between">
                <TabsList>
                  {departments.map((dept) => (
                    <TabsTrigger key={dept.value} value={dept.value}>
                      {dept.label}
                    </TabsTrigger>
                  ))}
                </TabsList>

                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="mr-2 h-4 w-4" />
                      New Distribution List
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Distribution List</DialogTitle>
                      <DialogDescription>
                        Create a new email distribution list for the selected department.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="department">Department</Label>
                        <Select value={selectedDepartment} disabled>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {departments.map((dept) => (
                              <SelectItem key={dept.value} value={dept.value}>
                                {dept.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="listName">List Name</Label>
                        <Input
                          id="listName"
                          placeholder="e.g., Team Updates"
                          value={newListName}
                          onChange={(e) => setNewListName(e.target.value)}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleCreateList}>Create List</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              {departments.map((dept) => (
                <TabsContent key={dept.value} value={dept.value} className="space-y-4">
                  {distributionLists
                    .filter((list) => list.department === dept.value)
                    .map((list) => (
                      <Card key={list.id}>
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Mail className="h-5 w-5 text-primary" />
                              <CardTitle className="text-lg">{list.name}</CardTitle>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleTestEmail(list.id)}
                            >
                              <Send className="mr-2 h-4 w-4" />
                              Send Test
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="flex flex-wrap gap-2">
                            {list.emails.map((email) => (
                              <Badge
                                key={email}
                                variant="secondary"
                                className="flex items-center gap-1 pr-1"
                              >
                                {email}
                                <button
                                  onClick={() => handleRemoveEmail(list.id, email)}
                                  className="ml-1 rounded-full p-0.5 hover:bg-destructive/20"
                                >
                                  <Trash2 className="h-3 w-3 text-destructive" />
                                </button>
                              </Badge>
                            ))}
                          </div>

                          <div className="flex gap-2">
                            <Input
                              placeholder="Add email address..."
                              type="email"
                              value={newEmail}
                              onChange={(e) => setNewEmail(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  handleAddEmail(list.id);
                                }
                              }}
                            />
                            <Button onClick={() => handleAddEmail(list.id)}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                  {currentLists.length === 0 && (
                    <Card>
                      <CardContent className="py-12 text-center">
                        <Mail className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                        <p className="text-muted-foreground">
                          No distribution lists for this department.
                        </p>
                        <Button
                          variant="link"
                          onClick={() => setIsAddDialogOpen(true)}
                        >
                          Create your first list
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </TabsContent>

        <TabsContent value="routing-matrix" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{routingMatrix.length}</p>
                    <p className="text-sm text-muted-foreground">Mapped email flows</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-accent p-2 text-accent-foreground">
                    <Route className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{actionableFlows}</p>
                    <p className="text-sm text-muted-foreground">Flows with destination panels</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-destructive/10 p-2 text-destructive">
                    <CircleAlert className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{missingHandlers.length}</p>
                    <p className="text-sm text-muted-foreground">Missing edge-function handlers</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Route className="h-5 w-5 text-primary" />
                Sender panel to receiver panel matrix
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {routingMatrix.map((flow) => (
                <div
                  key={`${flow.emailType}-${flow.route}`}
                  className="rounded-xl border border-border bg-card p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <Badge>{flow.emailType}</Badge>
                    <Badge variant="secondary">{flow.receivedBy}</Badge>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-[1.2fr_auto_1.2fr] lg:items-center">
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        Sent from panel
                      </p>
                      <p className="font-medium text-foreground">{flow.sentFrom}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{flow.triggerFile}</p>
                    </div>

                    <div className="flex items-center justify-center text-muted-foreground">
                      <ArrowRight className="h-5 w-5" />
                    </div>

                    <div className="rounded-lg bg-accent/40 p-3">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        Received in panel
                      </p>
                      <p className="font-medium text-foreground">{flow.landingPanel}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Route: {flow.route}</p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <CircleAlert className="h-5 w-5" />
                  Missing in send-notification
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {missingHandlers.map((item) => (
                  <Badge key={item} variant="destructive">
                    {item}
                  </Badge>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5 text-primary" />
                  Defined but not clearly wired from a panel
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {catalogOnlyFlows.map((item) => (
                  <Badge key={item} variant="secondary">
                    {item}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
