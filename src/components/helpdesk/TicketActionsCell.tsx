import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRightLeft, Check, Loader2, X } from "lucide-react";
import type { HelpdeskTicket } from "@/hooks/useHelpdesk";

interface TicketActionsCellProps {
  ticket: HelpdeskTicket;
  resolvingTicketId: string | null;
  onResolve: (ticketId: string) => void;
  onTransfer: (ticketId: string, targetDept: string) => void;
}

export function TicketActionsCell({ 
  ticket, 
  resolvingTicketId, 
  onResolve, 
  onTransfer 
}: TicketActionsCellProps) {
  const [showTransfer, setShowTransfer] = useState(false);
  const [targetDept, setTargetDept] = useState("");

  if (ticket.status === "resolved" || ticket.status === "closed") {
    return <span className="text-xs text-muted-foreground">Closed</span>;
  }

  if (showTransfer) {
    return (
      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        <Select value={targetDept} onValueChange={setTargetDept}>
          <SelectTrigger className="w-[120px] h-8">
            <SelectValue placeholder="Dept..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ops">Operations</SelectItem>
            <SelectItem value="hr">HR</SelectItem>
            <SelectItem value="accounts">Accounts</SelectItem>
            <SelectItem value="finance">Finance</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
        <Button
          size="sm"
          variant="default"
          disabled={!targetDept}
          onClick={() => {
            onTransfer(ticket.id, targetDept);
            setShowTransfer(false);
            setTargetDept("");
          }}
        >
          <ArrowRightLeft className="h-3 w-3" />
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setShowTransfer(false)}>
          <X className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
      <Button
        size="sm"
        variant="default"
        disabled={resolvingTicketId === ticket.id}
        onClick={() => onResolve(ticket.id)}
      >
        {resolvingTicketId === ticket.id ? (
          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
        ) : (
          <Check className="h-4 w-4 mr-1" />
        )}
        Resolve
      </Button>
      <Button size="sm" variant="outline" onClick={() => setShowTransfer(true)}>
        <ArrowRightLeft className="h-4 w-4" />
      </Button>
    </div>
  );
}
