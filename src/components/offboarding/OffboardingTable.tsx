import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OffboardingRequest } from "@/hooks/useOffboarding";

interface OffboardingTableProps {
  requests: OffboardingRequest[];
  onOffboardClick: (request: OffboardingRequest) => void;
  isLoading?: boolean;
}

export function OffboardingTable({ requests, onOffboardClick, isLoading }: OffboardingTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <p>No offboarding requests found.</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">Sr. No</TableHead>
          <TableHead>Emp. ID</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Designation</TableHead>
          <TableHead className="text-right">Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.map((request, index) => (
          <TableRow key={request.id}>
            <TableCell className="font-medium">{index + 1}</TableCell>
            <TableCell className="font-mono text-sm">
              {request.employee?.id?.slice(0, 8) || "-"}
            </TableCell>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="" />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {request.employee?.first_name?.[0]}
                    {request.employee?.last_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                <span className="font-medium">
                  {request.employee?.first_name} {request.employee?.last_name}
                </span>
              </div>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {request.employee?.email || "-"}
            </TableCell>
            <TableCell>{request.employee?.department || "-"}</TableCell>
            <TableCell className="text-right">
              <Button
                size="sm"
                onClick={() => onOffboardClick(request)}
                variant="default"
              >
                Off Board
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
