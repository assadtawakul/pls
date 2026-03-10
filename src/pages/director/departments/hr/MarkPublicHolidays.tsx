import { CalendarDays, Plus, Loader2, Trash2, Edit, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { usePublicHolidays } from "@/hooks/usePublicHolidays";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { CleanTable } from "@/components/ui/clean-table";
import { useAuth } from "@/contexts/AuthContext";
import { format, isPast, isFuture, isToday } from "date-fns";

export default function HRMarkPublicHolidays() {
  const { toast } = useToast();
  const { user } = useAuth();
  const { holidays, isLoading, createHoliday, updateHoliday, deleteHoliday } = usePublicHolidays();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    date: "",
    description: "",
    is_recurring: false,
  });

  const resetForm = () => {
    setFormData({ name: "", date: "", description: "", is_recurring: false });
    setEditingId(null);
  };

  const handleOpenDialog = (holiday?: typeof holidays[0]) => {
    if (holiday) {
      setEditingId(holiday.id);
      setFormData({
        name: holiday.name,
        date: holiday.date,
        description: holiday.description || "",
        is_recurring: holiday.is_recurring,
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast({ title: "Validation Error", description: "Holiday name is required", variant: "destructive" });
      return;
    }
    if (!formData.date) {
      toast({ title: "Validation Error", description: "Holiday date is required", variant: "destructive" });
      return;
    }

    try {
      const data = {
        name: formData.name,
        date: formData.date,
        description: formData.description || null,
        is_recurring: formData.is_recurring,
        created_by: user?.id || null,
      };

      if (editingId) {
        await updateHoliday.mutateAsync({ id: editingId, ...data });
        toast({ title: "Holiday Updated" });
      } else {
        await createHoliday.mutateAsync(data);
        toast({ title: "Holiday Created" });
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteHoliday.mutateAsync(id);
      toast({ title: "Holiday Deleted" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const columns = [
    {
      key: "name" as const,
      header: "Holiday",
      render: (holiday: typeof holidays[0]) => (
        <div className="flex items-center gap-2">
          <span className="font-medium">{holiday.name}</span>
          {holiday.is_recurring && (
            <RefreshCw className="h-3 w-3 text-muted-foreground" />
          )}
        </div>
      ),
    },
    {
      key: "date" as const,
      header: "Date",
      render: (holiday: typeof holidays[0]) => {
        const date = new Date(holiday.date);
        const isPastDate = isPast(date) && !isToday(date);
        const isTodayDate = isToday(date);
        return (
          <div className="flex items-center gap-2">
            <span className={isPastDate ? "text-muted-foreground" : ""}>
              {format(date, "MMMM d, yyyy")}
            </span>
            {isTodayDate && <Badge variant="default">Today</Badge>}
            {isPastDate && <Badge variant="outline">Past</Badge>}
          </div>
        );
      },
    },
    {
      key: "description" as const,
      header: "Description",
      render: (holiday: typeof holidays[0]) => (
        <span className="text-muted-foreground">{holiday.description || "-"}</span>
      ),
    },
    {
      key: "is_recurring" as const,
      header: "Type",
      render: (holiday: typeof holidays[0]) => (
        <Badge variant={holiday.is_recurring ? "secondary" : "outline"}>
          {holiday.is_recurring ? "Annual" : "One-time"}
        </Badge>
      ),
    },
    {
      key: "id" as const,
      header: "",
      render: (holiday: typeof holidays[0]) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(holiday)}>
            <Edit className="h-4 w-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Holiday</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete "{holiday.name}"?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleDelete(holiday.id)}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const upcomingCount = holidays.filter((h) => isFuture(new Date(h.date)) || isToday(new Date(h.date))).length;
  const recurringCount = holidays.filter((h) => h.is_recurring).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mark Public Holidays</h1>
          <p className="text-muted-foreground">Add and manage public holidays</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="h-4 w-4 mr-2" />
              Add Holiday
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Holiday" : "Add Holiday"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Name <span className="text-destructive">*</span></Label>
                <Input
                  placeholder="Holiday name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Date <span className="text-destructive">*</span></Label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  placeholder="Optional description..."
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.is_recurring}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_recurring: checked })}
                />
                <Label>Recurring annually</Label>
              </div>
              <Button
                onClick={handleSubmit}
                disabled={createHoliday.isPending || updateHoliday.isPending}
                className="w-full"
              >
                {(createHoliday.isPending || updateHoliday.isPending) && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {editingId ? "Update" : "Add"} Holiday
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <CleanStatCard label="Total Holidays" value={holidays.length} icon={<CalendarDays className="h-5 w-5" />} />
        <CleanStatCard label="Upcoming" value={upcomingCount} color="success" icon={<CalendarDays className="h-5 w-5" />} />
        <CleanStatCard label="Annual" value={recurringCount} color="primary" icon={<RefreshCw className="h-5 w-5" />} />
      </div>

      {/* Table */}
      <CleanTable data={holidays} columns={columns} searchable={true} searchKey="name" />
    </div>
  );
}
