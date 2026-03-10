import { useState } from "react";
import { Star, Plus, Trash2, Loader2, Award, Calendar, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CleanTable, AvatarCell } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useStarsOfMonth } from "@/hooks/useStarsOfMonth";
import { useEmployees } from "@/hooks/useEmployees";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function HRStarsOfMonths() {
  const { toast } = useToast();
  const { stars, isLoading, awardStar, removeStar } = useStarsOfMonth();
  const { employees } = useEmployees();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    employee_id: "",
    month: new Date().toISOString().slice(0, 7), // YYYY-MM format
    reason: "",
  });

  const resetForm = () => {
    setFormData({
      employee_id: "",
      month: new Date().toISOString().slice(0, 7),
      reason: "",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.employee_id) {
      toast({ title: "Error", description: "Please select an employee", variant: "destructive" });
      return;
    }
    if (!formData.month) {
      toast({ title: "Error", description: "Please select a month", variant: "destructive" });
      return;
    }
    if (!formData.reason.trim()) {
      toast({ title: "Error", description: "Please provide a reason for the award", variant: "destructive" });
      return;
    }

    const employee = employees.find(e => e.id === formData.employee_id);
    if (!employee) {
      toast({ title: "Error", description: "Employee not found", variant: "destructive" });
      return;
    }

    try {
      await awardStar.mutateAsync({
        employee_id: formData.employee_id,
        month: formData.month,
        reason: formData.reason.trim(),
      });
      
      toast({ title: "Success", description: "Star of the Month awarded!" });
      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleRemove = async (id: string) => {
    try {
      await removeStar.mutateAsync(id);
      toast({ title: "Success", description: "Award removed" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const formatMonth = (month: string) => {
    const [year, m] = month.split("-");
    const date = new Date(parseInt(year), parseInt(m) - 1);
    return format(date, "MMMM yyyy");
  };

  const columns = [
    {
      key: "employee",
      header: "Employee",
      render: (item: any) => (
        <AvatarCell name={item.employee_name} subtitle={item.department?.toUpperCase()} />
      ),
    },
    {
      key: "month",
      header: "Month",
      render: (item: any) => (
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{formatMonth(item.month)}</span>
        </div>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      render: (item: any) => (
        <p className="text-sm text-muted-foreground line-clamp-2 max-w-xs">{item.reason}</p>
      ),
    },
    {
      key: "awarded_at",
      header: "Awarded On",
      render: (item: any) => (
        <span className="text-sm text-muted-foreground">
          {format(new Date(item.awarded_at), "MMM d, yyyy")}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (item: any) => (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm">
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Remove Award</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to remove this Star of the Month award?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => handleRemove(item.id)}>Remove</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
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

  const currentYear = new Date().getFullYear();
  const thisYearCount = stars.filter(s => s.month.startsWith(currentYear.toString())).length;
  const uniqueEmployees = new Set(stars.map(s => s.employee_id)).size;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Star className="h-8 w-8 text-primary fill-primary" />
            Stars of the Month
          </h1>
          <p className="text-muted-foreground">Recognize outstanding employees each month</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Award Star
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CleanStatCard label="Total Awards" value={stars.length} icon={<Award className="h-5 w-5" />} />
        <CleanStatCard label="This Year" value={thisYearCount} color="primary" icon={<Calendar className="h-5 w-5" />} />
        <CleanStatCard label="Unique Recipients" value={uniqueEmployees} color="success" icon={<Users className="h-5 w-5" />} />
      </div>

      <CleanTable
        data={stars}
        columns={columns}
        searchable
        searchKey="employee_name"
        searchPlaceholder="Search by employee name..."
        emptyMessage="No stars awarded yet"
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-primary fill-primary" />
              Award Star of the Month
            </DialogTitle>
            <DialogDescription>
              Recognize an outstanding employee for their exceptional work
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Employee <span className="text-destructive">*</span></Label>
              <Select value={formData.employee_id} onValueChange={(v) => setFormData({ ...formData, employee_id: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select employee..." />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} ({emp.department?.toUpperCase()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="month">Month <span className="text-destructive">*</span></Label>
              <Input
                id="month"
                type="month"
                value={formData.month}
                onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                max={new Date().toISOString().slice(0, 7)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Award <span className="text-destructive">*</span></Label>
              <Textarea
                id="reason"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="Describe why this employee deserves the award..."
                rows={4}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={awardStar.isPending}>
                {awardStar.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Award Star
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
