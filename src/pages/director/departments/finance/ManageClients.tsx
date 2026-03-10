import { useState } from "react";
import { Users, Search, DollarSign, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CleanTable, StatusBadge } from "@/components/ui/clean-table";
import { useClients } from "@/hooks/useClients";
import { useInvoices } from "@/hooks/useInvoices";
import { useProjects } from "@/hooks/useProjects";
import { Skeleton } from "@/components/ui/skeleton";

export default function FinanceManageClients() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { clients, isLoading } = useClients();
  const { invoices } = useInvoices();
  const { projects } = useProjects();

  const getClientTotalBilled = (clientId: string) => invoices?.filter((i) => i.client_id === clientId).reduce((acc, i) => acc + Number(i.amount), 0) || 0;
  const getClientPaid = (clientId: string) => invoices?.filter((i) => i.client_id === clientId && i.status === "paid").reduce((acc, i) => acc + Number(i.amount), 0) || 0;
  const getClientOutstanding = (clientId: string) => getClientTotalBilled(clientId) - getClientPaid(clientId);
  const getClientProjectCount = (clientId: string) => projects?.filter((p) => p.client_id === clientId).length || 0;
  const getClientInvoiceCount = (clientId: string) => invoices?.filter((i) => i.client_id === clientId).length || 0;

  const filteredClients = clients?.filter((c) => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.company?.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalBilled = invoices?.reduce((acc, i) => acc + Number(i.amount), 0) || 0;
  const totalPaid = invoices?.filter((i) => i.status === "paid").reduce((acc, i) => acc + Number(i.amount), 0) || 0;
  const totalOutstanding = totalBilled - totalPaid;

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "active": return "success";
      case "inactive": return "muted";
      case "prospect": return "info";
      default: return "muted";
    }
  };

  const columns = [
    { key: "name", header: "Client", render: (row: any) => (
      <div><div className="font-medium">{row.name}</div>{row.company && <div className="text-sm text-muted-foreground">{row.company}</div>}</div>
    )},
    { key: "status", header: "Status", render: (row: any) => <StatusBadge status={row.status} variant={getStatusVariant(row.status)} /> },
    { key: "projects", header: "Projects", render: (row: any) => getClientProjectCount(row.id) },
    { key: "invoices", header: "Invoices", render: (row: any) => getClientInvoiceCount(row.id) },
    { key: "billed", header: "Total Billed", render: (row: any) => <span>${getClientTotalBilled(row.id).toLocaleString()}</span> },
    { key: "paid", header: "Paid", render: (row: any) => <span className="text-green-600">${getClientPaid(row.id).toLocaleString()}</span> },
    { key: "outstanding", header: "Outstanding", render: (row: any) => {
      const outstanding = getClientOutstanding(row.id);
      return <span className={outstanding > 0 ? "text-amber-600 font-medium" : ""}>${outstanding.toLocaleString()}</span>;
    }},
  ];

  if (isLoading) return <div className="space-y-6"><Skeleton className="h-10 w-64" /><Skeleton className="h-96 w-full" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><Users className="h-5 w-5 text-primary" /></div>
        <div><h1 className="text-2xl font-bold">Manage Clients</h1><p className="text-sm text-muted-foreground">Finance view of client accounts</p></div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{clients?.length || 0}</div><p className="text-sm text-muted-foreground">Total Clients</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">${totalBilled.toLocaleString()}</div><p className="text-sm text-muted-foreground">Total Billed</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-green-600">${totalPaid.toLocaleString()}</div><p className="text-sm text-muted-foreground">Total Received</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-amber-600">${totalOutstanding.toLocaleString()}</div><p className="text-sm text-muted-foreground">Outstanding</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-4 pt-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search clients..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="prospect">Prospect</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <CleanTable columns={columns} data={filteredClients || []} searchable={false} />
    </div>
  );
}
