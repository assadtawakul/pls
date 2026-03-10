import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, CheckCircle2, FolderKanban, AlertCircle } from "lucide-react";
import { useResourceSuggestions } from "@/hooks/useResourceSuggestions";
import { useResourceRequests, ResourceRequest } from "@/hooks/useResourceRequests";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";

interface SuggestResourceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: ResourceRequest;
}

export default function SuggestResourceModal({
  open,
  onOpenChange,
  request,
}: SuggestResourceModalProps) {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  
  const { data: suggestions, isLoading } = useResourceSuggestions(
    request.technologies,
    request.technology_category,
    open
  );

  const { assignResource } = useResourceRequests();
  const { employee: currentEmployee } = useCurrentEmployee();

  const handleAssign = async () => {
    if (!selectedEmployeeId || !currentEmployee) return;

    await assignResource.mutateAsync({
      requestId: request.id,
      employeeId: selectedEmployeeId,
      assignedBy: currentEmployee.id,
    });

    onOpenChange(false);
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Suggest Resource</DialogTitle>
          <DialogDescription>
            Employees matching: {request.technologies.join(", ")} ({request.technology_category})
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-auto min-h-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : !suggestions || suggestions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <AlertCircle className="h-12 w-12 text-muted-foreground/40 mb-4" />
              <p className="text-muted-foreground">No matching employees found</p>
              <p className="text-sm text-muted-foreground">
                Try broadening the technology requirements
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="w-12"></TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Designation</TableHead>
                  <TableHead>Matching Skills</TableHead>
                  <TableHead>Availability</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suggestions.map((emp) => (
                  <TableRow
                    key={emp.id}
                    className={`cursor-pointer hover:bg-muted/30 ${
                      selectedEmployeeId === emp.id ? "bg-primary/5 border-l-2 border-primary" : ""
                    }`}
                    onClick={() => setSelectedEmployeeId(emp.id)}
                  >
                    <TableCell>
                      <div className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                        selectedEmployeeId === emp.id
                          ? "border-primary bg-primary"
                          : "border-muted-foreground/30"
                      }`}>
                        {selectedEmployeeId === emp.id && (
                          <CheckCircle2 className="h-3 w-3 text-primary-foreground" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={emp.avatar_url || undefined} />
                          <AvatarFallback className="text-xs">
                            {getInitials(emp.first_name, emp.last_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">
                            {emp.first_name} {emp.last_name}
                          </p>
                          <p className="text-xs text-muted-foreground">{emp.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{emp.designation || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {emp.matching_technologies.map((tech) => (
                          <Badge key={tech} variant="secondary" className="text-xs">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {emp.is_available ? (
                        <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                          Available
                        </Badge>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <FolderKanban className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {emp.current_project || "On project"}
                          </span>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        <DialogFooter className="border-t pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleAssign}
            disabled={!selectedEmployeeId || assignResource.isPending}
          >
            {assignResource.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : null}
            Assign Resource
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
