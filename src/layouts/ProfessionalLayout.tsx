import { Outlet, Navigate, useNavigate } from "react-router-dom";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { ProfessionalSidebar } from "@/components/professional/ProfessionalSidebar";
import { useAuth } from "@/contexts/AuthContext";
import { UserAvatarMenu } from "@/components/director/UserAvatarMenu";
import { NotificationsDropdown } from "@/components/director/NotificationsDropdown";
import { MissedActionBanner } from "@/components/professional/MissedActionBanner";
import { useTheme } from "next-themes";
import { Sun, Moon, HelpCircle, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ProfessionalLayout() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <ProfessionalSidebar />
        <SidebarInset className="flex-1">
          <header className="sticky top-0 z-50 h-14 border-b border-border flex items-center justify-between px-4 bg-background">
            <div className="flex items-center gap-4">
              <SidebarTrigger />
              <h1 className="text-lg font-semibold">Employee Portal</h1>
            </div>
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate("/employee/playbook")}
                  >
                    <BookOpen className="h-5 w-5 text-muted-foreground" />
                    <span className="sr-only">Playbook</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Playbook & Policies</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => navigate("/employee/helpdesk")}
                  >
                    <HelpCircle className="h-5 w-5 text-muted-foreground" />
                    <span className="sr-only">Helpdesk</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Helpdesk</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  >
                    {theme === "dark" ? (
                      <Sun className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <Moon className="h-5 w-5 text-muted-foreground" />
                    )}
                    <span className="sr-only">Toggle theme</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{theme === "dark" ? "Light mode" : "Dark mode"}</TooltipContent>
              </Tooltip>
              <NotificationsDropdown />
              <UserAvatarMenu />
            </div>
          </header>

          <MissedActionBanner />
          <main className="flex-1 p-6">
            <Outlet />
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
