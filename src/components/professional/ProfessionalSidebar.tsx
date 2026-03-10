import { useLocation } from "react-router-dom";
import {
  Home,
  Clock,
  BarChart3,
  Target,
  Calendar,
  FileText,
  Send,
  Megaphone,
  Building2,
  FolderKanban,
  FileQuestion,
  Settings,
  MessageSquare,
  Package,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { Logo } from "@/components/Logo";
import { AttentionBadge } from "@/components/shared/AttentionBadge";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { useSidebarBadges } from "@/hooks/useSidebarBadges";

const professionalModules = [
  { title: "Home", url: "/employee/home", icon: Home },
  { title: "Check-in / Check-out", url: "/employee/attendance", icon: Clock },
  { title: "My Adherence", url: "/employee/adherence", icon: BarChart3 },
  { title: "KPI History", url: "/employee/goals", icon: Target },
  { title: "My Projects", url: "/employee/projects", icon: FolderKanban },
  { title: "My Assets", url: "/employee/my-assets", icon: Package },
  { title: "My Timesheet", url: "/employee/timesheet", icon: Calendar },
  { title: "Reports", url: "/employee/reports", icon: FileText },
  { title: "Submit Report", url: "/employee/submit-report", icon: Send },
  { title: "Requests", url: "/employee/requests", icon: FileQuestion },
  { title: "Announcements", url: "/employee/announcements", icon: Megaphone },
  { title: "My Feedback", url: "/employee/feedback", icon: MessageSquare },
  { title: "Settings", url: "/employee/settings", icon: Settings },
];

export function ProfessionalSidebar() {
  const location = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const { getBadge } = useSidebarBadges();

  const isActiveRoute = (url: string) => location.pathname === url;

  return (
    <Sidebar collapsible="icon" className="border-r border-border/40">
      <SidebarHeader className="border-b border-border/40 bg-gradient-to-b from-primary/5 to-transparent">
        <div className="flex items-center gap-2 px-2 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/80 shadow-sm">
            <Logo className="h-5 w-5 brightness-0 invert" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-semibold text-sm text-sidebar-foreground">PLS Employee</span>
              <span className="text-[10px] text-muted-foreground">Professional Portal</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="scrollbar-thin px-2">
        <SidebarGroup className="pt-4">
          <SidebarGroupLabel className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
            Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              {professionalModules.map((item) => {
                const badge = getBadge(item.url);

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActiveRoute(item.url)}
                      tooltip={item.title}
                      className={isActiveRoute(item.url)
                        ? "bg-gradient-to-r from-primary/15 to-primary/5 border-l-2 border-primary text-primary font-medium rounded-r-lg rounded-l-none"
                        : "hover:bg-muted/50 rounded-lg"}
                    >
                      <NavLink to={item.url} className="flex items-center gap-2.5 px-2" activeClassName="">
                        <item.icon className="h-4 w-4" />
                        <span className="flex-1 text-[13px]">{item.title}</span>
                        {!isCollapsed && <AttentionBadge count={badge.count} attention={badge.attention} />}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/40 bg-gradient-to-t from-muted/30 to-transparent">
        <div className="flex items-center gap-2 px-2 py-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-muted">
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="text-xs font-medium text-foreground">Professional Panel</span>
              <span className="text-[10px] text-muted-foreground">Employee Access</span>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
