import { useState } from "react";
import { Receipt, Plus, FileText, DollarSign } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CleanTable } from "@/components/ui/clean-table";
import { useProjects } from "@/hooks/useProjects";
import { useInvoices } from "@/hooks/useInvoices";
import { useProjectBillingTerms } from "@/hooks/useProjectBillingTerms";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function FinanceInvoiceProjects() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any>(null);

  const { projects, isLoading: projLoading } = useProjects();
  const { invoices, createInvoice } = useInvoices();
  const { billingTerms } = useProjectBillingTerms();

  const [formData, setFormData] = useState({
    invoice_number: "",
    amount: 0,
    hours_billed: 0,
    billing_period_start: "",
    billing_period_end: "",
    notes: "",
  });

  const activeProjects = projects?.filter((p) => p.status === "active");

  const openCreateInvoice = (project: any) => {
    const terms = billingTerms?.find((bt) => bt.project_id === project.id);
    setSelectedProject(project);
    setFormData({
      invoice_number: `INV-${Date.now().toString().slice(-6)}`,
      amount: terms?.billing_type === "fixed" ? (terms.fixed_amount || 0) : 0,
      hours_billed: 0,
      billing_period_start: new Date().toISOString().split("T")[0],
      billing_period_end: new Date().toISOString().split("T")[0],
      notes: "",
    });
    setIsCreateOpen(true);
  };

  const handleCreate = async () => {
    if (!selectedProject) return;
    try {
      await createInvoice.mutateAsync({
        project_id: selectedProject.id,
        client_id: selectedProject.client_id,
        invoice_number: formData.invoice_number,
        amount: formData.amount,
        hours_billed: formData.hours_billed || undefined,
        billing_period_start: formData.billing_period_start || undefined,
        billing_period_end: formData.billing_period_end || undefined,
        notes: formData.notes || undefined,
      });
      toast.success("Invoice created");
      setIsCreateOpen(false);
    } catch { toast.error("Failed to create invoice"); }
  };

  const getProjectInvoiceCount = (projectId: string) => invoices?.filter((i) => i.project_id === projectId).length || 0;
  const getProjectTotalBilled = (projectId: string) => invoices?.filter((i) => i.project_id === projectId).reduce((acc, i) => acc + Number(i.amount), 0) || 0;
  const getBillingTerms = (projectId: string) => billingTerms?.find((bt) => bt.project_id === projectId);

  const columns = [
    { key: "name", header: "Project", render: (row: any) => <div className="font-medium">{row.name}</div> },
    { key: "client", header: "Client", render: (row: any) => row.clients?.name || "-" },
    { key: "billing", header: "Billing", render: (row: any) => {
      const terms = getBillingTerms(row.id);
      return terms ? <Badge variant="outline" className="capitalize">{terms.billing_type}</Badge> : <Badge variant="secondary">Not Set</Badge>;
    }},
    { key: "invoices", header: "Invoices", render: (row: any) => getProjectInvoiceCount(row.id) },
    { key: "billed", header: "Total Billed", render: (row: any) => <span className="font-medium">${getProjectTotalBilled(row.id).toLocaleString()}</span> },
    { key: "actions", header: "Actions", render: (row: any) => (
      <Button size="sm" onClick={() => openCreateInvoice(row)} disabled={!row.client_id}>
        <FileText className="h-4 w-4 mr-1" />Generate Invoice
      </Button>
    )},
  ];

  if (projLoading) return <div className="space-y-6"><Skeleton className="h-10 w-64" /><Skeleton className="h-96 w-full" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><Receipt className="h-5 w-5 text-primary" /></div>
        <div><h1 className="text-2xl font-bold">Invoice Projects</h1><p className="text-sm text-muted-foreground">Generate invoices from active projects</p></div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{activeProjects?.length || 0}</div><p className="text-sm text-muted-foreground">Active Projects</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">{invoices?.length || 0}</div><p className="text-sm text-muted-foreground">Total Invoices</p></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-2xl font-bold">${invoices?.reduce((acc, i) => acc + Number(i.amount), 0).toLocaleString() || 0}</div><p className="text-sm text-muted-foreground">Total Billed</p></CardContent></Card>
      </div>

      <CleanTable columns={columns} data={activeProjects || []} searchable />

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Invoice for {selectedProject?.name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Invoice Number</Label><Input value={formData.invoice_number} onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })} /></div>
              <div className="space-y-2"><Label>Amount ($)</Label><Input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Hours Billed</Label><Input type="number" value={formData.hours_billed} onChange={(e) => setFormData({ ...formData, hours_billed: parseFloat(e.target.value) || 0 })} /></div>
              <div className="space-y-2"><Label>Period Start</Label><Input type="date" value={formData.billing_period_start} onChange={(e) => setFormData({ ...formData, billing_period_start: e.target.value })} /></div>
            </div>
            <div className="space-y-2"><Label>Period End</Label><Input type="date" value={formData.billing_period_end} onChange={(e) => setFormData({ ...formData, billing_period_end: e.target.value })} /></div>
            <div className="space-y-2"><Label>Notes</Label><Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button><Button onClick={handleCreate} disabled={createInvoice.isPending}>Create Invoice</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
