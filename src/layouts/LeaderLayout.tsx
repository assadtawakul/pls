import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { LeaderSidebar } from "@/components/leader/LeaderSidebar";
import { TopHeader } from "@/components/director/TopHeader";
import { Skeleton } from "@/components/ui/skeleton";

export function LeaderLayout() {
  const { user, isLoading: authLoading } = useAuth();
  const { isLeader, leaderDepartment, isLoading: employeeLoading } = useCurrentEmployee();
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading || employeeLoading) return;

    if (!user) {
      navigate("/login");
      return;
    }

    if (!isLeader || !leaderDepartment) {
      navigate("/employee/home");
      return;
    }

    if (leaderDepartment === "pmo") {
      navigate("/pmo/dashboard");
    }
  }, [user, authLoading, employeeLoading, isLeader, leaderDepartment, navigate]);

  if (authLoading || employeeLoading) {
    return (
      <div className="flex min-h-screen w-full">
        <div className="w-64 border-r bg-sidebar p-4">
          <Skeleton className="h-8 w-32 mb-6" />
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        </div>
        <div className="flex-1">
          <div className="h-14 border-b bg-background px-4 flex items-center">
            <Skeleton className="h-6 w-24" />
          </div>
          <div className="p-6">
            <Skeleton className="h-8 w-48 mb-6" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!user || !isLeader || !leaderDepartment || leaderDepartment === "pmo") {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <LeaderSidebar department={leaderDepartment} />
        <SidebarInset>
          <TopHeader />
          <main className="flex-1 overflow-auto p-6">
            <Outlet />
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
