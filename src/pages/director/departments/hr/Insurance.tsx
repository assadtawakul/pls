import { useState, useEffect } from "react";
import { Heart, Loader2, Shield, Users } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CleanTable, AvatarCell, StatusBadge } from "@/components/ui/clean-table";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useEmployees } from "@/hooks/useEmployees";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const INSURANCE_STATUSES = [
  { value: "not_eligible", label: "Not Eligible" },
  { value: "eligible", label: "Eligible" },
  { value: "applied", label: "Applied" },
  { value: "confirmed", label: "Confirmed" },
  { value: "to_cancel", label: "To Cancel" },
  { value: "canceled", label: "Canceled" },
  { value: "to_update", label: "To Update" },
];

const getStatusVariant = (status: string) => {
  switch (status) {
    case "confirmed": return "success";
    case "eligible":
    case "applied": return "info";
    case "to_cancel":
    case "to_update": return "warning";
    case "canceled": return "destructive";
    default: return "muted";
  }
};

export default function HRInsurance() {
  const { toast } = useToast();
  const { employees, isLoading } = useEmployees();
  const queryClient = useQueryClient();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [perksData, setPerksData] = useState<Record<string, string>>({});
  const [perksLoading, setPerksLoading] = useState(true);

  // Only show active employees
  const activeEmployees = employees.filter(e => e.status === "active");

  useEffect(() => {
    const fetchPerks = async () => {
      setPerksLoading(true);
      try {
        const { data } = await supabase.from("employee_perks").select("employee_id, insurance_eligible");
        if (data) {
          const perksMap: Record<string, string> = {};
          data.forEach(p => {
            perksMap[p.employee_id] = p.insurance_eligible ? "eligible" : "not_eligible";
          });
          setPerksData(perksMap);
        }
      } finally {
        setPerksLoading(false);
      }
    };
    fetchPerks();
  }, []);

  const handleStatusChange = async (employeeId: string, newStatus: string) => {
    setUpdatingId(employeeId);
    try {
      const isEligible = !["not_eligible", "canceled"].includes(newStatus);
      const { data: existing } = await supabase.from("employee_perks").select("id").eq("employee_id", employeeId).maybeSingle();
      if (existing) {
        await supabase.from("employee_perks").update({ insurance_eligible: isEligible }).eq("employee_id", employeeId);
      } else {
        await supabase.from("employee_perks").insert({ employee_id: employeeId, insurance_eligible: isEligible });
      }
      setPerksData(prev => ({ ...prev, [employeeId]: newStatus }));
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      toast({ title: "Success", description: "Insurance status updated" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setUpdatingId(null);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Employee",
      render: (item: any) => (
        <AvatarCell name={`${item.first_name} ${item.last_name}`} subtitle={item.designation || item.department?.toUpperCase()} />
      ),
    },
    {
      key: "department",
      header: "Department",
      render: (item: any) => <StatusBadge status={item.department?.toUpperCase()} variant="info" />,
    },
    {
      key: "insurance",
      header: "Insurance Status",
      render: (item: any) => {
        const currentStatus = perksData[item.id] || "not_eligible";
        const isUpdating = updatingId === item.id;
        return (
          <Select value={currentStatus} onValueChange={(v) => handleStatusChange(item.id, v)} disabled={isUpdating}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INSURANCE_STATUSES.map(s => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      },
    },
  ];

  if (isLoading || perksLoading) {
    return <div className="flex items-center justify-center min-h-[400px]"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const statusCounts = Object.values(perksData).reduce((acc, s) => { acc[s] = (acc[s] || 0) + 1; return acc; }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Heart className="h-8 w-8 text-primary" />
          Insurance Management
        </h1>
        <p className="text-muted-foreground">Manage employee insurance status through multi-step workflow</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <CleanStatCard label="Active Employees" value={activeEmployees.length} icon={<Users className="h-5 w-5" />} />
        <CleanStatCard label="Confirmed" value={statusCounts["confirmed"] || 0} color="success" icon={<Shield className="h-5 w-5" />} />
        <CleanStatCard label="Applied" value={statusCounts["applied"] || 0} color="info" icon={<Shield className="h-5 w-5" />} />
        <CleanStatCard label="Not Eligible" value={statusCounts["not_eligible"] || 0} color="muted" />
      </div>

      <CleanTable data={activeEmployees} columns={columns} searchable searchKey="first_name" searchPlaceholder="Search employees..." emptyMessage="No active employees found" />
    </div>
  );
}
