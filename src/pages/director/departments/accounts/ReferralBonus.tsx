import { useState } from "react";
import { DollarSign, Plus, Search, CheckCircle, XCircle, Clock, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { useReferralBonuses, ReferralBonus as ReferralBonusType } from "@/hooks/useReferralBonuses";
import { useEmployees } from "@/hooks/useEmployees";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function AccountsReferralBonus() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isAddOpen, setIsAddOpen] = useState(false);

  const { referralBonuses, isLoading, stats, createReferralBonus, updateStatus, deleteReferralBonus } = useReferralBonuses();
  const { employees } = useEmployees();

  const [formData, setFormData] = useState({
    referrer_id: "",
    referred_name: "",
    referred_email: "",
    referred_employee_id: "",
    bonus_amount: 5000,
    referral_date: new Date().toISOString().split("T")[0],
    notes: "",
  });

  const filteredBonuses = referralBonuses?.filter((r) => {
    const referrerName = `${r.referrer?.first_name} ${r.referrer?.last_name}`.toLowerCase();
    const referredName = r.referred_name.toLowerCase();
    const matchesSearch = referrerName.includes(search.toLowerCase()) || referredName.includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleAdd = async () => {
    if (!formData.referrer_id || !formData.referred_name) {
      toast.error("Please fill all required fields");
      return;
    }

    try {
      await createReferralBonus.mutateAsync({
        referrer_id: formData.referrer_id,
        referred_name: formData.referred_name,
        referred_email: formData.referred_email || undefined,
        referred_employee_id: formData.referred_employee_id || undefined,
        bonus_amount: formData.bonus_amount,
        referral_date: formData.referral_date,
        notes: formData.notes || undefined,
      });
      toast.success("Referral bonus created successfully");
      setIsAddOpen(false);
      setFormData({
        referrer_id: "",
        referred_name: "",
        referred_email: "",
        referred_employee_id: "",
        bonus_amount: 5000,
        referral_date: new Date().toISOString().split("T")[0],
        notes: "",
      });
    } catch (error) {
      toast.error("Failed to create referral bonus");
    }
  };

  const handleStatusChange = async (id: string, status: ReferralBonusType["status"]) => {
    try {
      await updateStatus.mutateAsync({ id, status });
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
      key: "referrer",
      header: "Referrer",
      render: (row: ReferralBonusType) => (
        <AvatarCell
          name={`${row.referrer?.first_name} ${row.referrer?.last_name}`}
          subtitle={row.referrer?.department}
        />
      ),
    },
    {
      key: "referred",
      header: "Referred Person",
      render: (row: ReferralBonusType) => (
        <div>
          <div className="font-medium">{row.referred_name}</div>
          {row.referred_email && (
            <div className="text-sm text-muted-foreground">{row.referred_email}</div>
          )}
        </div>
      ),
    },
    {
      key: "referral_date",
      header: "Referral Date",
      render: (row: ReferralBonusType) => format(new Date(row.referral_date), "MMM d, yyyy"),
    },
    {
      key: "amount",
      header: "Amount",
      render: (row: ReferralBonusType) => (
        <span className="font-medium">${Number(row.bonus_amount).toLocaleString()}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row: ReferralBonusType) => (
        <StatusBadge status={row.status} variant={getStatusVariant(row.status)} />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (row: ReferralBonusType) => (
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
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
            <DollarSign className="h-5 w-5 text-green-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Referral Bonus</h1>
            <p className="text-sm text-muted-foreground">Manage employee referral bonuses</p>
          </div>
        </div>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              New Referral
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Referral Bonus</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Referrer (Employee) *</Label>
                <Select value={formData.referrer_id} onValueChange={(v) => setFormData({ ...formData, referrer_id: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select referrer" />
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
                <Label>Referred Person Name *</Label>
                <Input
                  value={formData.referred_name}
                  onChange={(e) => setFormData({ ...formData, referred_name: e.target.value })}
                  placeholder="Name of the referred person"
                />
              </div>
              <div className="space-y-2">
                <Label>Referred Person Email</Label>
                <Input
                  type="email"
                  value={formData.referred_email}
                  onChange={(e) => setFormData({ ...formData, referred_email: e.target.value })}
                  placeholder="Email (optional)"
                />
              </div>
              <div className="space-y-2">
                <Label>Link to Hired Employee (Optional)</Label>
                <Select value={formData.referred_employee_id} onValueChange={(v) => setFormData({ ...formData, referred_employee_id: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select if hired" />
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
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Bonus Amount</Label>
                  <Input
                    type="number"
                    value={formData.bonus_amount}
                    onChange={(e) => setFormData({ ...formData, bonus_amount: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Referral Date</Label>
                  <Input
                    type="date"
                    value={formData.referral_date}
                    onChange={(e) => setFormData({ ...formData, referral_date: e.target.value })}
                  />
                </div>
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
              <Button onClick={handleAdd} disabled={createReferralBonus.isPending}>
                {createReferralBonus.isPending ? "Creating..." : "Create"}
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
              <Users className="h-5 w-5 text-primary" />
              <div>
                <div className="text-2xl font-bold">{stats.total}</div>
                <p className="text-sm text-muted-foreground">Total Referrals</p>
              </div>
            </div>
          </CardContent>
        </Card>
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
              <CheckCircle className="h-5 w-5 text-green-500" />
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
              <DollarSign className="h-5 w-5 text-green-500" />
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
              placeholder="Search referrer or referred..."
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
            <Users className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-medium">No referral bonuses</h3>
            <p className="text-sm text-muted-foreground">Create a new referral to get started</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
