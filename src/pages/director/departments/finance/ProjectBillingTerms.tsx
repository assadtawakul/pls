import { useState } from "react";
import { FileCheck, Plus, Pencil, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { CleanTable } from "@/components/ui/clean-table";
import { useProjectBillingTerms, ProjectBillingTerm } from "@/hooks/useProjectBillingTerms";
import { useProjects } from "@/hooks/useProjects";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function FinanceProjectBillingTerms() {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState<ProjectBillingTerm | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { billingTerms, isLoading, createBillingTerms, updateBillingTerms, deleteBillingTerms } = useProjectBillingTerms();
  const { projects } = useProjects();

  const projectsWithoutTerms = projects?.filter((p) => !billingTerms?.some((bt) => bt.project_id === p.id));

  const [formData, setFormData] = useState({
    project_id: "",
    billing_type: "hourly" as "hourly" | "fixed" | "milestone",
    hourly_rate: 100,
    fixed_amount: 0,
    currency: "USD",
    payment_terms: "net_30" as "net_15" | "net_30" | "net_45" | "net_60" | "immediate",
  });

  const handleAdd = async () => {
    if (!formData.project_id) { toast.error("Select a project"); return; }
    try {
      await createBillingTerms.mutateAsync(formData);
      toast.success("Billing terms created");
      setIsAddOpen(false);
      setFormData({ project_id: "", billing_type: "hourly", hourly_rate: 100, fixed_amount: 0, currency: "USD", payment_terms: "net_30" });
    } catch { toast.error("Failed to create"); }
  };

  const handleEdit = async () => {
    if (!selectedTerm) return;
    try {
      await updateBillingTerms.mutateAsync({ id: selectedTerm.id, ...formData });
      toast.success("Billing terms updated");
      setIsEditOpen(false);
    } catch { toast.error("Failed to update"); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try { await deleteBillingTerms.mutateAsync(deleteId); toast.success("Deleted"); setDeleteId(null); }
    catch { toast.error("Failed to delete"); }
  };

  const openEdit = (term: ProjectBillingTerm) => {
    setSelectedTerm(term);
    setFormData({
      project_id: term.project_id,
      billing_type: term.billing_type,
      hourly_rate: term.hourly_rate || 0,
      fixed_amount: term.fixed_amount || 0,
      currency: term.currency,
      payment_terms: term.payment_terms,
    });
    setIsEditOpen(true);
  };

  const columns = [
    { key: "project", header: "Project", render: (row: ProjectBillingTerm) => <div className="font-medium">{row.project?.name}</div> },
    { key: "client", header: "Client", render: (row: ProjectBillingTerm) => row.project?.client?.name || "-" },
    { key: "billing_type", header: "Billing Type", render: (row: ProjectBillingTerm) => <Badge variant="outline" className="capitalize">{row.billing_type}</Badge> },
    { key: "rate", header: "Rate", render: (row: ProjectBillingTerm) => row.billing_type === "hourly" ? `$${row.hourly_rate}/hr` : row.billing_type === "fixed" ? `$${row.fixed_amount}` : "Milestone" },
    { key: "payment_terms", header: "Payment Terms", render: (row: ProjectBillingTerm) => <Badge variant="secondary">{row.payment_terms.replace("_", " ").toUpperCase()}</Badge> },
    { key: "actions", header: "Actions", render: (row: ProjectBillingTerm) => (
      <div className="flex gap-2">
        <Button variant="ghost" size="icon" onClick={() => openEdit(row)}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" onClick={() => setDeleteId(row.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    )},
  ];

  if (isLoading) return <div className="space-y-6"><Skeleton className="h-10 w-64" /><Skeleton className="h-96 w-full" /></div>;

  const FormFields = () => (
    <div className="space-y-4">
      {!selectedTerm && (
        <div className="space-y-2">
          <Label>Project</Label>
          <Select value={formData.project_id} onValueChange={(v) => setFormData({ ...formData, project_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
            <SelectContent>{projectsWithoutTerms?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Billing Type</Label>
          <Select value={formData.billing_type} onValueChange={(v: any) => setFormData({ ...formData, billing_type: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="hourly">Hourly</SelectItem>
              <SelectItem value="fixed">Fixed</SelectItem>
              <SelectItem value="milestone">Milestone</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Payment Terms</Label>
          <Select value={formData.payment_terms} onValueChange={(v: any) => setFormData({ ...formData, payment_terms: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="immediate">Immediate</SelectItem>
              <SelectItem value="net_15">Net 15</SelectItem>
              <SelectItem value="net_30">Net 30</SelectItem>
              <SelectItem value="net_45">Net 45</SelectItem>
              <SelectItem value="net_60">Net 60</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {formData.billing_type === "hourly" && (
        <div className="space-y-2"><Label>Hourly Rate ($)</Label><Input type="number" value={formData.hourly_rate} onChange={(e) => setFormData({ ...formData, hourly_rate: parseFloat(e.target.value) || 0 })} /></div>
      )}
      {formData.billing_type === "fixed" && (
        <div className="space-y-2"><Label>Fixed Amount ($)</Label><Input type="number" value={formData.fixed_amount} onChange={(e) => setFormData({ ...formData, fixed_amount: parseFloat(e.target.value) || 0 })} /></div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><FileCheck className="h-5 w-5 text-primary" /></div>
          <div><h1 className="text-2xl font-bold">Project Billing Terms</h1><p className="text-sm text-muted-foreground">Configure billing for projects</p></div>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild><Button disabled={!projectsWithoutTerms?.length}><Plus className="h-4 w-4 mr-2" />Add Billing Terms</Button></DialogTrigger>
          <DialogContent><DialogHeader><DialogTitle>Add Billing Terms</DialogTitle></DialogHeader><FormFields /><DialogFooter><Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button><Button onClick={handleAdd} disabled={createBillingTerms.isPending}>Create</Button></DialogFooter></DialogContent>
        </Dialog>
      </div>
      <CleanTable columns={columns} data={billingTerms || []} searchable />
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}><DialogContent><DialogHeader><DialogTitle>Edit Billing Terms</DialogTitle></DialogHeader><FormFields /><DialogFooter><Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button><Button onClick={handleEdit} disabled={updateBillingTerms.isPending}>Save</Button></DialogFooter></DialogContent></Dialog>
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete?</AlertDialogTitle><AlertDialogDescription>This will permanently delete these billing terms.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  );
}
