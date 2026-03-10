import { CheckCircle, Clock, FolderKanban } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface ReportDetailModalProps {
  selectedReport: any;
  onClose: () => void;
  statusColors: Record<string, string>;
}

export function ReportDetailModal({ selectedReport, onClose, statusColors }: ReportDetailModalProps) {
  const { data: reportItems, isLoading } = useQuery({
    queryKey: ["report-detail-items", selectedReport?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("daily_report_items")
        .select("*")
        .eq("report_id", selectedReport.id)
        .order("hours", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!selectedReport?.id,
  });

  return (
    <Dialog open={!!selectedReport} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{selectedReport?.title}</DialogTitle>
          <DialogDescription>{selectedReport && format(new Date(selectedReport.report_date), "EEEE, MMMM d, yyyy")}</DialogDescription>
        </DialogHeader>
        {selectedReport && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 rounded-lg bg-muted/50"><p className="text-2xl font-bold">{selectedReport.total_work_hours}h</p><p className="text-xs text-muted-foreground">Total Hours</p></div>
              <div className="text-center p-3 rounded-lg bg-muted/50"><p className="text-2xl font-bold">{selectedReport.break_minutes || 0}m</p><p className="text-xs text-muted-foreground">Break Time</p></div>
              <div className="text-center p-3 rounded-lg bg-muted/50"><p className="text-2xl font-bold">{selectedReport.net_work_hours}h</p><p className="text-xs text-muted-foreground">Net Hours</p></div>
            </div>

            {/* Report Items */}
            <div>
              <p className="text-sm font-medium mb-2 flex items-center gap-2"><FolderKanban className="h-4 w-4" />Project Breakdown</p>
              {isLoading ? (
                <Skeleton className="h-24" />
              ) : reportItems && reportItems.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Project</TableHead>
                      <TableHead className="w-20 text-right">Hours</TableHead>
                      <TableHead>Description</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reportItems.map((item: any) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-medium">{item.project_name}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="font-mono">
                            <Clock className="h-3 w-3 mr-1" />{item.hours}h
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[250px] truncate">{item.description || "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">No project items recorded</p>
              )}
            </div>

            {selectedReport.notes && (
              <div><p className="text-sm font-medium mb-1">Notes</p><p className="text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">{selectedReport.notes}</p></div>
            )}
            <div className="flex items-center justify-between pt-2">
              <Badge variant="outline" className={statusColors[selectedReport.status || "submitted"]}><CheckCircle className="h-3 w-3 mr-1" />{selectedReport.status || "submitted"}</Badge>
              <p className="text-xs text-muted-foreground">Submitted {format(new Date(selectedReport.created_at), "MMM d, yyyy 'at' h:mm a")}</p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
