import { useState } from "react";
import { CalendarDays, Search, Filter, Pencil, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { CleanTable, AvatarCell } from "@/components/ui/clean-table";
import { useLeaveQuota, LeaveQuota as LeaveQuotaType, LEAVE_DEFAULTS } from "@/hooks/useLeaveQuota";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AccountsLeaveQuota() {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedQuota, setSelectedQuota] = useState<LeaveQuotaType | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { leaveQuotas, isLoading, stats, updateLeaveQuota, deleteLeaveQuota } = useLeaveQuota(selectedYear);

  const [formData, setFormData] = useState({
    employee_id: "",
    annual_leaves: LEAVE_DEFAULTS.annual_leaves,
    sick_leaves: LEAVE_DEFAULTS.sick_leaves,
    casual_leaves: LEAVE_DEFAULTS.casual_leaves,
    carry_forward: 0,
  });

  const filteredQuotas = leaveQuotas?.filter((q) => {
    const name = `${q.employee?.first_name} ${q.employee?.last_name}`.toLowerCase();
    const matchesSearch = name.includes(search.toLowerCase());
    const matchesDept = departmentFilter === "all" || q.employee?.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const handleEdit = async () => {
    if (!selectedQuota) return;

    try {
      await updateLeaveQuota.mutateAsync({
        id: selectedQuota.id,
        annual_leaves: formData.annual_leaves,
        sick_leaves: formData.sick_leaves,
        casual_leaves: formData.casual_leaves,
        carry_forward: formData.carry_forward,
      });
      toast.success("Leave quota updated successfully");
      setIsEditOpen(false);
      setSelectedQuota(null);
    } catch {
      toast.error("Failed to update leave quota");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      await deleteLeaveQuota.mutateAsync(deleteId);
      toast.success("Leave quota deleted successfully");
      setDeleteId(null);
    } catch {
      toast.error("Failed to delete leave quota");
    }
  };

  const openEdit = (quota: LeaveQuotaType) => {
    setSelectedQuota(quota);
    setFormData({
      employee_id: quota.employee_id,
      annual_leaves: quota.annual_leaves,
      sick_leaves: quota.sick_leaves,
      casual_leaves: quota.casual_leaves,
      carry_forward: quota.carry_forward,
    });
    setIsEditOpen(true);
  };

  const LeaveSummaryCell = ({
    total,
    used,
    carryForward = 0,
  }: {
    total: number;
    used: number;
    carryForward?: number;
  }) => {
    const available = total + carryForward;
    const remaining = Math.max(available - used, 0);

    return (
      <div className="space-y-0.5 text-sm">
        <div className="font-medium text-foreground">{remaining} remaining</div>
        <div className="text-xs text-muted-foreground">
          {used} used · {available} total
        </div>
      </div>
    );
  };

  const columns = [
    {
      key: "employee",
      header: "Employee",
      render: (row: LeaveQuotaType) => (
        <AvatarCell
          name={`${row.employee?.first_name} ${row.employee?.last_name}`}
          subtitle={row.employee?.department}
        />
      ),
    },
    {
      key: "sick",
      header: "Sick (7)",
      render: (row: LeaveQuotaType) => <LeaveSummaryCell total={row.sick_leaves} used={row.used_sick} />,
    },
    {
      key: "casual",
      header: "Casual (5)",
      render: (row: LeaveQuotaType) => <LeaveSummaryCell total={row.casual_leaves} used={row.used_casual} />,
    },
    {
      key: "annual",
      header: "Annual (5)",
      render: (row: LeaveQuotaType) => (
        <LeaveSummaryCell total={row.annual_leaves} used={row.used_annual} carryForward={row.carry_forward} />
      ),
    },
    {
      key: "encashable",
      header: "Encashable",
      render: () => <Badge variant="secondary" className="text-xs">Yes</Badge>,
    },
    {
      key: "carry_forward",
      header: "Carry Forward",
      render: () => <Badge variant="outline" className="text-xs">No</Badge>,
    },
    {
      key: "actions",
      header: "Actions",
      render: (row: LeaveQuotaType) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteId(row.id)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <CalendarDays className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Leave Quota Management</h1>
          <p className="text-sm text-muted-foreground">
            Default: 7 Sick · 5 Casual · 5 Annual — Encashable, No Carry Forward — {selectedYear}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.totalEmployees}</div>
            <p className="text-sm text-muted-foreground">Total Employees</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-foreground">{stats.totalSickUsed}</div>
            <p className="text-sm text-muted-foreground">Sick Used</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-foreground">{stats.totalCasualUsed}</div>
            <p className="text-sm text-muted-foreground">Casual Used</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-foreground">{stats.totalAnnualUsed}</div>
            <p className="text-sm text-muted-foreground">Annual Used</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-4 pt-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {[currentYear - 1, currentYear, currentYear + 1].map((year) => (
                <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              <SelectItem value="ops">Operations</SelectItem>
              <SelectItem value="hr">Human Resources</SelectItem>
              <SelectItem value="accounts">Accounts</SelectItem>
              <SelectItem value="finance">Finance</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <CleanTable columns={columns} data={filteredQuotas || []} searchable={false} />

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Edit Leave Quota — {selectedQuota?.employee?.first_name} {selectedQuota?.employee?.last_name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Sick Leaves</Label>
                <Input
                  type="number"
                  value={formData.sick_leaves}
                  onChange={(e) => setFormData({ ...formData, sick_leaves: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Casual Leaves</Label>
                <Input
                  type="number"
                  value={formData.casual_leaves}
                  onChange={(e) => setFormData({ ...formData, casual_leaves: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Annual Leaves</Label>
                <Input
                  type="number"
                  value={formData.annual_leaves}
                  onChange={(e) => setFormData({ ...formData, annual_leaves: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={updateLeaveQuota.isPending}>
              {updateLeaveQuota.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Leave Quota?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the leave quota for this employee. It will be re-created with defaults on next page load.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
