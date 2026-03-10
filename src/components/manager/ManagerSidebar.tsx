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
  User,
  Star,
  MessageCircle,
  Building2,
  ChevronDown,
  FolderKanban,
  FileQuestion,
  HelpCircle,
  Settings,
  LayoutDashboard,
  Network,
  MessageSquare,
  Users,
  TrendingUp,
  AlertTriangle,
  Activity,
  ClipboardList,
  UserMinus,
  BookOpen,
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useSidebarBadges } from "@/hooks/useSidebarBadges";
import { cn } from "@/lib/utils";
import type { ManagerRole } from "@/layouts/ManagerLayout";

interface ManagerSidebarProps {
  role: ManagerRole;
}

const isWithinFeedbackWindow = () => {
  const today = new Date();
  const dayOfMonth = today.getDate();
  return dayOfMonth >= 1 && dayOfMonth <= 10;
};

const professionalModules = [
  { title: "Home", url: "/manager/home", icon: Home },
  { title: "Check-in / Check-out", url: "/manager/attendance", icon: Clock },
  { title: "My Adherence", url: "/manager/adherence", icon: BarChart3 },
  { title: "My Goals / KPIs", url: "/manager/goals", icon: Target },
  { title: "My Projects", url: "/manager/projects", icon: FolderKanban },
  { title: "My Assets", url: "/manager/my-assets", icon: Package },
  { title: "My Timesheet", url: "/manager/timesheet", icon: Calendar },
  { title: "Reports", url: "/manager/reports", icon: FileText },
  { title: "Submit Report", url: "/manager/submit-report", icon: Send },
  { title: "Requests", url: "/manager/requests", icon: FileQuestion },
  { title: "Announcements", url: "/manager/announcements", icon: Megaphone },
  { title: "Helpdesk", url: "/manager/helpdesk", icon: HelpCircle },
  { title: "Profile", url: "/manager/profile", icon: User },
  { title: "Stars of Month", url: "/manager/stars", icon: Star },
  { title: "Feedback", url: "/manager/feedback", icon: MessageCircle },
  { title: "Playbook", url: "/manager/playbook", icon: BookOpen },
  { title: "Settings", url: "/manager/settings", icon: Settings },
];

const roleLabels: Record<ManagerRole, string> = {
  engagement_manager: "Engagement Manager",
  project_manager: "Project Manager",
  trainee_project_manager: "Trainee PM",
};

export function ManagerSidebar({ role }: ManagerSidebarProps) {
  const location = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const { getBadge } = useSidebarBadges();
  const showFeedbackHighlight = isWithinFeedbackWindow();

  const isActiveRoute = (url: string) => location.pathname === url;
  const showOffboarding = role !== "trainee_project_manager";

  const managerModules = [
    ...(showOffboarding ? [{ title: "Offboarding", url: "/manager/offboarding", icon: UserMinus }] : []),
    { title: "Dashboard", url: "/manager/dashboard", icon: LayoutDashboard },
    { title: "Organogram", url: "/manager/organogram", icon: Network },
    { title: "Team Feedback", url: "/manager/team-feedback", icon: MessageSquare, highlight: showFeedbackHighlight },
    { title: "Anatomy", url: "/manager/anatomy", icon: Users },
    { title: "Reports", url: "/manager/manager-reports", icon: FileText },
    { title: "Upsell", url: "/manager/upsell", icon: TrendingUp },
    { title: "Log Incident", url: "/manager/log-incident", icon: AlertTriangle },
    { title: "Activities", url: "/manager/activities", icon: Activity },
    { title: "Manager Requests", url: "/manager/manager-requests", icon: ClipboardList },
  ];

  return (
    <Sidebar collapsible="icon" className="border-r border-border/40">
      <SidebarHeader className="border-b border-border/40 bg-gradient-to-b from-primary/5 to-transparent">
        <div className="flex items-center gap-2 px-2 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/80 shadow-sm">
            <Logo className="h-5 w-5 brightness-0 invert" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-semibold text-sm text-sidebar-foreground">PLS Manager</span>
              <span className="text-[10px] text-muted-foreground">{roleLabels[role]}</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="scrollbar-thin px-2">
        <SidebarGroup className="pt-4">
          <SidebarGroupLabel className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
            Professional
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

        <SidebarGroup className="pt-2">
          <SidebarGroupLabel className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
            {roleLabels[role]}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <Collapsible defaultOpen className="group/collapsible">
              <SidebarMenu className="space-y-1">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton tooltip={roleLabels[role]} className="bg-gradient-to-r from-primary/10 to-transparent rounded-lg font-medium">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/15 text-primary">
                        <LayoutDashboard className="h-3.5 w-3.5" />
                      </div>
                      <span className="flex-1 text-[13px]">Manager Panel</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="animate-accordion-down">
                    <SidebarMenu className="ml-3 mt-1 space-y-0.5 border-l border-border/50 pl-3">
                      {managerModules.map((item) => {
                        const badge = getBadge(item.url);

                        return (
                          <SidebarMenuItem key={item.url}>
                            <SidebarMenuButton
                              asChild
                              isActive={isActiveRoute(item.url)}
                              size="sm"
                              className={cn(
                                isActiveRoute(item.url)
                                  ? "bg-primary/10 text-primary font-medium rounded-lg"
                                  : "text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-lg",
                                "highlight" in item && item.highlight && !isActiveRoute(item.url) &&
                                  "bg-accent/40 text-accent-foreground animate-pulse",
                              )}
                            >
                              <NavLink to={item.url} className="flex items-center gap-2" activeClassName="">
                                <item.icon className="h-3.5 w-3.5" />
                                <span className="flex-1 text-xs">{item.title}</span>
                                {!isCollapsed && <AttentionBadge count={badge.count} attention={badge.attention} />}
                                {"highlight" in item && item.highlight && !isActiveRoute(item.url) && !badge.count && (
                                  <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
                                )}
                              </NavLink>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        );
                      })}
                    </SidebarMenu>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </SidebarMenu>
            </Collapsible>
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
              <span className="text-xs font-medium text-foreground">Manager Panel</span>
              <span className="text-[10px] text-muted-foreground">Team Management</span>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
