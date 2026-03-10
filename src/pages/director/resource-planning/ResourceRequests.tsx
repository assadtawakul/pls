import { useState } from "react";
import {
  Users,
  Plus,
  Search,
  Calendar,
  Building2,
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useResourceRequests } from "@/hooks/useResourceRequests";
import { useClients } from "@/hooks/useClients";
import { useProjects } from "@/hooks/useProjects";
import { useEmployees } from "@/hooks/useEmployees";
import { format } from "date-fns";
import ResourceRequestWizard from "@/components/resource-planning/ResourceRequestWizard";
import SuggestResourceModal from "@/components/resource-planning/SuggestResourceModal";

const statusConfig: Record<string, { label: string; icon: typeof Clock; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Pending", icon: Clock, variant: "secondary" },
  assigned: { label: "Assigned", icon: CheckCircle2, variant: "default" },
  cancelled: { label: "Cancelled", icon: AlertCircle, variant: "destructive" },
};

const priorityConfig: Record<string, { label: string; className: string }> = {
  high: { label: "High", className: "bg-destructive/10 text-destructive border-destructive/20" },
  medium: { label: "Medium", className: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  low: { label: "Low", className: "bg-muted text-muted-foreground border-border" },
};

export default function ResourceRequests() {
  const [search, setSearch] = useState("");
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  
  const { requests, isLoading } = useResourceRequests();
  const { clients } = useClients();
  const { projects } = useProjects();
  const { employees } = useEmployees();

  const getClientName = (clientId: string | null, manual: string | null) => {
    if (manual) return manual;
    return clients.find(c => c.id === clientId)?.name || "Unknown Client";
  };

  const getProjectName = (projectId: string | null, manual: string | null) => {
    if (manual) return manual;
    return projects.find(p => p.id === projectId)?.name || "Unknown Project";
  };

  const getEmployeeName = (employeeId: string | null) => {
    if (!employeeId) return null;
    const emp = employees.find(e => e.id === employeeId);
    return emp ? `${emp.first_name} ${emp.last_name}` : null;
  };

  const filteredRequests = requests.filter(req => {
    const searchLower = search.toLowerCase();
    const clientName = getClientName(req.client_id, req.client_name_manual).toLowerCase();
    const projectName = getProjectName(req.project_id, req.project_name_manual).toLowerCase();
    const techs = req.technologies.join(" ").toLowerCase();
    return clientName.includes(searchLower) || projectName.includes(searchLower) || techs.includes(searchLower);
  });

  const selectedRequest = requests.find(r => r.id === selectedRequestId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Resource Requests</h1>
          <p className="text-muted-foreground mt-1">
            Request and manage resource allocations for projects
          </p>
        </div>
        <Button onClick={() => setIsWizardOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Request
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{requests.filter(r => r.status === "pending").length}</p>
              <p className="text-sm text-muted-foreground">Pending Requests</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <CheckCircle2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{requests.filter(r => r.status === "assigned").length}</p>
              <p className="text-sm text-muted-foreground">Assigned</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
              <Users className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{requests.length}</p>
              <p className="text-sm text-muted-foreground">Total Requests</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by client, project, or technology..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead>Client / Project</TableHead>
              <TableHead>Technologies</TableHead>
              <TableHead>Date Required</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Assigned To</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRequests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No resource requests found
                </TableCell>
              </TableRow>
            ) : (
              filteredRequests.map((request) => {
                const status = statusConfig[request.status] || statusConfig.pending;
                const priority = priorityConfig[request.priority] || priorityConfig.medium;
                const StatusIcon = status.icon;

                return (
                  <TableRow key={request.id} className="hover:bg-muted/20">
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-medium text-sm">
                            {getClientName(request.client_id, request.client_name_manual)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <FolderKanban className="h-3.5 w-3.5" />
                          <span className="text-xs">
                            {getProjectName(request.project_id, request.project_name_manual)}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="outline" className="text-xs">
                          {request.technology_category}
                        </Badge>
                        {request.technologies.slice(0, 2).map((tech) => (
                          <Badge key={tech} variant="secondary" className="text-xs">
                            {tech}
                          </Badge>
                        ))}
                        {request.technologies.length > 2 && (
                          <Badge variant="secondary" className="text-xs">
                            +{request.technologies.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                        {format(new Date(request.date_required), "MMM d, yyyy")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={priority.className}>
                        {priority.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={status.variant} className="gap-1">
                        <StatusIcon className="h-3 w-3" />
                        {status.label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {request.assigned_employee_id ? (
                        <span className="text-sm">
                          {getEmployeeName(request.assigned_employee_id)}
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {request.status === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedRequestId(request.id);
                            setIsSuggestOpen(true);
                          }}
                        >
                          <Sparkles className="h-3.5 w-3.5 mr-1" />
                          Suggest
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Request Wizard Dialog */}
      <Dialog open={isWizardOpen} onOpenChange={setIsWizardOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Request Resource</DialogTitle>
          </DialogHeader>
          <ResourceRequestWizard onClose={() => setIsWizardOpen(false)} />
        </DialogContent>
      </Dialog>

      {/* Suggest Modal */}
      {selectedRequest && (
        <SuggestResourceModal
          open={isSuggestOpen}
          onOpenChange={setIsSuggestOpen}
          request={selectedRequest}
        />
      )}
    </div>
  );
}
