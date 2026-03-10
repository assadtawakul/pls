import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useManagerTeam } from "@/hooks/useManagerTeam";
import { useOffboarding } from "@/hooks/useOffboarding";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { toast } from "sonner";
import { format } from "date-fns";
import { UserMinus, Plus, Clock, Loader2 } from "lucide-react";

export default function ManagerOffboarding() {
  const { teamMembers, isLoading: teamLoading } = useManagerTeam();
  const { employee } = useCurrentEmployee();
  const { offboardingRequests, createOffboardingRequest, isLoading: offboardingLoading } = useOffboarding();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<string>("");
  const [reason, setReason] = useState("");

  const isLoading = teamLoading || offboardingLoading;

  // Get team member IDs for filtering
  const teamIds = useMemo(() => new Set(teamMembers.map(m => m.id)), [teamMembers]);

  // Filter offboarding requests to only show team members
  const teamOffboardingRequests = useMemo(() => {
    return offboardingRequests.filter((r: any) => teamIds.has(r.employee_id));
  }, [offboardingRequests, teamIds]);

  // Filter available employees (from team, not already offboarding)
  const offboardingIds = teamOffboardingRequests.map((r: any) => r.employee_id);
  const availableEmployees = teamMembers.filter(
    emp => !offboardingIds.includes(emp.id)
  );

  const handleInitiateOffboarding = async () => {
    if (!selectedEmployee) {
      toast.error("Please select an employee");
      return;
    }

    try {
      await createOffboardingRequest.mutateAsync({
        employee_id: selectedEmployee,
        reason: reason.trim() || undefined,
      });
      
      setSelectedEmployee("");
      setReason("");
      setIsDialogOpen(false);
      toast.success("Offboarding request initiated");
    } catch (error) {
      toast.error("Failed to initiate offboarding");
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      in_progress: "default",
      completed: "outline",
    };
    return <Badge variant={variants[status] || "outline"}>{status.replace("_", " ")}</Badge>;
  };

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
          <h1 className="text-2xl font-bold tracking-tight">Offboarding</h1>
          <p className="text-muted-foreground">
            Initiate and track offboarding for team members
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" disabled={availableEmployees.length === 0}>
              <Plus className="h-4 w-4" />
              Initiate Offboarding
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Initiate Offboarding</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Employee *</label>
                <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select team member" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableEmployees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name} ({emp.employee_code || "N/A"})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Reason (Optional)</label>
                <Textarea
                  placeholder="Reason for offboarding..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleInitiateOffboarding}
                  disabled={createOffboardingRequest.isPending}
                >
                  Initiate
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserMinus className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Offboarding Requests</CardTitle>
          </div>
          <CardDescription>
            Track ongoing offboarding processes for your team
          </CardDescription>
        </CardHeader>
        <CardContent>
          {teamOffboardingRequests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No offboarding requests found for your team
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Current Stage</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Initiated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teamOffboardingRequests.map((request: any) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">
                      {request.employee?.first_name} {request.employee?.last_name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {request.current_stage?.replace("_", " ") || "Pending"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(request.status || "pending")}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {format(new Date(request.created_at), "MMM d, yyyy")}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
