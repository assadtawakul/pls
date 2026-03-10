import { useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  Mail,
  Users,
  BarChart3,
  AlertTriangle,
  Activity,
  CalendarDays,
  MessageSquare,
  Star,
  Megaphone,
  Network,
  MessageCircle,
  UserMinus,
  ClipboardCheck,
  UserCog,
  ChevronDown,
  Briefcase,
  Calculator,
  Landmark,
  Building2,
  KeyRound,
  FolderKanban,
  Layers,
  Tag,
  Gavel,
  Heart,
  Clock,
  BadgeCheck,
  ShieldCheck,
  Receipt,
  FileCheck,
  DollarSign,
  Eye,
  BookOpen,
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

const directorModules = [
  { title: "Dashboard", url: "/director/dashboard", icon: LayoutDashboard },
  { title: "Attendance", url: "/director/attendance", icon: Clock },
  { title: "Attendance Summary", url: "/director/attendance-summary", icon: BarChart3 },
  { title: "Assign System Roles", url: "/director/assign-system-roles", icon: UserCog },
  { title: "Reports", url: "/director/reports", icon: FileText },
  { title: "Email Settings", url: "/director/email-settings", icon: Mail },
  { title: "Clients", url: "/director/clients", icon: Users },
  { title: "Companies", url: "/director/companies", icon: Building2 },
  { title: "Incidents", url: "/director/incidents", icon: AlertTriangle },
  { title: "Organization Settings", url: "/director/organization-settings", icon: Building2 },
  { title: "Activity Feed", url: "/director/activity-feed", icon: Activity, readOnly: true },
  { title: "Public Holiday", url: "/director/public-holiday", icon: CalendarDays, readOnly: true },
  { title: "Team Requests", url: "/director/team-requests", icon: MessageSquare, readOnly: true },
  { title: "Star of Months", url: "/director/star-of-months", icon: Star, readOnly: true },
  { title: "Announcements", url: "/director/announcements", icon: Megaphone, readOnly: true },
  { title: "Organogram", url: "/director/organogram", icon: Network, readOnly: true },
  { title: "Team Feedback", url: "/director/team-feedback", icon: MessageCircle, readOnly: true },
  { title: "Off Boarding", url: "/director/off-boarding", icon: UserMinus, readOnly: true },
  { title: "Performance Review", url: "/director/performance-review", icon: ClipboardCheck, readOnly: true },
];

const resourcePlanningItems = [
  { title: "Resource Requests", url: "/director/resource-planning/requests", icon: Users },
  { title: "Employee Tech Stack", url: "/director/resource-planning/tech-stack", icon: Layers },
  { title: "Engagement Report", url: "/director/resource-planning/engagement-report", icon: BarChart3 },
  { title: "Manager Snapshot", url: "/director/resource-planning/manager-snapshot", icon: UserCog },
  { title: "Task Logs", url: "/director/resource-planning/task-logs", icon: Clock },
  { title: "Project Stats", url: "/director/resource-planning/project-stats", icon: FolderKanban },
  { title: "Employee Visibility", url: "/director/resource-planning/employee-visibility", icon: Eye },
];

const departmentGroups = [
  {
    title: "Resource Planning",
    icon: Users,
    items: resourcePlanningItems,
  },
  {
    title: "Ops Department",
    icon: Briefcase,
    items: [
      { title: "Reports", url: "/director/ops/reports", icon: FileText },
      { title: "Employee Feedback", url: "/director/ops/employee-feedback", icon: MessageCircle },
      { title: "Manage Employees", url: "/director/ops/manage-employees", icon: Users },
      { title: "Credential Requests", url: "/director/ops/credential-request", icon: KeyRound },
      { title: "Employee Accounts Closing", url: "/director/ops/employee-accounts-change", icon: UserCog },
      { title: "Manage Projects", url: "/director/ops/manage-projects", icon: FolderKanban },
      { title: "Resource Shift Requests", url: "/director/ops/resource-shift-requests", icon: UserCog },
      { title: "Email Configurations", url: "/director/ops/email-configurations", icon: Mail },
      { title: "View Clients", url: "/director/ops/manage-clients", icon: Users },
      { title: "Manage Teams", url: "/director/ops/manage-teams", icon: Layers },
      { title: "Define Skills", url: "/director/ops/define-skills", icon: Star },
      { title: "Employee Tag", url: "/director/ops/employee-tag", icon: Tag },
      { title: "Helpdesk Settings", url: "/director/ops/helpdesk-management", icon: MessageSquare },
      { title: "Helpdesk Tickets", url: "/director/ops/helpdesk-tickets", icon: MessageSquare },
      { title: "Onboarding Management", url: "/director/ops/onboarding-management", icon: Users },
      { title: "Offboarding Management", url: "/director/ops/offboarding-management", icon: Users },
      { title: "Internal Projects", url: "/director/ops/internal-projects", icon: Layers },
      { title: "Project Requests", url: "/director/ops/project-requests", icon: FolderKanban },
    ],
  },
  {
    title: "HR Department",
    icon: Users,
    items: [
      { title: "Reports", url: "/director/hr/reports", icon: FileText },
      { title: "Departments", url: "/director/hr/departments", icon: Building2 },
      { title: "Playbook", url: "/director/hr/playbook", icon: BookOpen },
      { title: "Manage Employees", url: "/director/hr/manage-employees", icon: Users },
      { title: "Manage Teams", url: "/director/hr/manage-teams", icon: Layers },
      { title: "Set Penalties", url: "/director/hr/set-penalties", icon: Gavel },
      { title: "Mark Public Holidays", url: "/director/hr/mark-public-holidays", icon: CalendarDays },
      { title: "Employee Status", url: "/director/hr/employee-status", icon: BadgeCheck },
      { title: "Manage Adherence", url: "/director/hr/manage-adherence", icon: Clock },
      { title: "Stars of Months", url: "/director/hr/stars-of-months", icon: Star },
      { title: "Employment Status", url: "/director/hr/employment-status", icon: ShieldCheck },
      { title: "Announcements", url: "/director/hr/announcements", icon: Megaphone },
      { title: "Requests", url: "/director/hr/requests", icon: MessageSquare },
      { title: "Insurance", url: "/director/hr/insurance", icon: Heart },
      { title: "Remove Tags", url: "/director/hr/remove-tags", icon: Tag },
      { title: "Engagement Types", url: "/director/hr/engagement-types", icon: Users },
      { title: "Offboarding", url: "/director/hr/offboarding", icon: UserMinus },
      { title: "Leave Management", url: "/director/hr/leave-management", icon: CalendarDays },
      { title: "Helpdesk Tickets", url: "/director/hr/helpdesk-tickets", icon: MessageSquare },
      { title: "Device API Keys", url: "/director/hr/device-api-keys", icon: KeyRound },
      { title: "Device Sync Logs", url: "/director/hr/device-sync-logs", icon: Activity },
    ],
  },
  {
    title: "Accounts Department",
    icon: Calculator,
    items: [
      { title: "Reports", url: "/director/accounts/reports", icon: FileText },
      { title: "View Profiles", url: "/director/accounts/view-profiles", icon: Users },
      { title: "Leave Quota", url: "/director/accounts/leave-quota", icon: CalendarDays },
      { title: "Marriage Bonus", url: "/director/accounts/marriage-bonus", icon: Heart },
      { title: "Referral Bonus", url: "/director/accounts/referral-bonus", icon: DollarSign },
      { title: "Helpdesk Tickets", url: "/director/accounts/helpdesk-tickets", icon: MessageSquare },
    ],
  },
  {
    title: "Finance Department",
    icon: Landmark,
    items: [
      { title: "Invoice Projects", url: "/director/finance/invoice-projects", icon: Receipt },
      { title: "Project Billing Terms", url: "/director/finance/project-billing-terms", icon: FileCheck },
      { title: "Invoice Status", url: "/director/finance/invoice-status", icon: FileText },
      { title: "Manage Projects", url: "/director/finance/manage-projects", icon: FolderKanban },
      { title: "Manage Clients", url: "/director/finance/manage-clients", icon: Users },
      { title: "Helpdesk Tickets", url: "/director/finance/helpdesk-tickets", icon: MessageSquare },
    ],
  },
  {
    title: "Admin Department",
    icon: Building2,
    items: [
      { title: "Off Boarding", url: "/director/admin/offboarding", icon: UserMinus },
      { title: "Team Status", url: "/director/admin/team-status", icon: Users },
      { title: "Manage Profile", url: "/director/admin/manage-profile", icon: UserCog },
      { title: "Time Summary", url: "/director/admin/time-summary", icon: Clock },
      { title: "Adherence Report", url: "/director/admin/adherence-report", icon: AlertTriangle },
      { title: "Assets", url: "/director/admin/assets", icon: Briefcase },
      { title: "Employees' Data", url: "/director/admin/employees-data", icon: Users },
      { title: "Manager Team Report", url: "/director/admin/manager-team-report", icon: BarChart3 },
      { title: "Meal Report", url: "/director/admin/meal-report", icon: Receipt },
      { title: "Birthday Report", url: "/director/admin/birthday-report", icon: Star },
      { title: "Tracking Report", url: "/director/admin/tracking-report", icon: Activity },
      { title: "Helpdesk Tickets", url: "/director/admin/helpdesk-tickets", icon: MessageSquare },
    ],
  },
];

export function DirectorSidebar() {
  const location = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const { getBadge } = useSidebarBadges();

  const isActiveRoute = (url: string) => location.pathname === url;
  const isDepartmentActive = (items: { url: string }[]) =>
    items.some((item) => location.pathname.startsWith(item.url));

  return (
    <Sidebar collapsible="icon" className="border-r border-border/40">
      <SidebarHeader className="border-b border-border/40 bg-gradient-to-b from-primary/5 to-transparent">
        <div className="flex items-center gap-3 px-2 py-3">
          <Logo variant="dark" className="h-8 w-auto" width={32} height={32} />
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-semibold text-sm text-sidebar-foreground">PLS Director</span>
              <span className="text-[10px] text-muted-foreground">Management Panel</span>
            </div>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="scrollbar-thin px-2">
        <SidebarGroup className="pt-4">
          <SidebarGroupLabel className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
            Director Modules
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-0.5">
              {directorModules.map((item) => {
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
                        {item.readOnly && !isCollapsed && !badge.count && (
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted">
                            <Eye className="h-3 w-3 text-muted-foreground" />
                          </span>
                        )}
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
            System Roles
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {departmentGroups.map((group) => (
                <Collapsible key={group.title} defaultOpen={isDepartmentActive(group.items)} className="group/collapsible">
                  <SidebarMenuItem>
                    <CollapsibleTrigger asChild>
                      <SidebarMenuButton
                        tooltip={group.title}
                        className={isDepartmentActive(group.items)
                          ? "bg-gradient-to-r from-primary/10 to-transparent rounded-lg font-medium"
                          : "hover:bg-muted/50 rounded-lg"}
                      >
                        <div className={`flex h-6 w-6 items-center justify-center rounded-md ${
                          isDepartmentActive(group.items) ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                        }`}>
                          <group.icon className="h-3.5 w-3.5" />
                        </div>
                        <span className="flex-1 text-[13px]">{group.title}</span>
                        <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                      </SidebarMenuButton>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="animate-accordion-down">
                      <SidebarMenu className="ml-3 mt-1 space-y-0.5 border-l border-border/50 pl-3">
                        {group.items.map((item) => {
                          const badge = getBadge(item.url);

                          return (
                            <SidebarMenuItem key={item.url}>
                              <SidebarMenuButton
                                asChild
                                isActive={isActiveRoute(item.url)}
                                size="sm"
                                className={isActiveRoute(item.url)
                                  ? "bg-primary/10 text-primary font-medium rounded-lg"
                                  : "text-muted-foreground hover:text-foreground hover:bg-muted/40 rounded-lg"}
                              >
                                <NavLink to={item.url} className="flex items-center gap-2" activeClassName="">
                                  <item.icon className="h-3.5 w-3.5" />
                                  <span className="flex-1 text-xs">{item.title}</span>
                                  {!isCollapsed && <AttentionBadge count={badge.count} attention={badge.attention} />}
                                </NavLink>
                              </SidebarMenuButton>
                            </SidebarMenuItem>
                          );
                        })}
                      </SidebarMenu>
                    </CollapsibleContent>
                  </SidebarMenuItem>
                </Collapsible>
              ))}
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
              <span className="text-xs font-medium text-foreground">Organization</span>
              <span className="text-[10px] text-muted-foreground">Admin Access</span>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
