import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { ManagerSidebar } from "@/components/manager/ManagerSidebar";
import { TopHeader } from "@/components/director/TopHeader";
import { Skeleton } from "@/components/ui/skeleton";

export type ManagerRole = "engagement_manager" | "project_manager" | "trainee_project_manager";

export function ManagerLayout() {
  const { user, isLoading: authLoading } = useAuth();
  const { employee, isLoading: employeeLoading } = useCurrentEmployee();
  const navigate = useNavigate();

  const managerRoles: ManagerRole[] = ["engagement_manager", "project_manager", "trainee_project_manager"];
  const isManager = employee?.employee_role && managerRoles.includes(employee.employee_role as ManagerRole);
  const managerRole = employee?.employee_role as ManagerRole | undefined;

  useEffect(() => {
    if (authLoading || employeeLoading) return;

    if (!user) {
      navigate("/login");
      return;
    }

    // Redirect non-managers to employee panel
    if (!isManager) {
      navigate("/employee/home");
    }
  }, [user, authLoading, employeeLoading, isManager, navigate]);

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

  if (!user || !isManager || !managerRole) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <ManagerSidebar role={managerRole} />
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
