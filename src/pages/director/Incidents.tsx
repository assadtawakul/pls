import { useState } from "react";
import { AlertTriangle, Clock, CheckCircle, Search, Plus, Loader2, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useIncidents } from "@/hooks/useIncidents";
import { CleanTable, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";

type IncidentSeverity = "low" | "medium" | "high" | "critical";
type IncidentStatus = "open" | "in_progress" | "resolved" | "closed";

function getSeverityVariant(severity: string): "success" | "warning" | "destructive" | "info" | "muted" {
  switch (severity) {
    case "critical":
    case "high":
      return "destructive";
    case "medium":
      return "warning";
    default:
      return "muted";
  }
}

function getStatusVariant(status: string): "success" | "warning" | "destructive" | "info" | "muted" {
  switch (status) {
    case "open":
      return "destructive";
    case "in_progress":
      return "warning";
    case "resolved":
      return "success";
    case "closed":
      return "muted";
    default:
      return "info";
  }
}

export default function DirectorIncidents() {
  const { toast } = useToast();
  const { user } = useAuth();
  const { incidents, isLoading, createIncident, updateIncident, deleteIncident } = useIncidents();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const [newIncident, setNewIncident] = useState({
    title: "",
    description: "",
    severity: "" as IncidentSeverity | "",
  });

  const filteredIncidents = incidents.filter((incident) => {
    const matchesSearch =
      incident.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (incident.description?.toLowerCase() || "").includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || incident.status === statusFilter;
    const matchesSeverity = severityFilter === "all" || incident.severity === severityFilter;
    return matchesSearch && matchesStatus && matchesSeverity;
  });

  const handleSubmitIncident = async () => {
    if (!newIncident.title || !newIncident.severity) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      await createIncident.mutateAsync({
        title: newIncident.title,
        description: newIncident.description || null,
        severity: newIncident.severity as IncidentSeverity,
        reported_by: user?.id,
      });

      toast({
        title: "Incident Logged",
        description: "Your incident has been successfully logged.",
      });

      setNewIncident({ title: "", description: "", severity: "" });
      setIsDialogOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create incident",
        variant: "destructive",
      });
    }
  };

  const handleStatusChange = async (id: string, status: IncidentStatus) => {
    try {
      await updateIncident.mutateAsync({
        id,
        status,
        resolved_at: status === "resolved" || status === "closed" ? new Date().toISOString() : null,
      });
      toast({ title: "Status Updated" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteIncident.mutateAsync(id);
      toast({ title: "Incident Deleted" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const columns = [
    {
      key: "title" as const,
      header: "Title",
      render: (incident: typeof incidents[0]) => (
        <div>
          <p className="font-medium">{incident.title}</p>
          {incident.description && (
            <p className="text-sm text-muted-foreground line-clamp-1">{incident.description}</p>
          )}
        </div>
      ),
    },
    {
      key: "severity" as const,
      header: "Severity",
      render: (incident: typeof incidents[0]) => (
        <StatusBadge status={incident.severity} variant={getSeverityVariant(incident.severity)} />
      ),
    },
    {
      key: "status" as const,
      header: "Status",
      render: (incident: typeof incidents[0]) => (
        <Select
          value={incident.status}
          onValueChange={(value) => handleStatusChange(incident.id, value as IncidentStatus)}
        >
          <SelectTrigger className="w-[130px] h-8">
            <StatusBadge status={incident.status.replace("_", " ")} variant={getStatusVariant(incident.status)} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
      ),
    },
    {
      key: "created_at" as const,
      header: "Date",
      render: (incident: typeof incidents[0]) => (
        <span className="text-muted-foreground">
          {new Date(incident.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "id" as const,
      header: "",
      render: (incident: typeof incidents[0]) => (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Incident</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this incident? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => handleDelete(incident.id)}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const openCount = incidents.filter((i) => i.status === "open").length;
  const inProgressCount = incidents.filter((i) => i.status === "in_progress").length;
  const resolvedCount = incidents.filter((i) => i.status === "resolved").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Incidents</h1>
          <p className="text-muted-foreground">Track and manage organizational incidents</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Log Incident
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Log New Incident</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title <span className="text-destructive">*</span></Label>
                <Input
                  id="title"
                  placeholder="Brief description of the incident"
                  value={newIncident.title}
                  onChange={(e) => setNewIncident({ ...newIncident, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Detailed description..."
                  rows={3}
                  value={newIncident.description}
                  onChange={(e) => setNewIncident({ ...newIncident, description: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="severity">Severity <span className="text-destructive">*</span></Label>
                <Select
                  value={newIncident.severity}
                  onValueChange={(value) => setNewIncident({ ...newIncident, severity: value as IncidentSeverity })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select severity" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleSubmitIncident}
                disabled={createIncident.isPending}
                className="w-full"
              >
                {createIncident.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Submit Incident
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <CleanStatCard label="Total" value={incidents.length} icon={<AlertTriangle className="h-5 w-5" />} />
        <CleanStatCard label="Open" value={openCount} color="destructive" icon={<AlertTriangle className="h-5 w-5" />} />
        <CleanStatCard label="In Progress" value={inProgressCount} color="warning" icon={<Clock className="h-5 w-5" />} />
        <CleanStatCard label="Resolved" value={resolvedCount} color="success" icon={<CheckCircle className="h-5 w-5" />} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search incidents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px] bg-background">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="investigating">Investigating</SelectItem>
            <SelectItem value="resolved">Resolved</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={severityFilter} onValueChange={setSeverityFilter}>
          <SelectTrigger className="w-[150px] bg-background">
            <SelectValue placeholder="Severity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Severity</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <CleanTable
        data={filteredIncidents}
        columns={columns}
        searchable={false}
      />
    </div>
  );
}
