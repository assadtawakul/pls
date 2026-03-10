import { useState } from "react";
import { FileText, Search, Clock, CheckCircle, Send, DollarSign, Download, FileSpreadsheet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CleanTable, StatusBadge } from "@/components/ui/clean-table";
import { useInvoices } from "@/hooks/useInvoices";
import { useExportData } from "@/hooks/useExportData";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function FinanceInvoiceStatus() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { invoices, isLoading, updateStatus } = useInvoices();
  const { exportToPDF, exportToExcel, exportToCSV } = useExportData();

  const filteredInvoices = invoices?.filter((inv) => {
    const matchesSearch = inv.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
      (inv.project as any)?.name?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await updateStatus.mutateAsync({ id, status: status as any });
      toast.success(`Invoice ${status}`);
    } catch { toast.error("Failed to update status"); }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "draft": return "muted";
      case "pending_pm_review": return "warning";
      case "approved": return "info";
      case "sent": return "info";
      case "paid": return "success";
      default: return "muted";
    }
  };

  const stats = {
    total: invoices?.length || 0,
    draft: invoices?.filter((i) => i.status === "draft").length || 0,
    pending: invoices?.filter((i) => i.status === "pending_pm_review").length || 0,
    sent: invoices?.filter((i) => i.status === "sent").length || 0,
    paid: invoices?.filter((i) => i.status === "paid").length || 0,
    totalAmount: invoices?.reduce((acc, i) => acc + Number(i.amount), 0) || 0,
    paidAmount: invoices?.filter((i) => i.status === "paid").reduce((acc, i) => acc + Number(i.amount), 0) || 0,
  };

  const exportColumns = [
    { header: "Invoice #", key: "invoice_number", width: 15 },
    { header: "Project", key: "project_name", width: 25 },
    { header: "Client", key: "client_name", width: 25 },
    { header: "Amount", key: "amount", width: 15 },
    { header: "Status", key: "status", width: 15 },
    { header: "Created", key: "created_at", width: 15 },
  ];

  const exportData = (filteredInvoices || []).map((inv) => ({
    invoice_number: inv.invoice_number,
    project_name: (inv.project as any)?.name || "-",
    client_name: (inv.client as any)?.name || "-",
    amount: `$${Number(inv.amount).toLocaleString()}`,
    status: inv.status?.replace("_", " "),
    created_at: format(new Date(inv.created_at), "MMM d, yyyy"),
  }));

  const handleExport = (type: "pdf" | "excel" | "csv") => {
    const options = {
      title: "Invoice Status Report",
      filename: `invoices-${format(new Date(), "yyyy-MM-dd")}`,
      columns: exportColumns,
      data: exportData,
      subtitle: `Status: ${statusFilter === "all" ? "All" : statusFilter}`,
    };

    if (type === "pdf") exportToPDF(options);
    else if (type === "excel") exportToExcel(options);
    else exportToCSV(options);
    
    toast.success(`Exported to ${type.toUpperCase()}`);
  };

  const columns = [
    { key: "invoice_number", header: "Invoice #", render: (row: any) => <span className="font-mono font-medium">{row.invoice_number}</span> },
    { key: "project", header: "Project", render: (row: any) => (row.project as any)?.name || "-" },
    { key: "client", header: "Client", render: (row: any) => (row.client as any)?.name || "-" },
    { key: "amount", header: "Amount", render: (row: any) => <span className="font-medium">${Number(row.amount).toLocaleString()}</span> },
    { key: "created", header: "Created", render: (row: any) => format(new Date(row.created_at), "MMM d, yyyy") },
    { key: "status", header: "Status", render: (row: any) => <StatusBadge status={row.status?.replace("_", " ")} variant={getStatusVariant(row.status)} /> },
    { key: "actions", header: "Actions", render: (row: any) => (
      <div className="flex gap-1">
        {row.status === "draft" && <Button variant="ghost" size="sm" onClick={() => handleStatusChange(row.id, "pending_pm_review")}><Clock className="h-4 w-4 mr-1" />Submit</Button>}
        {row.status === "pending_pm_review" && <Button variant="ghost" size="sm" onClick={() => handleStatusChange(row.id, "approved")}><CheckCircle className="h-4 w-4 mr-1" />Approve</Button>}
        {row.status === "approved" && <Button variant="ghost" size="sm" onClick={() => handleStatusChange(row.id, "sent")}><Send className="h-4 w-4 mr-1" />Send</Button>}
        {row.status === "sent" && <Button variant="ghost" size="sm" onClick={() => handleStatusChange(row.id, "paid")}><DollarSign className="h-4 w-4 mr-1" />Paid</Button>}
      </div>
    )},
  ];

  if (isLoading) return <div className="space-y-6"><Skeleton className="h-10 w-64" /><Skeleton className="h-96 w-full" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><FileText className="h-5 w-5 text-primary" /></div>
          <div><h1 className="text-2xl font-bold">Invoice Status</h1><p className="text-sm text-muted-foreground">Track and manage invoice status</p></div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => handleExport("pdf")}>
              <FileText className="h-4 w-4 mr-2" />
              Export as PDF
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleExport("excel")}>
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Export as Excel
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => handleExport("csv")}>
              <Download className="h-4 w-4 mr-2" />
              Export as CSV
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{stats.total}</div><p className="text-sm text-muted-foreground">Total</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-muted-foreground">{stats.draft}</div><p className="text-sm text-muted-foreground">Draft</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-amber-500">{stats.pending}</div><p className="text-sm text-muted-foreground">Pending Review</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-blue-500">{stats.sent}</div><p className="text-sm text-muted-foreground">Sent</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-green-500">${stats.paidAmount.toLocaleString()}</div><p className="text-sm text-muted-foreground">Paid</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-4 pt-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search invoices..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="pending_pm_review">Pending Review</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <CleanTable columns={columns} data={filteredInvoices || []} searchable={false} />
    </div>
  );
}
