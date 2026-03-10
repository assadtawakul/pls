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
  FileQuestion,
  HelpCircle,
  Ticket,
  Settings,
  Building2,
  ChevronDown,
  Briefcase,
  Calculator,
  Landmark,
  Users,
  KeyRound,
  UserCog,
  FolderKanban,
  Layers,
  Tag,
  Gavel,
  CalendarDays,
  BadgeCheck,
  ShieldCheck,
  Heart,
  MessageSquare,
  DollarSign,
  Receipt,
  FileCheck,
  DoorOpen,
  ClipboardCheck,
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

interface LeaderSidebarProps {
  department: "ops" | "hr" | "accounts" | "finance" | "admin" | "front_desk";
}

const professionalModules = [
  { title: "Home", url: "/leader/home", icon: Home },
  { title: "Check-in / Check-out", url: "/leader/attendance", icon: Clock },
  { title: "My Adherence", url: "/leader/adherence", icon: BarChart3 },
  { title: "My Goals / KPIs", url: "/leader/goals", icon: Target },
  { title: "My Projects", url: "/leader/projects", icon: FolderKanban },
  { title: "My Assets", url: "/leader/my-assets", icon: Package },
  { title: "My Timesheet", url: "/leader/timesheet", icon: Calendar },
  { title: "Reports", url: "/leader/reports", icon: FileText },
  { title: "Submit Report", url: "/leader/submit-report", icon: Send },
  { title: "Requests", url: "/leader/requests", icon: FileQuestion },
  { title: "Announcements", url: "/leader/announcements", icon: Megaphone },
  { title: "Helpdesk", url: "/leader/helpdesk", icon: HelpCircle },
  { title: "Profile", url: "/leader/profile", icon: User },
  { title: "Stars of Month", url: "/leader/stars", icon: Star },
  { title: "Feedback", url: "/leader/feedback", icon: MessageCircle },
  { title: "Playbook", url: "/leader/playbook", icon: BookOpen },
  { title: "Settings", url: "/leader/settings", icon: Settings },
];

