import { useState } from "react";
import { Gavel, Plus, Edit, Trash2, Loader2, AlertTriangle, Clock } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CleanTable, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { usePenalties, PENALTY_TYPES } from "@/hooks/usePenalties";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const LATE_THRESHOLDS = [
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "45", label: "45 minutes" },
  { value: "60", label: "60 minutes" },
  { value: "90", label: "90 minutes" },
];

export default function HRSetPenalties() {
  const { toast } = useToast();
  const { penalties, isLoading, createPenalty, updatePenalty, deletePenalty } = usePenalties();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    penalty_type: "attendance",
    deduction_amount: "",
    deduction_percentage: "",
    late_threshold_minutes: "",
    applies_to: "all",
    is_active: true,
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      penalty_type: "attendance",
      deduction_amount: "",
      deduction_percentage: "",
      late_threshold_minutes: "",
      applies_to: "all",
      is_active: true,
    });
    setEditingId(null);
  };

  const handleOpenDialog = (penalty?: any) => {
    if (penalty) {
      setEditingId(penalty.id);
      setFormData({
        name: penalty.name,
        description: penalty.description,
        penalty_type: penalty.penalty_type,
        deduction_amount: penalty.deduction_amount?.toString() || "",
        deduction_percentage: penalty.deduction_percentage?.toString() || "",
        late_threshold_minutes: penalty.late_threshold_minutes?.toString() || "",
        applies_to: penalty.applies_to || "all",
        is_active: penalty.is_active,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({ title: "Error", description: "Penalty name is required", variant: "destructive" });
      return;
    }
    if (!formData.penalty_type) {
      toast({ title: "Error", description: "Penalty type is required", variant: "destructive" });
      return;
    }
    if (!formData.deduction_amount && !formData.deduction_percentage) {
      toast({ title: "Error", description: "Either deduction amount or percentage is required", variant: "destructive" });
      return;
    }

    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        penalty_type: formData.penalty_type,
        deduction_amount: formData.deduction_amount ? parseFloat(formData.deduction_amount) : null,
        deduction_percentage: formData.deduction_percentage ? parseFloat(formData.deduction_percentage) : null,
        late_threshold_minutes: formData.late_threshold_minutes ? parseInt(formData.late_threshold_minutes) : null,
        applies_to: formData.applies_to,
        is_active: formData.is_active,
      };

      if (editingId) {
        await updatePenalty.mutateAsync({ id: editingId, ...payload });
        toast({ title: "Success", description: "Penalty updated" });
      } else {
        await createPenalty.mutateAsync(payload);
        toast({ title: "Success", description: "Penalty created" });
      }
      
      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePenalty.mutateAsync(id);
      toast({ title: "Success", description: "Penalty deleted" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleToggleActive = async (id: string, currentValue: boolean) => {
    try {
      await updatePenalty.mutateAsync({ id, is_active: !currentValue });
      toast({ title: "Success", description: `Penalty ${!currentValue ? "activated" : "deactivated"}` });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const columns = [
    {
      key: "name",
      header: "Penalty Name",
      render: (item: any) => (
        <div>
          <p className="font-medium text-foreground">{item.name}</p>
          <p className="text-xs text-muted-foreground line-clamp-1">{item.description}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (item: any) => (
        <StatusBadge 
          status={PENALTY_TYPES.find(t => t.value === item.penalty_type)?.label || item.penalty_type} 
          variant="info" 
        />
      ),
    },
    {
      key: "threshold",
      header: "Late Threshold",
      render: (item: any) => (
        <div className="flex items-center gap-1 text-sm">
          {item.late_threshold_minutes ? (
            <>
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              {item.late_threshold_minutes} mins
            </>
          ) : (
            <span className="text-muted-foreground">-</span>
          )}
        </div>
      ),
    },
    {
      key: "deduction",
      header: "Deduction",
      render: (item: any) => (
        <div className="flex items-center gap-2">
          {item.deduction_amount ? (
            <span className="font-medium">
              PKR {item.deduction_amount.toLocaleString()}
            </span>
          ) : item.deduction_percentage ? (
            <span className="font-medium">
              {item.deduction_percentage}%
            </span>
          ) : (
            <span className="text-muted-foreground">-</span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Active",
      render: (item: any) => (
        <Switch
          checked={item.is_active}
          onCheckedChange={() => handleToggleActive(item.id, item.is_active)}
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item: any) => (
        <TooltipProvider>
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="sm" onClick={() => handleOpenDialog(item)}>
                <Edit className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Edit penalty</TooltipContent>
          </Tooltip>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Delete penalty</TooltipContent>
              </Tooltip>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Penalty</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleDelete(item.id)}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        </TooltipProvider>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const activeCount = penalties.filter(p => p.is_active).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Gavel className="h-8 w-8 text-primary" />
            Set Penalties
          </h1>
          <p className="text-muted-foreground">Configure and manage employee penalties (PKR)</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Penalty
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CleanStatCard label="Total Penalties" value={penalties.length} icon={<Gavel className="h-5 w-5" />} />
        <CleanStatCard label="Active" value={activeCount} color="warning" icon={<AlertTriangle className="h-5 w-5" />} />
        <CleanStatCard label="Inactive" value={penalties.length - activeCount} color="muted" />
      </div>

      <CleanTable
        data={penalties}
        columns={columns}
        searchable
        searchKey="name"
        searchPlaceholder="Search penalties..."
        emptyMessage="No penalties configured"
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit" : "Create"} Penalty</DialogTitle>
            <DialogDescription>
              {editingId ? "Update penalty configuration" : "Define a new penalty rule"}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Penalty Name <span className="text-destructive">*</span></Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Late Arrival (30 mins)"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe when this penalty applies..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Penalty Type <span className="text-destructive">*</span></Label>
                <Select value={formData.penalty_type} onValueChange={(v) => setFormData({ ...formData, penalty_type: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PENALTY_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Late Threshold</Label>
                <Select 
                  value={formData.late_threshold_minutes || "none"} 
                  onValueChange={(v) => setFormData({ ...formData, late_threshold_minutes: v === "none" ? "" : v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select threshold" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Not applicable</SelectItem>
                    {LATE_THRESHOLDS.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="deduction_amount">Fixed Amount (PKR)</Label>
                <Input
                  id="deduction_amount"
                  type="number"
                  step="1"
                  value={formData.deduction_amount}
                  onChange={(e) => setFormData({ ...formData, deduction_amount: e.target.value, deduction_percentage: "" })}
                  placeholder="0"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="deduction_percentage">Percentage (%)</Label>
                <Input
                  id="deduction_percentage"
                  type="number"
                  step="0.1"
                  value={formData.deduction_percentage}
                  onChange={(e) => setFormData({ ...formData, deduction_percentage: e.target.value, deduction_amount: "" })}
                  placeholder="0.0"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createPenalty.isPending || updatePenalty.isPending}>
                {(createPenalty.isPending || updatePenalty.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingId ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
