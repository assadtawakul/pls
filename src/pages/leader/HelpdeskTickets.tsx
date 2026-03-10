import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, MessageSquare, RefreshCw } from "lucide-react";
import { useHelpdeskTickets } from "@/hooks/useHelpdesk";
import { useEmployees } from "@/hooks/useEmployees";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { TicketCard } from "@/components/helpdesk/TicketCard";
import { TicketDetailModal } from "@/components/helpdesk/TicketDetailModal";
import { TicketActionsCell } from "@/components/helpdesk/TicketActionsCell";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { toast } from "sonner";
import type { HelpdeskTicket } from "@/hooks/useHelpdesk";

interface HelpdeskTicketsPageProps {
  department: "ops" | "hr" | "accounts" | "finance" | "admin";
}

const priorityColors: Record<string, "muted" | "warning" | "destructive"> = {
  low: "muted",
  medium: "warning",
  high: "destructive",
  urgent: "destructive",
};

const statusColors: Record<string, "muted" | "success" | "warning" | "destructive"> = {
  open: "warning",
  in_progress: "warning",
  resolved: "success",
  closed: "muted",
};

const getDepartmentLabel = (dept: string) => {
  const labels: Record<string, string> = {
    ops: "Operations",
    hr: "Human Resources",
    accounts: "Accounts",
    finance: "Finance",
    admin: "Administration",
  };
  return labels[dept] || dept;
};

export default function HelpdeskTicketsPage({ department }: HelpdeskTicketsPageProps) {
  const { tickets, isLoading, refetch, updateTicket, transferTicket } = useHelpdeskTickets({ department });
  const { employees } = useEmployees();
  const { employee } = useCurrentEmployee();
  const [selectedTicket, setSelectedTicket] = useState<HelpdeskTicket | null>(null);
  const [showTransferModal, setShowTransferModal] = useState(false);

  const openTickets = tickets.filter(t => t.status === "open" || t.status === "in_progress");
  const closedTickets = tickets.filter(t => t.status === "resolved" || t.status === "closed");

  const handleUpdateStatus = async (ticketId: string, status: string) => {
    const resolverName = employee ? `${employee.first_name} ${employee.last_name}` : "Support Team";
    await updateTicket.mutateAsync({ id: ticketId, status, resolvedByName: resolverName });
  };

  const handleTransferDepartment = async (ticketId: string, targetDept: string) => {
    if (!employee?.id) return;
    await transferTicket.mutateAsync({
      id: ticketId,
      target_department: targetDept,
      transferred_by: employee.id,
    });
  };

  const [resolvingTicketId, setResolvingTicketId] = useState<string | null>(null);

  const handleResolveTicket = async (ticketId: string) => {
    setResolvingTicketId(ticketId);
    try {
      const resolverName = employee ? `${employee.first_name} ${employee.last_name}` : "Support Team";
      await updateTicket.mutateAsync({ id: ticketId, status: "resolved", resolvedByName: resolverName });
      toast.success("Ticket resolved successfully");
    } catch (error: any) {
      console.error("Failed to resolve ticket:", error);
      toast.error("Failed to resolve ticket", { description: error.message });
    } finally {
      setResolvingTicketId(null);
    }
  };

  const columns = [
    {
      key: "ticket_number",
      header: "Ticket",
      render: (ticket: HelpdeskTicket) => (
        <div>
          <span className="font-mono text-sm">{ticket.ticket_number}</span>
          <p className="text-sm text-muted-foreground truncate max-w-[200px]">{ticket.subject}</p>
        </div>
      ),
    },
    {
      key: "submitter",
      header: "Submitted By",
      render: (ticket: HelpdeskTicket) => (
        <span>{ticket.submitter?.first_name} {ticket.submitter?.last_name}</span>
      ),
    },
    {
      key: "target_department",
      header: "Department",
      render: (ticket: HelpdeskTicket) => (
        <Badge variant="outline">{getDepartmentLabel(ticket.target_department)}</Badge>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (ticket: HelpdeskTicket) => (
        <StatusBadge status={ticket.priority} variant={priorityColors[ticket.priority] || "muted"} />
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (ticket: HelpdeskTicket) => (
        <StatusBadge status={ticket.status.replace("_", " ")} variant={statusColors[ticket.status] || "muted"} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (ticket: HelpdeskTicket) => (
        <TicketActionsCell
          ticket={ticket}
          resolvingTicketId={resolvingTicketId}
          onResolve={handleResolveTicket}
          onTransfer={handleTransferDepartment}
        />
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold capitalize">{department} Helpdesk Tickets</h1>
          <p className="text-muted-foreground">Manage support tickets assigned to {department} department</p>
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{tickets.length}</div>
            <p className="text-sm text-muted-foreground">Total Tickets</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-warning">
              {tickets.filter(t => t.status === "open").length}
            </div>
            <p className="text-sm text-muted-foreground">Open</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-primary">
              {tickets.filter(t => t.status === "in_progress").length}
            </div>
            <p className="text-sm text-muted-foreground">In Progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-success">
              {tickets.filter(t => t.status === "resolved" || t.status === "closed").length}
            </div>
            <p className="text-sm text-muted-foreground">Resolved</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="open">
        <TabsList>
          <TabsTrigger value="open">
            Open Tickets
            {openTickets.length > 0 && (
              <Badge variant="secondary" className="ml-2">{openTickets.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="closed">Closed Tickets</TabsTrigger>
        </TabsList>

        <TabsContent value="open" className="mt-4">
          {openTickets.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-medium">No open tickets</h3>
                <p className="text-sm text-muted-foreground">All tickets have been resolved</p>
              </CardContent>
            </Card>
          ) : (
            <CleanTable
              data={openTickets}
              columns={columns}
              searchable
              onRowClick={setSelectedTicket}
            />
          )}
        </TabsContent>

        <TabsContent value="closed" className="mt-4">
          {closedTickets.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="font-medium">No closed tickets</h3>
                <p className="text-sm text-muted-foreground">Resolved tickets will appear here</p>
              </CardContent>
            </Card>
          ) : (
            <CleanTable
              data={closedTickets}
              columns={columns}
              searchable
              onRowClick={setSelectedTicket}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* Ticket Detail Modal */}
      <TicketDetailModal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        ticket={selectedTicket}
        onUpdateStatus={handleUpdateStatus}
        onTransferDepartment={handleTransferDepartment}
        responderId={employee?.id}
        isAdmin={true}
      />
    </div>
  );
}
