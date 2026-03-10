import { useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardCheck,
  ShieldCheck,
  History,
  ChevronDown,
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
  FolderKanban,
  FileQuestion,
  HelpCircle,
  Settings,
  MessageSquare,
  Building2,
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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useSidebarBadges } from "@/hooks/useSidebarBadges";

const professionalModules = [
  { title: "Home", url: "/pmo/home", icon: Home },
  { title: "Check-in / Check-out", url: "/pmo/attendance", icon: Clock },
  { title: "My Adherence", url: "/pmo/adherence", icon: BarChart3 },
  { title: "KPI History", url: "/pmo/goals", icon: Target },
  { title: "My Projects", url: "/pmo/projects", icon: FolderKanban },
  { title: "My Assets", url: "/pmo/my-assets", icon: Package },
  { title: "My Timesheet", url: "/pmo/timesheet", icon: Calendar },
  { title: "Reports", url: "/pmo/reports", icon: FileText },
  { title: "Submit Report", url: "/pmo/submit-report", icon: Send },
  { title: "Requests", url: "/pmo/requests", icon: FileQuestion },
  { title: "Announcements", url: "/pmo/announcements", icon: Megaphone },
  { title: "Helpdesk", url: "/pmo/helpdesk", icon: HelpCircle },
  { title: "My Feedback", url: "/pmo/feedback", icon: MessageSquare },
  { title: "Profile", url: "/pmo/profile", icon: User },
  { title: "Stars of Month", url: "/pmo/stars", icon: Star },
  { title: "Playbook", url: "/pmo/playbook", icon: BookOpen },
  { title: "Settings", url: "/pmo/settings", icon: Settings },
];

export function PmoSidebar() {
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
              <span className="font-semibold text-sm text-sidebar-foreground">PLS PMO</span>
              <span className="text-[10px] text-muted-foreground">Audit & Quality</span>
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
            PMO Modules
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={isActiveRoute("/pmo/dashboard")}
                  tooltip="Dashboard"
                  className={isActiveRoute("/pmo/dashboard")
                    ? "bg-gradient-to-r from-primary/15 to-primary/5 border-l-2 border-primary text-primary font-medium rounded-r-lg rounded-l-none"
                    : "hover:bg-muted/50 rounded-lg"}
                >
                  <NavLink to="/pmo/dashboard" className="flex items-center gap-2.5 px-2" activeClassName="">
                    <LayoutDashboard className="h-4 w-4" />
                    <span className="text-[13px]">Dashboard</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>

            <Collapsible defaultOpen className="group/collapsible mt-1">
              <SidebarMenu>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton tooltip="PM Audit" className="bg-gradient-to-r from-primary/10 to-transparent rounded-lg font-medium">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/15 text-primary">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                      </div>
                      <span className="flex-1 text-[13px]">PM Audit</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="animate-accordion-down">
                    <SidebarMenu className="ml-3 mt-1 space-y-0.5 border-l border-border/50 pl-3">
                      <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={isActiveRoute("/pmo/pm-audit")} size="sm" className={isActiveRoute("/pmo/pm-audit") ? "bg-primary/10 text-primary font-medium rounded-lg" : "text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-lg"}>
                          <NavLink to="/pmo/pm-audit" className="flex items-center gap-2" activeClassName="">
                            <span className="text-xs">Monthly Criteria</span>
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                      <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={isActiveRoute("/pmo/pm-summary")} size="sm" className={isActiveRoute("/pmo/pm-summary") ? "bg-primary/10 text-primary font-medium rounded-lg" : "text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-lg"}>
                          <NavLink to="/pmo/pm-summary" className="flex items-center gap-2" activeClassName="">
                            <span className="text-xs">Overall Summary</span>
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    </SidebarMenu>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </SidebarMenu>
            </Collapsible>

            <Collapsible defaultOpen className="group/collapsible mt-1">
              <SidebarMenu>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton tooltip="QA Audit" className="bg-gradient-to-r from-primary/10 to-transparent rounded-lg font-medium">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/15 text-primary">
                        <ShieldCheck className="h-3.5 w-3.5" />
                      </div>
                      <span className="flex-1 text-[13px]">QA Audit</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="animate-accordion-down">
                    <SidebarMenu className="ml-3 mt-1 space-y-0.5 border-l border-border/50 pl-3">
                      <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={isActiveRoute("/pmo/qa-audit")} size="sm" className={isActiveRoute("/pmo/qa-audit") ? "bg-primary/10 text-primary font-medium rounded-lg" : "text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-lg"}>
                          <NavLink to="/pmo/qa-audit" className="flex items-center gap-2" activeClassName="">
                            <span className="text-xs">Monthly Criteria</span>
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                      <SidebarMenuItem>
                        <SidebarMenuButton asChild isActive={isActiveRoute("/pmo/qa-summary")} size="sm" className={isActiveRoute("/pmo/qa-summary") ? "bg-primary/10 text-primary font-medium rounded-lg" : "text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-lg"}>
                          <NavLink to="/pmo/qa-summary" className="flex items-center gap-2" activeClassName="">
                            <span className="text-xs">Overall Summary</span>
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    </SidebarMenu>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </SidebarMenu>
            </Collapsible>

            <SidebarMenu className="mt-1">
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={isActiveRoute("/pmo/history")}
                  tooltip="Historical Audits"
                  className={isActiveRoute("/pmo/history")
                    ? "bg-gradient-to-r from-primary/15 to-primary/5 border-l-2 border-primary text-primary font-medium rounded-r-lg rounded-l-none"
                    : "hover:bg-muted/50 rounded-lg"}
                >
                  <NavLink to="/pmo/history" className="flex items-center gap-2.5 px-2" activeClassName="">
                    <History className="h-4 w-4" />
                    <span className="text-[13px]">Historical Audits</span>
                  </NavLink>
                </SidebarMenuButton>
              </SidebarMenuItem>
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
              <span className="text-xs font-medium text-foreground">PMO Panel</span>
              <span className="text-[10px] text-muted-foreground">Quality Assurance</span>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
