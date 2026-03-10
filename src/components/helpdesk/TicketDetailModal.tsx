import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Send, Clock, User, MessageSquare, CheckCircle2, ArrowRightLeft, X } from "lucide-react";
import { format } from "date-fns";
import type { HelpdeskTicket } from "@/hooks/useHelpdesk";
import { useTicketResponses } from "@/hooks/useHelpdesk";

interface TicketDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: HelpdeskTicket | null;
  onUpdateStatus?: (ticketId: string, status: string) => void;
  onAddResponse?: (ticketId: string, message: string, isInternal: boolean) => void;
  responderId?: string;
  isAdmin?: boolean;
  isReadOnly?: boolean;
  employees?: Array<{ id: string; first_name: string; last_name: string }>;
  onAssign?: (ticketId: string, departmentOrEmployeeId: string) => void;
  onTransferDepartment?: (ticketId: string, department: string) => void;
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

const departmentLabels: Record<string, string> = {
  ops: "Operations",
  hr: "Human Resources",
  accounts: "Accounts",
  finance: "Finance",
  admin: "Administration",
};

export function TicketDetailModal({
  isOpen,
  onClose,
  ticket,
  onUpdateStatus,
  responderId,
  isAdmin = false,
  isReadOnly = false,
  onTransferDepartment,
}: TicketDetailModalProps) {
  const [newMessage, setNewMessage] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isTransferMode, setIsTransferMode] = useState(false);
  const [transferDepartment, setTransferDepartment] = useState("");

  const { responses, isLoading: responsesLoading, addResponse } = useTicketResponses(ticket?.id || "");

  const handleSendResponse = async () => {
    if (!ticket || !newMessage.trim() || !responderId) return;
    
    setIsSending(true);
    try {
      await addResponse.mutateAsync({
        ticket_id: ticket.id,
        responder_id: responderId,
        message: newMessage,
        is_internal: isInternal,
      });
      setNewMessage("");
      setIsInternal(false);
    } finally {
      setIsSending(false);
    }
  };

  if (!ticket) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <span className="text-sm font-mono text-muted-foreground">{ticket.ticket_number}</span>
              <DialogTitle className="mt-1">{ticket.subject}</DialogTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={priorityColors[ticket.priority]}>
                {ticket.priority}
              </Badge>
              <Badge variant="outline" className={statusColors[ticket.status]}>
                {ticket.status.replace("_", " ")}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Ticket Info */}
          <div className="grid grid-cols-2 gap-4 py-4 text-sm">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Submitted by:</span>
              <span className="font-medium">
                {ticket.submitter?.first_name} {ticket.submitter?.last_name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Created:</span>
              <span className="font-medium">{format(new Date(ticket.created_at), "PPp")}</span>
            </div>
            {ticket.category && (
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Category:</span>
                <span className="font-medium">{ticket.category.name}</span>
              </div>
            )}
            {ticket.resolved_at && (
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">Resolved:</span>
                <span className="font-medium">{format(new Date(ticket.resolved_at), "PPp")}</span>
              </div>
            )}
          </div>

          {/* Admin Controls */}
          {isAdmin && (
            <div className="flex flex-wrap items-center gap-4 py-3 border-y">
              {isTransferMode ? (
                // Transfer mode UI
                <div className="flex items-center gap-3 w-full">
                  <span className="text-sm font-medium">Transfer to:</span>
                  <Select
                    value={transferDepartment}
                    onValueChange={setTransferDepartment}
                  >
                    <SelectTrigger className="w-[180px] h-8">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(departmentLabels)
                        .filter(([key]) => key !== ticket.target_department)
                        .map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    disabled={!transferDepartment}
                    onClick={() => {
                      onTransferDepartment?.(ticket.id, transferDepartment);
                      setIsTransferMode(false);
                      setTransferDepartment("");
                    }}
                  >
                    <ArrowRightLeft className="mr-2 h-4 w-4" />
                    Transfer
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setIsTransferMode(false);
                      setTransferDepartment("");
                    }}
                  >
                    <X className="mr-2 h-4 w-4" />
                    Cancel
                  </Button>
                </div>
              ) : (
                // Normal mode UI
                <>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Status:</span>
                    <Select
                      value={ticket.status}
                      onValueChange={(value) => onUpdateStatus?.(ticket.id, value)}
                    >
                      <SelectTrigger className="w-[140px] h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Dept:</span>
                    <Badge variant="outline">
                      {departmentLabels[ticket.target_department] || ticket.target_department}
                    </Badge>
                  </div>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsTransferMode(true)}
                  >
                    <ArrowRightLeft className="mr-2 h-4 w-4" />
                    Transfer
                  </Button>

                  {(ticket.status === "open" || ticket.status === "in_progress") && (
                    <Button
                      size="sm"
                      variant="default"
                      className="ml-auto"
                      onClick={() => onUpdateStatus?.(ticket.id, "resolved")}
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Mark Resolved
                    </Button>
                  )}
                </>
              )}
            </div>
          )}

          {/* Description */}
          <div className="py-4">
            <h4 className="text-sm font-medium mb-2">Description</h4>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{ticket.description}</p>
          </div>

          <Separator />

          {/* Responses */}
          <div className="flex-1 overflow-hidden">
            <h4 className="text-sm font-medium py-3 flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Responses ({responses.length})
            </h4>
            <ScrollArea className="h-[200px] pr-4">
              {responsesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : responses.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No responses yet</p>
              ) : (
                <div className="space-y-4">
                  {responses.map((response) => (
                    <div
                      key={response.id}
                      className={`flex gap-3 p-3 rounded-lg ${
                        response.is_internal ? "bg-amber-50 dark:bg-amber-950/20" : "bg-muted/50"
                      }`}
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="text-xs">
                          {response.responder?.first_name?.[0]}
                          {response.responder?.last_name?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium">
                            {response.responder?.first_name} {response.responder?.last_name}
                          </span>
                          {response.is_internal && (
                            <Badge variant="outline" className="text-xs">Internal</Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(response.created_at), "PPp")}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                          {response.message}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* Response Input - Only show for admins or if not read-only */}
          {responderId && ticket.status !== "closed" && !isReadOnly && (
            <div className="pt-4 border-t">
              <Textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your response..."
                rows={3}
                className="mb-3"
              />
              <div className="flex items-center justify-between">
                {isAdmin && (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                      className="rounded border-border"
                    />
                    <span className="text-muted-foreground">Internal note (not visible to submitter)</span>
                  </label>
                )}
                <Button
                  onClick={handleSendResponse}
                  disabled={!newMessage.trim() || isSending}
                  className="ml-auto"
                >
                  {isSending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-2 h-4 w-4" />
                  )}
                  Send Response
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