const departmentModules = {
  ops: {
    title: "Ops Department",
    icon: Briefcase,
    items: [
      { title: "Reports", url: "/leader/ops/reports", icon: FileText },
      { title: "Approvals", url: "/leader/ops/approvals", icon: ClipboardCheck },
      { title: "Employee Feedback", url: "/leader/ops/employee-feedback", icon: MessageCircle },
      { title: "Manage Employees", url: "/leader/ops/manage-employees", icon: Users },
      { title: "Credential Request", url: "/leader/ops/credential-request", icon: KeyRound },
      { title: "Employee Accounts Change", url: "/leader/ops/employee-accounts-change", icon: UserCog },
      { title: "Manage Projects", url: "/leader/ops/manage-projects", icon: FolderKanban },
      { title: "Manage Clients", url: "/leader/ops/manage-clients", icon: Users },
      { title: "Manage Teams", url: "/leader/ops/manage-teams", icon: Layers },
      { title: "Define Skills", url: "/leader/ops/define-skills", icon: Star },
      { title: "Employee Tag", url: "/leader/ops/employee-tag", icon: Tag },
      { title: "Onboarding Management", url: "/leader/ops/onboarding-management", icon: Users },
      { title: "Offboarding Management", url: "/leader/ops/offboarding-management", icon: DoorOpen },
      { title: "Internal Projects", url: "/leader/ops/internal-projects", icon: FolderKanban },
      { title: "Project Requests", url: "/leader/ops/project-requests", icon: FileQuestion },
      { title: "Resource Shift Requests", url: "/leader/ops/resource-shift-requests", icon: Users },
      { title: "Email Configurations", url: "/leader/ops/email-configurations", icon: Settings },
      { title: "Helpdesk Management", url: "/leader/ops/helpdesk-management", icon: HelpCircle },
      { title: "Helpdesk Tickets", url: "/leader/ops/helpdesk-tickets", icon: Ticket },
    ],
  },
  hr: {
    title: "HR Department",
    icon: Users,
    items: [
      { title: "Reports", url: "/leader/hr/reports", icon: FileText },
      { title: "Departments", url: "/leader/hr/departments", icon: Building2 },
      { title: "Approvals", url: "/leader/hr/approvals", icon: ClipboardCheck },
      { title: "Manage Employees", url: "/leader/hr/manage-employees", icon: Users },
      { title: "Manage Teams", url: "/leader/hr/manage-teams", icon: Layers },
      { title: "Set Penalties", url: "/leader/hr/set-penalties", icon: Gavel },
      { title: "Mark Public Holidays", url: "/leader/hr/mark-public-holidays", icon: CalendarDays },
      { title: "Playbook", url: "/leader/hr/playbook", icon: FileText },
      { title: "Employee Status", url: "/leader/hr/employee-status", icon: BadgeCheck },
      { title: "Employment Status", url: "/leader/hr/employment-status", icon: ShieldCheck },
      { title: "Manage Adherence", url: "/leader/hr/manage-adherence", icon: Clock },
      { title: "Stars of Months", url: "/leader/hr/stars-of-months", icon: Star },
      { title: "Announcements", url: "/leader/hr/announcements", icon: Megaphone },
      { title: "General Feedback", url: "/leader/hr/general-feedback", icon: MessageCircle },
      { title: "Requests", url: "/leader/hr/requests", icon: MessageSquare },
      { title: "Insurance", url: "/leader/hr/insurance", icon: Heart },
      { title: "Remove Tags", url: "/leader/hr/remove-tags", icon: Tag },
      { title: "Engagement Types", url: "/leader/hr/engagement-types", icon: Layers },
      { title: "Offboarding", url: "/leader/hr/offboarding", icon: UserCog },
      { title: "Leave Management", url: "/leader/hr/leave-management", icon: CalendarDays },
      { title: "Helpdesk Tickets", url: "/leader/hr/helpdesk-tickets", icon: Ticket },
    ],
  },
  accounts: {
    title: "Accounts Department",
    icon: Calculator,
    items: [
      { title: "Reports", url: "/leader/accounts/reports", icon: FileText },
      { title: "Approvals", url: "/leader/accounts/approvals", icon: ClipboardCheck },
      { title: "View Profiles", url: "/leader/accounts/view-profiles", icon: Users },
      { title: "Leave Quota", url: "/leader/accounts/leave-quota", icon: CalendarDays },
      { title: "Marriage Bonus", url: "/leader/accounts/marriage-bonus", icon: Heart },
      { title: "Referral Bonus", url: "/leader/accounts/referral-bonus", icon: DollarSign },
      { title: "Helpdesk Tickets", url: "/leader/accounts/helpdesk-tickets", icon: Ticket },
    ],
  },
  finance: {
    title: "Finance Department",
    icon: Landmark,
    items: [
      { title: "Reports", url: "/leader/finance/reports", icon: FileText },
      { title: "Approvals", url: "/leader/finance/approvals", icon: ClipboardCheck },
      { title: "Invoice Projects", url: "/leader/finance/invoice-projects", icon: Receipt },
      { title: "Project Billing Terms", url: "/leader/finance/project-billing-terms", icon: FileCheck },
      { title: "Invoice Status", url: "/leader/finance/invoice-status", icon: FileText },
      { title: "Manage Projects", url: "/leader/finance/manage-projects", icon: FolderKanban },
      { title: "Manage Clients", url: "/leader/finance/manage-clients", icon: Users },
      { title: "Helpdesk Tickets", url: "/leader/finance/helpdesk-tickets", icon: Ticket },
    ],
  },
  admin: {
    title: "Admin Department",
    icon: UserCog,
    items: [
      { title: "Reports", url: "/leader/admin/reports", icon: FileText },
      { title: "Approvals", url: "/leader/admin/approvals", icon: ClipboardCheck },
      { title: "Offboarding", url: "/leader/admin/offboarding", icon: UserCog },
      { title: "Team Status", url: "/leader/admin/team-status", icon: Users },
      { title: "Manage Profile", url: "/leader/admin/manage-profile", icon: BadgeCheck },
      { title: "Time Summary", url: "/leader/admin/time-summary", icon: Clock },
      { title: "Adherence Report", url: "/leader/admin/adherence-report", icon: BarChart3 },
      { title: "Assets", url: "/leader/admin/assets", icon: FolderKanban },
      { title: "Employees Data", url: "/leader/admin/employees-data", icon: Users },
      { title: "Manager Team Report", url: "/leader/admin/manager-team-report", icon: Users },
      { title: "Meal Report", url: "/leader/admin/meal-report", icon: FileText },
      { title: "Birthday Report", url: "/leader/admin/birthday-report", icon: CalendarDays },
      { title: "Tracking Report", url: "/leader/admin/tracking-report", icon: FileText },
      { title: "Helpdesk Tickets", url: "/leader/admin/helpdesk-tickets", icon: Ticket },
    ],
  },
  front_desk: {
    title: "Front Desk",
    icon: DoorOpen,
    items: [
      { title: "Reports", url: "/leader/front-desk/reports", icon: FileText },
      { title: "Approvals", url: "/leader/front-desk/approvals", icon: ClipboardCheck },
      { title: "Employee Status", url: "/leader/front-desk/employee-status", icon: Users },
    ],
  },
};

export function LeaderSidebar({ department }: LeaderSidebarProps) {
  const location = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const { getBadge } = useSidebarBadges();

  const isActiveRoute = (url: string) => location.pathname === url;
  const deptModules = departmentModules[department];

  return (
    <Sidebar collapsible="icon" className="border-r border-border/40">
      <SidebarHeader className="border-b border-border/40 bg-gradient-to-b from-primary/5 to-transparent">
        <div className="flex items-center gap-2 px-2 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/80 shadow-sm">
            <Logo className="h-5 w-5 brightness-0 invert" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col">
              <span className="font-semibold text-sm text-sidebar-foreground">PLS Leader</span>
              <span className="text-[10px] text-muted-foreground capitalize">{department} Department</span>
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
            {deptModules.title}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <Collapsible defaultOpen className="group/collapsible">
              <SidebarMenu className="space-y-1">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton tooltip={deptModules.title} className="bg-gradient-to-r from-primary/10 to-transparent rounded-lg font-medium">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/15 text-primary">
                        <deptModules.icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="flex-1 text-[13px]">{deptModules.title}</span>
                      <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="animate-accordion-down">
                    <SidebarMenu className="ml-3 mt-1 space-y-0.5 border-l border-border/50 pl-3">
                      {deptModules.items.map((item) => {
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
              <span className="text-xs font-medium text-foreground capitalize">{department} Panel</span>
              <span className="text-[10px] text-muted-foreground">Department Admin</span>
            </div>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
