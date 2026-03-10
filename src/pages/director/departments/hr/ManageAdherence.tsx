import { useState, useEffect } from "react";
import { Clock, Loader2, AlertTriangle, CheckCircle, User, Filter } from "lucide-react";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useEmployees } from "@/hooks/useEmployees";
import { useEmployeeTags, TAG_TYPES } from "@/hooks/useEmployeeTags";
import { useToast } from "@/hooks/use-toast";
import { useUserOrganization } from "@/hooks/useUserOrganization";

interface AdherenceRecord {
  id: string;
  employee_id: string;
  date: string;
  issue_type: string;
  description: string;
  status: "pending" | "resolved" | "escalated";
  resolved_at?: string;
}

export default function HRManageAdherence() {
  const { toast } = useToast();
  const { organization } = useUserOrganization();
  const { employees, isLoading: employeesLoading } = useEmployees();
  const { assignTag } = useEmployeeTags();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [adherenceRecords, setAdherenceRecords] = useState<AdherenceRecord[]>([]);
  const [formData, setFormData] = useState({
    issue_type: "",
    description: "",
  });

  const storageKey = `adherence_records_${organization?.id}`;

  useEffect(() => {
    if (organization?.id) {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        setAdherenceRecords(JSON.parse(stored));
      } else {
        // Sample data
        const sampleData: AdherenceRecord[] = [
          { id: "1", employee_id: employees[0]?.id || "", date: new Date().toISOString(), issue_type: "Late Arrival", description: "Arrived 30 minutes late", status: "pending" },
          { id: "2", employee_id: employees[1]?.id || "", date: new Date(Date.now() - 86400000).toISOString(), issue_type: "Early Leave", description: "Left 2 hours early without notice", status: "resolved", resolved_at: new Date().toISOString() },
        ];
        if (employees.length > 0) {
          sampleData[0].employee_id = employees[0].id;
          if (employees[1]) sampleData[1].employee_id = employees[1].id;
          setAdherenceRecords(sampleData);
          localStorage.setItem(storageKey, JSON.stringify(sampleData));
        }
      }
    }
  }, [organization?.id, employees, storageKey]);

  const saveRecords = (records: AdherenceRecord[]) => {
    setAdherenceRecords(records);
    localStorage.setItem(storageKey, JSON.stringify(records));
  };

  const handleAddIssue = async () => {
    if (!selectedEmployee) {
      toast({ title: "Error", description: "Please select an employee", variant: "destructive" });
      return;
    }
    if (!formData.issue_type) {
      toast({ title: "Error", description: "Please select an issue type", variant: "destructive" });
      return;
    }
    if (!formData.description.trim()) {
      toast({ title: "Error", description: "Please provide a description", variant: "destructive" });
      return;
    }

    const newRecord: AdherenceRecord = {
      id: crypto.randomUUID(),
      employee_id: selectedEmployee,
      date: new Date().toISOString(),
      issue_type: formData.issue_type,
      description: formData.description,
      status: "pending",
    };

    saveRecords([...adherenceRecords, newRecord]);

    // Also assign an adherence tag
    try {
      await assignTag.mutateAsync({
        employee_id: selectedEmployee,
        tag_name: formData.issue_type,
        tag_type: "adherence",
      });
    } catch (e) {
      // Tag assignment is optional
    }

    toast({ title: "Success", description: "Adherence issue logged" });
    setIsDialogOpen(false);
    setFormData({ issue_type: "", description: "" });
    setSelectedEmployee("");
  };

  const [confirmAction, setConfirmAction] = useState<{ id: string; type: "resolve" | "escalate" } | null>(null);
  const [confirmReason, setConfirmReason] = useState("");

  const handleResolve = (id: string) => {
    setConfirmAction({ id, type: "resolve" });
    setConfirmReason("");
  };

  const handleEscalate = (id: string) => {
    setConfirmAction({ id, type: "escalate" });
    setConfirmReason("");
  };

  const handleConfirmAction = () => {
    if (!confirmAction) return;
    const { id, type } = confirmAction;
    if (type === "resolve") {
      const updated = adherenceRecords.map(r => 
        r.id === id ? { ...r, status: "resolved" as const, resolved_at: new Date().toISOString() } : r
      );
      saveRecords(updated);
      toast({ title: "Success", description: "Issue marked as resolved" });
    } else {
      const updated = adherenceRecords.map(r => 
        r.id === id ? { ...r, status: "escalated" as const } : r
      );
      saveRecords(updated);
      toast({ title: "Escalated", description: "Issue has been escalated" });
    }
    setConfirmAction(null);
    setConfirmReason("");
  };

  const getEmployeeName = (employeeId: string) => {
    const emp = employees.find(e => e.id === employeeId);
    return emp ? `${emp.first_name} ${emp.last_name}` : "Unknown";
  };

  const getEmployeeDept = (employeeId: string) => {
    const emp = employees.find(e => e.id === employeeId);
    return emp?.department?.toUpperCase() || "";
  };

  const filteredRecords = adherenceRecords.filter(r => 
    filterStatus === "all" || r.status === filterStatus
  );

  const pendingCount = adherenceRecords.filter(r => r.status === "pending").length;
  const resolvedCount = adherenceRecords.filter(r => r.status === "resolved").length;
  const escalatedCount = adherenceRecords.filter(r => r.status === "escalated").length;

  const columns = [
    {
      key: "employee",
      header: "Employee",
      render: (item: AdherenceRecord) => (
        <AvatarCell 
          name={getEmployeeName(item.employee_id)} 
          subtitle={getEmployeeDept(item.employee_id)} 
        />
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (item: AdherenceRecord) => new Date(item.date).toLocaleDateString(),
    },
    {
      key: "issue_type",
      header: "Issue Type",
      render: (item: AdherenceRecord) => (
        <Badge variant="outline">{item.issue_type}</Badge>
      ),
    },
    {
      key: "description",
      header: "Description",
      render: (item: AdherenceRecord) => (
        <span className="text-muted-foreground text-sm">{item.description || "-"}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: AdherenceRecord) => (
        <StatusBadge 
          status={item.status.charAt(0).toUpperCase() + item.status.slice(1)} 
          variant={item.status === "resolved" ? "success" : item.status === "escalated" ? "destructive" : "warning"} 
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item: AdherenceRecord) => (
        <div className="flex items-center gap-2">
          {item.status === "pending" && (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={() => handleResolve(item.id)}>
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Resolve</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={() => handleEscalate(item.id)}>
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Escalate</TooltipContent>
              </Tooltip>
            </>
          )}
        </div>
      ),
    },
  ];

  if (employeesLoading) {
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
            <Clock className="h-8 w-8 text-primary" />
            Manage Adherence
          </h1>
          <p className="text-muted-foreground">Track and manage employee adherence issues</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
          <AlertTriangle className="h-4 w-4" />
          Log Issue
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CleanStatCard label="Total Issues" value={adherenceRecords.length} icon={<Clock className="h-5 w-5" />} />
        <CleanStatCard label="Pending" value={pendingCount} color="warning" icon={<AlertTriangle className="h-5 w-5" />} />
        <CleanStatCard label="Resolved" value={resolvedCount} color="success" icon={<CheckCircle className="h-5 w-5" />} />
        <CleanStatCard label="Escalated" value={escalatedCount} color="destructive" icon={<AlertTriangle className="h-5 w-5" />} />
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="escalated">Escalated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <CleanTable
        data={filteredRecords}
        columns={columns}
        searchable
        searchKey="issue_type"
        searchPlaceholder="Search issues..."
        emptyMessage="No adherence issues found"
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Log Adherence Issue</DialogTitle>
            <DialogDescription>Record an adherence issue for an employee</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Employee <span className="text-destructive">*</span></Label>
              <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Issue Type <span className="text-destructive">*</span></Label>
              <Select value={formData.issue_type} onValueChange={(v) => setFormData({ ...formData, issue_type: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Late Arrival">Late Arrival</SelectItem>
                  <SelectItem value="Forgot to Wrap-up">Forgot to Wrap-up</SelectItem>
                  <SelectItem value="Forgot Checkout">Forgot Checkout</SelectItem>
                  <SelectItem value="Forgot to Check-in">Forgot to Check-in</SelectItem>
                  <SelectItem value="Forgot to Submit Report">Forgot to Submit Report</SelectItem>
                  <SelectItem value="Incomplete Working Hours">Incomplete Working Hours</SelectItem>
                  <SelectItem value="Non-Working Day">Non-Working Day</SelectItem>
                  <SelectItem value="Manual Breaks">Manual Breaks</SelectItem>
                  <SelectItem value="Break Overrun">Break Overrun</SelectItem>
                  <SelectItem value="Policy Violation">Policy Violation</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Description <span className="text-destructive">*</span></Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe the issue..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddIssue}>Log Issue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog open={!!confirmAction} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmAction?.type === "resolve" ? "Resolve Issue" : "Escalate Issue"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {confirmAction?.type} this adherence issue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label>Reason (optional)</Label>
            <Textarea
              value={confirmReason}
              onChange={(e) => setConfirmReason(e.target.value)}
              placeholder={`Reason for ${confirmAction?.type || "action"}...`}
              rows={3}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmAction}>
              {confirmAction?.type === "resolve" ? "Resolve" : "Escalate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
