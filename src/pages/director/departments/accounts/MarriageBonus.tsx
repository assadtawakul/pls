import { useState } from "react";
import { Heart, Plus, Search, CheckCircle, XCircle, Clock, DollarSign } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { useMarriageBonuses, MarriageBonus as MarriageBonusType } from "@/hooks/useMarriageBonuses";
import { useEmployees } from "@/hooks/useEmployees";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function AccountsMarriageBonus() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const { user } = useAuth();
  const { marriageBonuses, isLoading, stats, createMarriageBonus, updateStatus, deleteMarriageBonus } = useMarriageBonuses();
  const { employees } = useEmployees();

  const [formData, setFormData] = useState({
    employee_id: "",
    marriage_date: "",
    bonus_amount: 10000,
    notes: "",
  });

  const filteredBonuses = marriageBonuses?.filter((m) => {
    const name = `${m.employee?.first_name} ${m.employee?.last_name}`.toLowerCase();
    const matchesSearch = name.includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleAdd = async () => {
    if (!formData.employee_id || !formData.marriage_date) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      await createMarriageBonus.mutateAsync({
        employee_id: formData.employee_id,
        marriage_date: formData.marriage_date,
        bonus_amount: formData.bonus_amount,
        notes: formData.notes || undefined,
      });
      toast.success("Marriage bonus claim created successfully");
      setIsAddOpen(false);
      setFormData({ employee_id: "", marriage_date: "", bonus_amount: 10000, notes: "" });
    } catch (error) {
      toast.error("Failed to create marriage bonus claim");
    }
  };

  const handleStatusChange = async (id: string, status: MarriageBonusType["status"]) => {
    try {
      await updateStatus.mutateAsync({
        id,
        status,
        approved_by: user?.id,
      });
      toast.success(`Bonus ${status}`);
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "pending": return "warning";
      case "approved": return "info";
      case "paid": return "success";
      case "rejected": return "destructive";
      default: return "muted";
    }
  };

  const columns = [
    {
      key: "employee",
      header: "Employee",
      render: (row: MarriageBonusType) => (
        <AvatarCell
          name={`${row.employee?.first_name} ${row.employee?.last_name}`}
          subtitle={row.employee?.department}
        />
      ),
    },
    {
      key: "marriage_date",
      header: "Marriage Date",
      render: (row: MarriageBonusType) => format(new Date(row.marriage_date), "MMM d, yyyy"),
    },
    {
      key: "claim_date",
      header: "Claim Date",
      render: (row: MarriageBonusType) => format(new Date(row.claim_date), "MMM d, yyyy"),
    },
    {
      key: "amount",
      header: "Amount",
      render: (row: MarriageBonusType) => (
        <span className="font-medium">${Number(row.bonus_amount).toLocaleString()}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row: MarriageBonusType) => (
        <StatusBadge status={row.status} variant={getStatusVariant(row.status)} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (row: MarriageBonusType) => (
        <div className="flex gap-2">
          {row.status === "pending" && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleStatusChange(row.id, "approved")}
                className="text-green-600 hover:text-green-700"
              >
                <CheckCircle className="h-4 w-4 mr-1" />
                Approve
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleStatusChange(row.id, "rejected")}
                className="text-destructive hover:text-destructive"
              >
                <XCircle className="h-4 w-4 mr-1" />
                Reject
              </Button>
            </>
          )}
          {row.status === "approved" && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleStatusChange(row.id, "paid")}
              className="text-blue-600 hover:text-blue-700"
            >
              <DollarSign className="h-4 w-4 mr-1" />
              Mark Paid
            </Button>
          )}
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-500/10">
            <Heart className="h-5 w-5 text-pink-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Marriage Bonus</h1>
            <p className="text-sm text-muted-foreground">Process marriage bonus claims for employees</p>
          </div>
        </div>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Claim
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Marriage Bonus Claim</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Employee *</Label>
                <Select value={formData.employee_id} onValueChange={(v) => setFormData({ ...formData, employee_id: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees?.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Marriage Date *</Label>
                <Input
                  type="date"
                  value={formData.marriage_date}
                  onChange={(e) => setFormData({ ...formData, marriage_date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Bonus Amount</Label>
                <Input
                  type="number"
                  value={formData.bonus_amount}
                  onChange={(e) => setFormData({ ...formData, bonus_amount: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Optional notes..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
              <Button onClick={handleAdd} disabled={createMarriageBonus.isPending}>
                {createMarriageBonus.isPending ? "Creating..." : "Create Claim"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-amber-500" />
              <div>
                <div className="text-2xl font-bold">{stats.pending}</div>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-blue-500" />
              <div>
                <div className="text-2xl font-bold">{stats.approved}</div>
                <p className="text-sm text-muted-foreground">Approved</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-green-500" />
              <div>
                <div className="text-2xl font-bold">{stats.paid}</div>
                <p className="text-sm text-muted-foreground">Paid</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-pink-500" />
              <div>
                <div className="text-2xl font-bold">${stats.paidAmount.toLocaleString()}</div>
                <p className="text-sm text-muted-foreground">Total Paid</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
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
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Table */}
      <CleanTable columns={columns} data={filteredBonuses || []} searchable={false} />

      {filteredBonuses?.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Heart className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-medium">No marriage bonus claims</h3>
            <p className="text-sm text-muted-foreground">Create a new claim to get started</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
