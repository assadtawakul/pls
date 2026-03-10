import { HelpCircle, BookOpen, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { DigitalClock } from "./DigitalClock";
import { NotificationsDropdown } from "./NotificationsDropdown";
import { UserAvatarMenu } from "./UserAvatarMenu";
import { useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "next-themes";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function TopHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  
  // Determine the correct helpdesk route based on current path
  const getHelpdeskRoute = () => {
    if (location.pathname.startsWith("/director")) {
      return "/director/ops/helpdesk-tickets";
    } else if (location.pathname.startsWith("/leader")) {
      return "/leader/helpdesk";
    }
    return "/employee/helpdesk";
  };

  const getPlaybookRoute = () => {
    if (location.pathname.startsWith("/director")) {
      return "/director/hr/playbook";
    } else if (location.pathname.startsWith("/leader")) {
      return "/leader/hr/playbook";
    }
    return "/employee/announcements"; // Employees see playbook through announcements
  };

  return (
    <header className="sticky top-0 z-50 flex h-14 items-center gap-4 border-b border-border/40 bg-gradient-to-r from-background via-background to-muted/20 px-4 backdrop-blur-sm">
      <SidebarTrigger className="-ml-1 hover:bg-muted/50" />
      <Separator orientation="vertical" className="h-6 bg-border/50" />
      
      {/* Digital Clock */}
      <DigitalClock />
      
      <div className="flex-1" />
      
      {/* Right side icons */}
      <div className="flex items-center gap-1">
        {/* Theme Toggle */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="hover:bg-muted/50"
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

        {/* Helpdesk */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="hover:bg-muted/50"
              onClick={() => navigate(getHelpdeskRoute())}
            >
              <HelpCircle className="h-5 w-5 text-muted-foreground" />
              <span className="sr-only">Helpdesk</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Helpdesk</TooltipContent>
        </Tooltip>

        {/* Playbook & FAQs */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="ghost" 
              size="icon" 
              className="hover:bg-muted/50"
              onClick={() => navigate(getPlaybookRoute())}
            >
              <BookOpen className="h-5 w-5 text-muted-foreground" />
              <span className="sr-only">Playbook & FAQs</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Playbook & FAQs</TooltipContent>
        </Tooltip>

        {/* Notifications */}
        <NotificationsDropdown />

        <Separator orientation="vertical" className="h-6 mx-2 bg-border/50" />

        {/* User Avatar Menu */}
        <UserAvatarMenu />
      </div>
    </header>
  );
}
