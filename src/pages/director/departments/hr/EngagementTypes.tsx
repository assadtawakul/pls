import { useState } from "react";
import { Users, Plus, Edit, Trash2, Loader2, Briefcase, Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CleanTable, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

interface EngagementType {
  id: string;
  name: string;
  description: string;
  engagement_mode: "hybrid" | "onsite";
  is_active: boolean;
}

const ENGAGEMENT_MODES = [
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "Onsite" },
];

export default function HREngagementTypes() {
  const { toast } = useToast();
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    engagement_mode: "hybrid" as "hybrid" | "onsite",
    is_active: true,
  });

  const { data: engagementTypes = [], isLoading } = useQuery({
    queryKey: ["engagement-types", organization?.id],
    queryFn: async () => {
      const stored = localStorage.getItem(`engagement_types_${organization?.id}`);
      if (stored) return JSON.parse(stored) as EngagementType[];
      const defaults: EngagementType[] = [
        { id: "1", name: "Full-Time Hybrid", description: "Full-time with hybrid work arrangement", engagement_mode: "hybrid", is_active: true },
        { id: "2", name: "Full-Time Onsite", description: "Full-time onsite engagement", engagement_mode: "onsite", is_active: true },
        { id: "3", name: "Contract Hybrid", description: "Contract-based hybrid engagement", engagement_mode: "hybrid", is_active: true },
        { id: "4", name: "Contract Onsite", description: "Contract-based onsite engagement", engagement_mode: "onsite", is_active: true },
      ];
      return defaults;
    },
    enabled: !!organization?.id,
  });

  const saveTypes = (types: EngagementType[]) => {
    localStorage.setItem(`engagement_types_${organization?.id}`, JSON.stringify(types));
    queryClient.invalidateQueries({ queryKey: ["engagement-types"] });
  };

  const resetForm = () => {
    setFormData({ name: "", description: "", engagement_mode: "hybrid", is_active: true });
    setEditingId(null);
  };

  const handleOpenDialog = (type?: EngagementType) => {
    if (type) {
      setEditingId(type.id);
      setFormData({
        name: type.name,
        description: type.description,
        engagement_mode: type.engagement_mode,
        is_active: type.is_active,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast({ title: "Error", description: "Name is required", variant: "destructive" });
      return;
    }
    if (editingId) {
      const updated = engagementTypes.map(t => t.id === editingId ? { ...t, ...formData } : t);
      saveTypes(updated);
      toast({ title: "Success", description: "Engagement type updated" });
    } else {
      const newType: EngagementType = { id: crypto.randomUUID(), ...formData };
      saveTypes([...engagementTypes, newType]);
      toast({ title: "Success", description: "Engagement type created" });
    }
    setIsDialogOpen(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    saveTypes(engagementTypes.filter(t => t.id !== id));
    toast({ title: "Success", description: "Engagement type deleted" });
  };

  const columns = [
    {
      key: "name",
      header: "Name",
      render: (item: EngagementType) => (
        <div>
          <p className="font-medium text-foreground">{item.name}</p>
          <p className="text-xs text-muted-foreground">{item.description}</p>
        </div>
      ),
    },
    {
      key: "mode",
      header: "Engagement Mode",
      render: (item: EngagementType) => (
        <StatusBadge 
          status={item.engagement_mode === "hybrid" ? "Hybrid" : "Onsite"} 
          variant={item.engagement_mode === "hybrid" ? "info" : "success"} 
        />
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: EngagementType) => (
        <StatusBadge 
          status={item.is_active ? "Active" : "Inactive"} 
          variant={item.is_active ? "success" : "muted"} 
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item: EngagementType) => (
        <TooltipProvider>
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="sm" onClick={() => handleOpenDialog(item)}>
                <Edit className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Edit type</TooltipContent>
          </Tooltip>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm"><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </TooltipTrigger>
                <TooltipContent>Delete type</TooltipContent>
              </Tooltip>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Engagement Type</AlertDialogTitle>
                <AlertDialogDescription>Are you sure?</AlertDialogDescription>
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
    return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const hybridCount = engagementTypes.filter(t => t.engagement_mode === "hybrid").length;
  const onsiteCount = engagementTypes.filter(t => t.engagement_mode === "onsite").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Users className="h-8 w-8 text-primary" />
            Engagement Types
          </h1>
          <p className="text-muted-foreground">Manage engagement types for employees</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="gap-2"><Plus className="h-4 w-4" />Add Type</Button>
      </div>

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          Hybrid employees are not eligible for leave encashment. Onsite employees follow standard leave policies.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CleanStatCard label="Total Types" value={engagementTypes.length} icon={<Users className="h-5 w-5" />} />
        <CleanStatCard label="Hybrid" value={hybridCount} color="info" icon={<Briefcase className="h-5 w-5" />} />
        <CleanStatCard label="Onsite" value={onsiteCount} color="success" icon={<Briefcase className="h-5 w-5" />} />
      </div>

      <CleanTable data={engagementTypes} columns={columns} searchable searchKey="name" searchPlaceholder="Search engagement types..." emptyMessage="No engagement types defined" />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit" : "Create"} Engagement Type</DialogTitle>
            <DialogDescription>Define engagement type properties</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Name <span className="text-destructive">*</span></Label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., Full-Time Hybrid" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Describe this engagement type..." rows={3} />
            </div>
            <div className="space-y-2">
              <Label>Engagement Mode <span className="text-destructive">*</span></Label>
              <Select value={formData.engagement_mode} onValueChange={(v: any) => setFormData({ ...formData, engagement_mode: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ENGAGEMENT_MODES.map(m => (<SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Switch id="is_active" checked={formData.is_active} onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })} />
              <Label htmlFor="is_active">Active</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit">{editingId ? "Update" : "Create"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
