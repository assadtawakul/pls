import { useState } from "react";
import { FolderKanban, Search, TrendingUp, DollarSign } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CleanTable, StatusBadge } from "@/components/ui/clean-table";
import { useProjects } from "@/hooks/useProjects";
import { useInvoices } from "@/hooks/useInvoices";
import { useProjectBillingTerms } from "@/hooks/useProjectBillingTerms";
import { Skeleton } from "@/components/ui/skeleton";

export default function FinanceManageProjects() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { projects, isLoading } = useProjects();
  const { invoices } = useInvoices();
  const { billingTerms } = useProjectBillingTerms();

  const getProjectRevenue = (projectId: string) => invoices?.filter((i) => i.project_id === projectId && i.status === "paid").reduce((acc, i) => acc + Number(i.amount), 0) || 0;
  const getProjectBilled = (projectId: string) => invoices?.filter((i) => i.project_id === projectId).reduce((acc, i) => acc + Number(i.amount), 0) || 0;
  const getProjectTerms = (projectId: string) => billingTerms?.find((bt) => bt.project_id === projectId);

  const filteredProjects = projects?.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalRevenue = invoices?.filter((i) => i.status === "paid").reduce((acc, i) => acc + Number(i.amount), 0) || 0;
  const totalBilled = invoices?.reduce((acc, i) => acc + Number(i.amount), 0) || 0;
  const totalOutstanding = totalBilled - totalRevenue;

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "active": return "success";
      case "planning": return "info";
      case "on_hold": return "warning";
      case "completed": return "muted";
      default: return "muted";
    }
  };

  const columns = [
    { key: "name", header: "Project", render: (row: any) => <div className="font-medium">{row.name}</div> },
    { key: "client", header: "Client", render: (row: any) => row.clients?.name || "-" },
    { key: "status", header: "Status", render: (row: any) => <StatusBadge status={row.status} variant={getStatusVariant(row.status)} /> },
    { key: "billing", header: "Billing Type", render: (row: any) => {
      const terms = getProjectTerms(row.id);
      return terms ? <Badge variant="outline" className="capitalize">{terms.billing_type}</Badge> : <Badge variant="secondary">-</Badge>;
    }},
    { key: "billed", header: "Total Billed", render: (row: any) => <span>${getProjectBilled(row.id).toLocaleString()}</span> },
    { key: "revenue", header: "Revenue", render: (row: any) => <span className="text-green-600 font-medium">${getProjectRevenue(row.id).toLocaleString()}</span> },
    { key: "progress", header: "Progress", render: (row: any) => (
      <div className="w-24"><Progress value={row.progress || 0} className="h-2" /></div>
    )},
  ];

  if (isLoading) return <div className="space-y-6"><Skeleton className="h-10 w-64" /><Skeleton className="h-96 w-full" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><FolderKanban className="h-5 w-5 text-primary" /></div>
        <div><h1 className="text-2xl font-bold">Manage Projects</h1><p className="text-sm text-muted-foreground">Finance view of project performance</p></div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{projects?.length || 0}</div><p className="text-sm text-muted-foreground">Total Projects</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">${totalBilled.toLocaleString()}</div><p className="text-sm text-muted-foreground">Total Billed</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-green-600">${totalRevenue.toLocaleString()}</div><p className="text-sm text-muted-foreground">Revenue (Paid)</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold text-amber-600">${totalOutstanding.toLocaleString()}</div><p className="text-sm text-muted-foreground">Outstanding</p></CardContent></Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-4 pt-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search projects..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="planning">Planning</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <CleanTable columns={columns} data={filteredProjects || []} searchable={false} />
    </div>
  );
}
