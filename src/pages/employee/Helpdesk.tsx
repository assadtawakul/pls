import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, Loader2, Ticket, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { useHelpdeskTickets, useHelpdeskCategories } from "@/hooks/useHelpdesk";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { TicketCard } from "@/components/helpdesk/TicketCard";
import { NewTicketModal } from "@/components/helpdesk/NewTicketModal";
import { TicketDetailModal } from "@/components/helpdesk/TicketDetailModal";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { HelpdeskTicket } from "@/hooks/useHelpdesk";

export default function EmployeeHelpdesk() {
  const [isNewTicketOpen, setIsNewTicketOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<HelpdeskTicket | null>(null);
  const [activeTab, setActiveTab] = useState("all");

  const { employee, isLoading: employeeLoading } = useCurrentEmployee();
  const { tickets: allTickets, isLoading, createTicket } = useHelpdeskTickets();
  const { categories } = useHelpdeskCategories();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleCancelTicket = async (ticketId: string) => {
    if (!confirm("Are you sure you want to cancel this ticket?")) return;
    const { error } = await supabase
      .from("helpdesk_tickets")
      .update({ status: "closed", resolution_notes: "Cancelled by submitter" })
      .eq("id", ticketId);
    if (error) {
      toast({ title: "Error cancelling ticket", variant: "destructive" });
    } else {
      toast({ title: "Ticket cancelled" });
      queryClient.invalidateQueries({ queryKey: ["helpdesk-tickets"] });
    }
  };

  // Filter to only show employee's own tickets
  const myTickets = allTickets.filter((ticket) => ticket.submitted_by === employee?.id);

  const handleCreateTicket = async (data: {
    category_id?: string;
    subject: string;
    description: string;
    priority: string;
  }) => {
    if (!employee?.id) return;
    await createTicket.mutateAsync({
      ...data,
      submitted_by: employee.id,
    });
    setIsNewTicketOpen(false);
  };

  const filteredTickets = myTickets.filter((ticket) => {
    if (activeTab === "all") return true;
    if (activeTab === "open") return ticket.status === "open" || ticket.status === "in_progress";
    if (activeTab === "resolved") return ticket.status === "resolved" || ticket.status === "closed";
    return true;
  });

  const stats = {
    total: myTickets.length,
    open: myTickets.filter((t) => t.status === "open").length,
    inProgress: myTickets.filter((t) => t.status === "in_progress").length,
    resolved: myTickets.filter((t) => t.status === "resolved" || t.status === "closed").length,
  };

  if (isLoading || employeeLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!employee) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Employee Profile Not Found</h3>
          <p className="text-muted-foreground text-center">
            Your employee profile is not linked to your account yet. Please contact HR.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Helpdesk</h1>
          <p className="text-muted-foreground">Submit and track your support requests</p>
        </div>
        <Button onClick={() => setIsNewTicketOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Ticket
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Ticket className="h-4 w-4" />
              Total Tickets
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-blue-600" />
              Open
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-blue-600">{stats.open}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600" />
              In Progress
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-amber-600">{stats.inProgress}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              Resolved
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{stats.resolved}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tickets */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">
            All Tickets
            <Badge variant="secondary" className="ml-2">{stats.total}</Badge>
          </TabsTrigger>
          <TabsTrigger value="open">
            Open
            <Badge variant="secondary" className="ml-2">{stats.open + stats.inProgress}</Badge>
          </TabsTrigger>
          <TabsTrigger value="resolved">
            Resolved
            <Badge variant="secondary" className="ml-2">{stats.resolved}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          {filteredTickets.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Ticket className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No tickets found</h3>
                <p className="text-muted-foreground text-center mb-4">
                  {activeTab === "all"
                    ? "You haven't submitted any support tickets yet."
                    : `No ${activeTab} tickets at the moment.`}
                </p>
                {activeTab === "all" && (
                  <Button onClick={() => setIsNewTicketOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Submit Your First Ticket
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  onViewDetails={setSelectedTicket}
                  onCancel={ticket.status === "open" ? () => handleCancelTicket(ticket.id) : undefined}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <NewTicketModal
        isOpen={isNewTicketOpen}
        onClose={() => setIsNewTicketOpen(false)}
        onSubmit={handleCreateTicket}
        categories={categories}
        isSubmitting={createTicket.isPending}
      />

      <TicketDetailModal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        ticket={selectedTicket}
        responderId={employee?.id || ""}
        isReadOnly={true}
      />
    </div>
  );
}
