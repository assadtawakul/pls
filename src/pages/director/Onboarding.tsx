import { useState } from "react";
import { UserPlus, ClipboardCheck, FileText, Users, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { useOnboardingProgress } from "@/hooks/useOnboarding";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export default function DirectorOnboarding() {
  const { progress, isLoading } = useOnboardingProgress();
  const { organization } = useUserOrganization();
  const [creatingDemoAccounts, setCreatingDemoAccounts] = useState(false);

  const handleCreateDemoAccounts = async () => {
    if (!organization?.id) {
      toast.error("No organization found");
      return;
    }

    setCreatingDemoAccounts(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-demo-accounts", {
        body: { organizationId: organization.id },
      });

      if (error) throw error;

      if (data.success) {
        toast.success(`Created ${data.results.filter((r: any) => r.success).length} demo accounts`);
        console.log("Demo Accounts Created:\n", data.accounts.map((a: any) => `${a.email} / ${a.password}`).join("\n"));
        toast.info("Check console for account credentials", { duration: 10000 });
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error("Error creating demo accounts:", error);
      toast.error("Failed to create demo accounts");
    } finally {
      setCreatingDemoAccounts(false);
    }
  };

  const pendingCount = progress.filter((p) => p.employee.onboarding_status === "pending").length;
  const inProgressCount = progress.filter((p) => p.employee.onboarding_status === "in_progress").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Employee Onboarding</h1>
          <p className="text-muted-foreground">Track and manage new hire onboarding progress</p>
        </div>
        <Button onClick={handleCreateDemoAccounts} disabled={creatingDemoAccounts}>
          {creatingDemoAccounts ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...</>
          ) : (
            <><UserPlus className="mr-2 h-4 w-4" /> Create Demo Accounts</>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <CleanStatCard label="Total Onboarding" value={progress.length} icon={<Users className="h-4 w-4" />} />
        <CleanStatCard label="Pending Start" value={pendingCount} icon={<ClipboardCheck className="h-4 w-4" />} color="warning" />
        <CleanStatCard label="In Progress" value={inProgressCount} icon={<FileText className="h-4 w-4" />} color="info" />
        <CleanStatCard label="Avg Progress" value={`${Math.round(progress.reduce((a, p) => a + p.progress, 0) / (progress.length || 1))}%`} icon={<ClipboardCheck className="h-4 w-4" />} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Onboarding Progress</CardTitle>
          <CardDescription>New employees currently being onboarded</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : progress.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No employees currently onboarding</p>
          ) : (
            <div className="space-y-3">
              {progress.map((p) => (
                <div key={p.employee.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <div className="font-medium">{p.employee.first_name} {p.employee.last_name}</div>
                    <div className="text-sm text-muted-foreground">{p.employee.email}</div>
                  </div>
                  <Badge variant="outline" className="capitalize">{p.employee.department}</Badge>
                  <Badge variant={p.employee.onboarding_status === "pending" ? "destructive" : "default"}>
                    {p.employee.onboarding_status}
                  </Badge>
                  <div className="flex items-center gap-2 min-w-[150px]">
                    <Progress value={p.progress} className="h-2" />
                    <span className="text-sm">{p.progress}%</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Demo Account Credentials</CardTitle>
          <CardDescription>Use these to test different roles after clicking "Create Demo Accounts"</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <h4 className="font-semibold">Department Leads (Admin)</h4>
              <div className="space-y-1 text-muted-foreground">
                <p>hr.lead@demo.com / Demo@123</p>
                <p>ops.lead@demo.com / Demo@123</p>
                <p>finance.lead@demo.com / Demo@123</p>
                <p>accounts.lead@demo.com / Demo@123</p>
              </div>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold">Professionals (Member)</h4>
              <div className="space-y-1 text-muted-foreground">
                <p>pro1@demo.com / Demo@123</p>
                <p>pro2@demo.com / Demo@123</p>
                <p>pro3@demo.com / Demo@123</p>
                <p>pro4@demo.com / Demo@123</p>
                <p>pro5@demo.com / Demo@123</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
