import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { Logo } from "@/components/Logo";
import { Skeleton } from "@/components/ui/skeleton";

const Index = () => {
  const { user, isLoading: authLoading } = useAuth();
  const { role, isLoading: orgLoading, hasOrganization } = useUserOrganization();
  const { isLeader, leaderDepartment, isLoading: employeeLoading, employee } = useCurrentEmployee();
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading || orgLoading || employeeLoading) return;

    if (!user) {
      navigate("/login");
      return;
    }

    if (hasOrganization && role) {
      if (role === "owner") {
        navigate("/director/dashboard");
      } else if (isLeader && leaderDepartment) {
        navigate(leaderDepartment === "pmo" ? "/pmo/dashboard" : "/leader/home");
      } else {
        const designation = employee?.designation?.toLowerCase() || "";

        if (designation.includes("pmo")) {
          navigate("/pmo/dashboard");
        } else {
          const isDesignationManager =
            designation.includes("engagement manager") ||
            designation.includes("head of engagement") ||
            designation.includes("sr. engagement manager") ||
            designation.includes("senior engagement manager") ||
            designation.includes("project manager") ||
            designation.includes("product manager");

          if (
            isDesignationManager ||
            (employee?.employee_role &&
              ["engagement_manager", "project_manager", "trainee_project_manager"].includes(employee.employee_role))
          ) {
            navigate("/manager/home");
          } else {
            navigate("/employee/home");
          }
        }
      }
    } else if (!hasOrganization) {
      navigate("/signup");
    }
  }, [
    user,
    authLoading,
    orgLoading,
    employeeLoading,
    role,
    hasOrganization,
    isLeader,
    leaderDepartment,
    employee?.designation,
    employee?.employee_role,
    navigate,
  ]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background">
      <Logo className="h-16 w-auto mb-8 animate-pulse" />
      <div className="space-y-3 w-48">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4 mx-auto" />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Loading...</p>
    </div>
  );
};

export default Index;
