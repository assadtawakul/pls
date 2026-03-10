import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardCheck, ShieldCheck, TrendingUp, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { AuditGradeBadge } from "@/components/pmo/AuditGradeBadge";

export default function PmoDashboard() {
  const { organization } = useUserOrganization();
  const orgId = organization?.id;

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const { data: pmSessions } = useQuery({
    queryKey: ["pmo-pm-sessions-summary", orgId, currentMonth, currentYear],
    queryFn: async () => {
      if (!orgId) return [];
      const { data: months } = await supabase
        .from("pmo_audit_months")
        .select("id")
        .eq("organization_id", orgId)
        .eq("month", currentMonth)
        .eq("year", currentYear)
        .maybeSingle();

      if (!months) return [];

      const { data } = await supabase
        .from("pmo_pm_audit_sessions")
        .select("id, status, pm_employee_id, project_id")
        .eq("audit_month_id", months.id);

      return data || [];
    },
    enabled: !!orgId,
  });

  const { data: qaSessions } = useQuery({
    queryKey: ["pmo-qa-sessions-summary", orgId, currentMonth, currentYear],
    queryFn: async () => {
      if (!orgId) return [];
      const { data: months } = await supabase
        .from("pmo_audit_months")
        .select("id")
        .eq("organization_id", orgId)
        .eq("month", currentMonth)
        .eq("year", currentYear)
        .maybeSingle();

      if (!months) return [];

      const { data } = await supabase
        .from("pmo_qa_audit_sessions")
        .select("id, status, qa_employee_id, project_id")
        .eq("audit_month_id", months.id);

      return data || [];
    },
    enabled: !!orgId,
  });

  const pmCount = pmSessions?.length || 0;
  const qaCount = qaSessions?.length || 0;
  const pmCompleted = pmSessions?.filter((s) => s.status !== "draft").length || 0;
  const qaCompleted = qaSessions?.filter((s) => s.status !== "draft").length || 0;

  const monthName = now.toLocaleString("default", { month: "long" });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">PMO Dashboard</h1>
        <p className="text-muted-foreground">{monthName} {currentYear} Audit Overview</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">PM Audits</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pmCount}</div>
            <p className="text-xs text-muted-foreground">{pmCompleted} completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">QA Audits</CardTitle>
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{qaCount}</div>
            <p className="text-xs text-muted-foreground">{qaCompleted} completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Resources</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set([
                ...(pmSessions?.map((s) => s.pm_employee_id) || []),
                ...(qaSessions?.map((s) => s.qa_employee_id) || []),
              ].filter(Boolean)).size}
            </div>
            <p className="text-xs text-muted-foreground">Unique PMs & QAs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {pmCount + qaCount > 0
                ? Math.round(((pmCompleted + qaCompleted) / (pmCount + qaCount)) * 100)
                : 0}%
            </div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5" />
              PM Audit Summary
            </CardTitle>
            <CardDescription>Project Manager audits for {monthName}</CardDescription>
          </CardHeader>
          <CardContent>
            {pmCount === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No PM audits created yet for this month. Go to PM Audit → Monthly Criteria to start.</p>
            ) : (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Total Sessions</span>
                  <span className="font-medium">{pmCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Draft</span>
                  <span className="font-medium">{pmCount - pmCompleted}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Completed</span>
                  <span className="font-medium">{pmCompleted}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              QA Audit Summary
            </CardTitle>
            <CardDescription>Quality Assurance audits for {monthName}</CardDescription>
          </CardHeader>
          <CardContent>
            {qaCount === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">No QA audits created yet for this month. Go to QA Audit → Monthly Criteria to start.</p>
            ) : (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Total Sessions</span>
                  <span className="font-medium">{qaCount}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Draft</span>
                  <span className="font-medium">{qaCount - qaCompleted}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Completed</span>
                  <span className="font-medium">{qaCompleted}</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
