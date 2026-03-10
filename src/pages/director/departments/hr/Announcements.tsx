import { useState } from "react";
import { Megaphone, Plus, Edit, Trash2, Loader2, Calendar, AlertTriangle, Info, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { CleanTable, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useAnnouncements } from "@/hooks/useAnnouncements";
import { useToast } from "@/hooks/use-toast";
import { format, isPast, isFuture } from "date-fns";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const DEPARTMENTS = [
  { value: "all", label: "All Departments" },
  { value: "hr", label: "HR" },
  { value: "ops", label: "Operations" },
  { value: "finance", label: "Finance" },
  { value: "accounts", label: "Accounts" },
];

const PRIORITIES = [
  { value: "info", label: "Info", icon: Info },
  { value: "warning", label: "Warning", icon: AlertTriangle },
  { value: "critical", label: "Critical", icon: AlertCircle },
];

export default function HRAnnouncements() {
  const { toast } = useToast();
  const { announcements, isLoading, createAnnouncement, updateAnnouncement, deleteAnnouncement } = useAnnouncements();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    priority: "info" as "info" | "warning" | "critical",
    department: "all",
    publish_date: new Date().toISOString().split("T")[0],
    expiry_date: "",
    is_active: true,
  });

  const resetForm = () => {
    setFormData({
      title: "",
      content: "",
      priority: "info",
      department: "all",
      publish_date: new Date().toISOString().split("T")[0],
      expiry_date: "",
      is_active: true,
    });
    setEditingId(null);
  };

  const handleOpenDialog = (announcement?: any) => {
    if (announcement) {
      setEditingId(announcement.id);
      setFormData({
        title: announcement.title,
        content: announcement.content,
        priority: announcement.priority,
        department: announcement.department || "all",
        publish_date: announcement.publish_date.split("T")[0],
        expiry_date: announcement.expiry_date?.split("T")[0] || "",
        is_active: announcement.is_active,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.content.trim()) {
      toast({ title: "Error", description: "Title and content are required", variant: "destructive" });
      return;
    }

    try {
      const payload = {
        title: formData.title.trim(),
        content: formData.content.trim(),
        priority: formData.priority,
        department: formData.department === "all" ? null : formData.department,
        publish_date: formData.publish_date,
        expiry_date: formData.expiry_date || null,
        is_active: formData.is_active,
        created_by: null,
      };

      if (editingId) {
        await updateAnnouncement.mutateAsync({ id: editingId, ...payload });
        toast({ title: "Success", description: "Announcement updated" });
      } else {
        await createAnnouncement.mutateAsync(payload);
        toast({ title: "Success", description: "Announcement created" });
      }
      
      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAnnouncement.mutateAsync(id);
      toast({ title: "Success", description: "Announcement deleted" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const getStatus = (announcement: any) => {
    if (!announcement.is_active) return { label: "Inactive", variant: "muted" as const };
    if (announcement.expiry_date && isPast(new Date(announcement.expiry_date))) return { label: "Expired", variant: "destructive" as const };
    if (isFuture(new Date(announcement.publish_date))) return { label: "Scheduled", variant: "info" as const };
    return { label: "Active", variant: "success" as const };
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "critical": return { variant: "destructive" as const, label: "Critical" };
      case "warning": return { variant: "warning" as const, label: "Warning" };
      default: return { variant: "info" as const, label: "Info" };
    }
  };

  const columns = [
    {
      key: "title",
      header: "Title",
      render: (item: any) => (
        <div>
          <p className="font-medium text-foreground">{item.title}</p>
          <p className="text-xs text-muted-foreground line-clamp-1">{item.content}</p>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      render: (item: any) => {
        const { variant, label } = getPriorityBadge(item.priority);
        return <StatusBadge status={label} variant={variant} />;
      },
    },
    {
      key: "department",
      header: "Department",
      render: (item: any) => (
        <span className="text-sm">{item.department?.toUpperCase() || "All"}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: any) => {
        const { label, variant } = getStatus(item);
        return <StatusBadge status={label} variant={variant} />;
      },
    },
    {
      key: "publish_date",
      header: "Publish Date",
      render: (item: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(item.publish_date), "MMM d, yyyy")}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item: any) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => handleOpenDialog(item)}>
            <Edit className="h-4 w-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm">
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Announcement</AlertDialogTitle>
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

  const activeCount = announcements.filter(a => a.is_active && !isPast(new Date(a.expiry_date || "2099-12-31"))).length;
  const criticalCount = announcements.filter(a => a.priority === "critical" && a.is_active).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Megaphone className="h-8 w-8 text-primary" />
            Announcements
          </h1>
          <p className="text-muted-foreground">Create and manage organization announcements</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Announcement
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CleanStatCard label="Total Announcements" value={announcements.length} icon={<Megaphone className="h-5 w-5" />} />
        <CleanStatCard label="Active" value={activeCount} color="success" icon={<Info className="h-5 w-5" />} />
        <CleanStatCard label="Critical" value={criticalCount} color="destructive" icon={<AlertCircle className="h-5 w-5" />} />
      </div>

      <CleanTable
        data={announcements}
        columns={columns}
        searchable
        searchKey="title"
        searchPlaceholder="Search announcements..."
        emptyMessage="No announcements yet"
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit" : "Create"} Announcement</DialogTitle>
            <DialogDescription>
              {editingId ? "Update announcement details" : "Create a new announcement for your organization"}
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title <span className="text-destructive">*</span></Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Enter announcement title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="content">Content <span className="text-destructive">*</span></Label>
              <Textarea
                id="content"
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Enter announcement content"
                rows={4}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select value={formData.priority} onValueChange={(v: any) => setFormData({ ...formData, priority: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Department</Label>
                <Select value={formData.department} onValueChange={(v) => setFormData({ ...formData, department: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((d) => (
                      <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="publish_date">Publish Date</Label>
                <Input
                  id="publish_date"
                  type="date"
                  value={formData.publish_date}
                  onChange={(e) => setFormData({ ...formData, publish_date: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expiry_date">Expiry Date (Optional)</Label>
                <Input
                  id="expiry_date"
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                />
              </div>
            </div>

            {!editingId ? null : (
              <div className="flex items-center gap-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active">Active</Label>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={createAnnouncement.isPending || updateAnnouncement.isPending}>
                {(createAnnouncement.isPending || updateAnnouncement.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingId ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
