import { useState, useEffect } from "react";
import { subDays, format } from "date-fns";
import { Download, FileSpreadsheet, FileText, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ReportFilters, ReportFilterValues } from "./ReportFilters";
import { useExportData } from "@/hooks/useExportData";
import { useReportData } from "@/hooks/useReportData";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface ReportColumn {
  header: string;
  key: string;
  width?: number;
}

interface ReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: string;
  title: string;
  description: string;
  columns: ReportColumn[];
  availableFilters?: ("department" | "employee" | "project" | "client" | "status" | "manager")[];
  departments?: { id: string; name: string }[];
  employees?: { id: string; name: string; department?: string }[];
  projects?: { id: string; name: string }[];
  clients?: { id: string; name: string }[];
  statuses?: { id: string; name: string }[];
  managers?: { id: string; name: string }[];
}

const getDefaultFilters = (): ReportFilterValues => ({
  dateRange: { from: subDays(new Date(), 30), to: new Date() },
});

export function ReportModal({
  open,
  onOpenChange,
  reportId,
  title,
  description,
  columns,
  availableFilters = [],
  departments = [],
  employees = [],
  projects = [],
  clients = [],
  statuses = [],
  managers = [],
}: ReportModalProps) {
  const { exportToPDF, exportToExcel, exportToCSV } = useExportData();
  const [filters, setFilters] = useState<ReportFilterValues>(getDefaultFilters);

  const { data, isLoading, error } = useReportData(open ? reportId : null, filters);

  useEffect(() => {
    if (open) {
      setFilters(getDefaultFilters());
    }
  }, [open, reportId]);

  const handleFiltersChange = (newFilters: ReportFilterValues) => {
    setFilters(newFilters);
  };

  const handleExport = (exportFormat: "pdf" | "excel" | "csv") => {
    const exportOptions = {
      title,
      filename: title.toLowerCase().replace(/\s+/g, "-"),
      columns,
      data,
      subtitle: `Generated from ${format(filters.dateRange.from, "MMM d, yyyy")} to ${format(
        filters.dateRange.to,
        "MMM d, yyyy"
      )}${filters.employee ? " (Filtered by employee)" : ""}${filters.department ? " (Filtered by department)" : ""}${filters.manager ? " (Filtered by manager)" : ""}`,
    };

    switch (exportFormat) {
      case "pdf":
        exportToPDF(exportOptions);
        break;
      case "excel":
        exportToExcel(exportOptions);
        break;
      case "csv":
        exportToCSV(exportOptions);
        break;
    }
  };

  const getSelectedEmployeeName = () => {
    if (!filters.employee) return null;
    const employee = employees.find((item) => item.id === filters.employee);
    return employee?.name;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-6xl flex-col">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="text-xl">{title}</DialogTitle>
              <DialogDescription className="mt-1">
                {description}
                {getSelectedEmployeeName() && (
                  <span className="ml-2 font-medium text-primary">• Showing: {getSelectedEmployeeName()}</span>
                )}
              </DialogDescription>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2" disabled={data.length === 0}>
                  <Download className="h-4 w-4" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleExport("pdf")} className="gap-2">
                  <FileText className="h-4 w-4 text-destructive" />
                  Export as PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport("excel")} className="gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  Export as Excel
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport("csv")} className="gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  Export as CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </DialogHeader>

        <div className="mt-4 flex-shrink-0">
          <ReportFilters
            filters={filters}
            onFiltersChange={handleFiltersChange}
            availableFilters={availableFilters}
            departments={departments}
            employees={employees}
            projects={projects}
            clients={clients}
            statuses={statuses}
            managers={managers}
          />
        </div>

        <div className="mt-4 flex-1 overflow-auto rounded-lg border border-border/60">
          {isLoading ? (
            <div className="space-y-3 p-4">
              <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Loading report data...
              </div>
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="mb-4 h-12 w-12 text-destructive/40" />
              <p className="text-destructive">Error loading report data</p>
              <p className="mt-1 text-xs text-muted-foreground">{error.message || "Please try again later"}</p>
            </div>
          ) : data.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="mb-4 h-12 w-12 text-muted-foreground/40" />
              <p className="text-muted-foreground">No data available for the selected filters</p>
              <p className="mt-1 text-xs text-muted-foreground/60">Try adjusting your date range or filters</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-r from-muted/50 to-muted/30">
                  {columns.map((column) => (
                    <TableHead key={column.key} className="text-xs font-semibold">
                      {column.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((row, rowIndex) => (
                  <TableRow key={rowIndex} className="hover:bg-muted/30">
                    {columns.map((column) => (
                      <TableCell key={column.key} className="text-sm">
                        {formatCellValue(row[column.key])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        <div className="flex flex-shrink-0 items-center justify-between border-t border-border/50 pt-4">
          <p className="text-xs text-muted-foreground">
            {isLoading ? "Loading..." : `Showing ${data.length} record${data.length !== 1 ? "s" : ""}`}
            {filters.employee && " for selected employee"}
          </p>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function formatCellValue(value: any): string {
  if (value === null || value === undefined) return "-";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString();
  return String(value);
}

