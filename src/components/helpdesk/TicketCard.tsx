import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock, User, MessageSquare, Eye, XCircle } from "lucide-react";
import { format } from "date-fns";
import type { HelpdeskTicket } from "@/hooks/useHelpdesk";

interface TicketCardProps {
  ticket: HelpdeskTicket;
  onViewDetails: (ticket: HelpdeskTicket) => void;
  showAssignee?: boolean;
  onCancel?: () => void;
}

const priorityColors: Record<string, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-amber-500/10 text-amber-600",
  high: "bg-orange-500/10 text-orange-600",
  urgent: "bg-destructive/10 text-destructive",
};

const statusColors: Record<string, string> = {
  open: "bg-blue-500/10 text-blue-600",
  in_progress: "bg-amber-500/10 text-amber-600",
  resolved: "bg-green-500/10 text-green-600",
  closed: "bg-muted text-muted-foreground",
};

export function TicketCard({ ticket, onViewDetails, showAssignee = false, onCancel }: TicketCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => onViewDetails(ticket)}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-muted-foreground">{ticket.ticket_number}</span>
              <Badge variant="outline" className={priorityColors[ticket.priority]}>
                {ticket.priority}
              </Badge>
              <Badge variant="outline" className={statusColors[ticket.status]}>
                {ticket.status.replace("_", " ")}
              </Badge>
            </div>
            <CardTitle className="text-base line-clamp-1">{ticket.subject}</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{ticket.description}</p>
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <User className="h-3 w-3" />
              <span>{ticket.submitter?.first_name} {ticket.submitter?.last_name}</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>{format(new Date(ticket.created_at), "MMM d, yyyy")}</span>
            </div>
            {ticket.category && (
              <Badge variant="secondary" className="text-xs">
                {ticket.category.name}
              </Badge>
            )}
          </div>
          
          {showAssignee && ticket.assignee && (
            <div className="flex items-center gap-1">
              <span className="text-muted-foreground">Assigned to:</span>
              <span className="font-medium">{ticket.assignee.first_name} {ticket.assignee.last_name}</span>
            </div>
          )}
          
          <div className="flex items-center gap-1">
            {onCancel && (
              <Button variant="ghost" size="sm" className="h-7 gap-1 text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); onCancel(); }}>
                <XCircle className="h-3 w-3" />
                Cancel
              </Button>
            )}
            <Button variant="ghost" size="sm" className="h-7 gap-1">
              <Eye className="h-3 w-3" />
              View
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
