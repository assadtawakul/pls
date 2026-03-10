import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/contexts/AuthContext";
import { GlobalPopupProvider } from "@/components/shared/GlobalPopupProvider";
import Index from "./pages/Index";
import LoginPage from "./pages/auth/LoginPage";
import SignupPage from "./pages/auth/SignupPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import EmailActionPage from "./pages/EmailActionPage";
import NotFound from "./pages/NotFound";

// Director Panel
import { DirectorLayout } from "./layouts/DirectorLayout";
import DirectorDashboard from "./pages/director/Dashboard";
import DirectorReports from "./pages/director/Reports";
import DirectorClients from "./pages/director/Clients";
import DirectorClientAnalytics from "./pages/director/ClientAnalytics";
import DirectorClientRecords from "./pages/director/ClientRecords";
import DirectorIncidents from "./pages/director/Incidents";
import DirectorActivityFeed from "./pages/director/ActivityFeed";
import DirectorEmailSettings from "./pages/director/EmailSettings";
import DirectorPublicHoliday from "./pages/director/PublicHoliday";
import DirectorTeamRequests from "./pages/director/TeamRequests";
import DirectorStarOfMonths from "./pages/director/StarOfMonths";
import DirectorAnnouncements from "./pages/director/Announcements";
import DirectorOrganogram from "./pages/director/Organogram";
import DirectorTeamFeedback from "./pages/director/TeamFeedback";
import DirectorOffBoarding from "./pages/director/OffBoarding";
import DirectorPerformanceReview from "./pages/director/PerformanceReview";
import DirectorAttendance from "./pages/director/Attendance";
import DirectorAttendanceSummary from "./pages/director/AttendanceSummary";
import DirectorTeamMembers from "./pages/director/TeamMembers";
import DirectorInvite from "./pages/director/Invite";
import DirectorAssignLeaders from "./pages/director/AssignLeaders";
import DirectorOnboarding from "./pages/director/Onboarding";
import DirectorCompanies from "./pages/director/Companies";

// Ops Department
import OpsReports from "./pages/director/departments/ops/OpsReports";
import OpsManageEmployees from "./pages/director/departments/ops/ManageEmployees";
import OpsCredentialRequest from "./pages/director/departments/ops/CredentialRequest";
import OpsEmployeeAccountsChange from "./pages/director/departments/ops/EmployeeAccountsChange";
import OpsManageProjects from "./pages/director/departments/ops/ManageProjects";
import OpsManageClients from "./pages/director/departments/ops/ManageClients";
import OpsManageTeams from "./pages/director/departments/ops/ManageTeams";
import OpsDefineSkills from "./pages/director/departments/ops/DefineSkills";

import OpsEmployeeTag from "./pages/director/departments/ops/EmployeeTag";
import OpsHelpdeskManagement from "./pages/director/departments/ops/HelpdeskManagement";
import OpsHelpdeskTickets from "./pages/director/departments/ops/HelpdeskTickets";
import OpsOnboardingManagement from "./pages/director/departments/ops/OnboardingManagement";
import OpsOffboardingManagement from "./pages/director/departments/ops/OffboardingManagement";
import OpsEmployeeFeedback from "./pages/director/departments/ops/EmployeeFeedback";
import OpsProjectRequests from "./pages/director/departments/ops/ProjectRequests";
import OpsInternalProjects from "./pages/director/departments/ops/InternalProjects";
import OpsResourceShiftRequests from "./pages/director/departments/ops/ResourceShiftRequests";
import OpsEmailConfigurations from "./pages/director/departments/ops/EmailConfigurations";
import OpsDeviceApiKeys from "./pages/director/departments/ops/DeviceApiKeys";
import OpsDeviceSyncLogs from "./pages/director/departments/ops/DeviceSyncLogs";
import ResourceRequests from "./pages/director/resource-planning/ResourceRequests";
import EmployeeTechStack from "./pages/director/resource-planning/EmployeeTechStack";
import EngagementReport from "./pages/director/resource-planning/EngagementReport";
import ManagerSnapshot from "./pages/director/resource-planning/ManagerSnapshot";
import TaskLogs from "./pages/director/resource-planning/TaskLogs";
import ProjectStats from "./pages/director/resource-planning/ProjectStats";
import EmployeeVisibility from "./pages/director/resource-planning/EmployeeVisibility";

// HR Department
import HRReports from "./pages/director/departments/hr/HRReports";
import HRManageEmployees from "./pages/director/departments/hr/ManageEmployees";
import HRManageTeams from "./pages/director/departments/hr/ManageTeams";
import HRSetPenalties from "./pages/director/departments/hr/SetPenalties";
import HRMarkPublicHolidays from "./pages/director/departments/hr/MarkPublicHolidays";
import HREmployeeStatus from "./pages/director/departments/hr/EmployeeStatus";
import HRManageAdherence from "./pages/director/departments/hr/ManageAdherence";
import HRStarsOfMonths from "./pages/director/departments/hr/StarsOfMonths";
import HREmploymentStatus from "./pages/director/departments/hr/EmploymentStatus";
import HRAnnouncements from "./pages/director/departments/hr/Announcements";
import HRRequests from "./pages/director/departments/hr/Requests";
import HRInsurance from "./pages/director/departments/hr/Insurance";
import HRRemoveTags from "./pages/director/departments/hr/RemoveTags";
import HREngagementTypes from "./pages/director/departments/hr/EngagementTypes";
import HRPlaybook from "./pages/director/departments/hr/Playbook";
import HROffboarding from "./pages/director/departments/hr/Offboarding";
import HRHelpdeskTickets from "./pages/director/departments/hr/HelpdeskTickets";
import HRGeneralFeedback from "./pages/director/departments/hr/GeneralFeedback";

// Shared Playbook Reader
import { PlaybookReader } from "./components/shared/PlaybookReader";

// Accounts Department
import AccountsReports from "./pages/director/departments/accounts/AccountsReports";
import AccountsViewProfiles from "./pages/director/departments/accounts/ViewProfiles";
import AccountsLeaveQuota from "./pages/director/departments/accounts/LeaveQuota";
import AccountsMarriageBonus from "./pages/director/departments/accounts/MarriageBonus";
import AccountsReferralBonus from "./pages/director/departments/accounts/ReferralBonus";
import AccountsHelpdeskTickets from "./pages/director/departments/accounts/HelpdeskTickets";

// Finance Department
import FinanceInvoiceProjects from "./pages/director/departments/finance/InvoiceProjects";
import FinanceProjectBillingTerms from "./pages/director/departments/finance/ProjectBillingTerms";
import FinanceInvoiceStatus from "./pages/director/departments/finance/InvoiceStatus";
import FinanceManageProjects from "./pages/director/departments/finance/ManageProjects";
import FinanceManageClients from "./pages/director/departments/finance/ManageClients";
import FinanceHelpdeskTickets from "./pages/director/departments/finance/HelpdeskTickets";

// Admin Department
import AdminOffBoarding from "./pages/director/departments/admin/OffBoarding";
import AdminTeamStatus from "./pages/director/departments/admin/TeamStatus";
import AdminManageProfile from "./pages/director/departments/admin/ManageProfile";
import AdminTimeSummary from "./pages/director/departments/admin/TimeSummary";
import AdminAdherenceReport from "./pages/director/departments/admin/AdherenceReport";
import AdminAssets from "./pages/director/departments/admin/Assets";
import AdminAssetDetail from "./pages/director/departments/admin/AssetDetail";
import AdminEmployeesData from "./pages/director/departments/admin/EmployeesData";
import AdminManagerTeamReport from "./pages/director/departments/admin/ManagerTeamReport";
import AdminMealReport from "./pages/director/departments/admin/MealReport";
import AdminBirthdayReport from "./pages/director/departments/admin/BirthdayReport";
import AdminTrackingReport from "./pages/director/departments/admin/TrackingReport";
import AdminHelpdeskTickets from "./pages/director/departments/admin/HelpdeskTickets";

// Leader Panel Helpdesk
import LeaderHelpdeskTickets from "./pages/leader/HelpdeskTickets";

// Front Desk Department
import FrontDeskEmployeeStatus from "./pages/director/departments/front-desk/EmployeeStatus";

// Professional/Employee Panel
import { ProfessionalLayout } from "./layouts/ProfessionalLayout";
import EmployeeHome from "./pages/employee/Home";
import EmployeeAttendance from "./pages/employee/Attendance";
import EmployeeAdherence from "./pages/employee/Adherence";
import EmployeeGoals from "./pages/employee/Goals";
import EmployeeTimesheet from "./pages/employee/Timesheet";
import EmployeeReports from "./pages/employee/Reports";
import EmployeeSubmitReport from "./pages/employee/SubmitReport";
import EmployeeAnnouncements from "./pages/employee/Announcements";
import EmployeeProfile from "./pages/employee/Profile";
import EmployeeStars from "./pages/employee/Stars";
import EmployeeFeedback from "./pages/employee/Feedback";
import EmployeeProjects from "./pages/employee/Projects";
import EmployeeRequests from "./pages/employee/Requests";
import EmployeeHelpdesk from "./pages/employee/Helpdesk";
import EmployeeSettings from "./pages/employee/Settings";
import EmployeeMyAssets from "./pages/employee/MyAssets";

// Director - Organization Settings
import DirectorOrganizationSettings from "./pages/director/OrganizationSettings";
import DirectorDepartmentManagement from "./pages/director/DepartmentManagement";

// Leader Panel
import LeaderTeamDashboard from "./pages/leader/TeamDashboard";
import LeaderApprovals from "./pages/leader/Approvals";
import OpsApprovals from "./pages/leader/OpsApprovals";
import { LeaderLayout } from "./layouts/LeaderLayout";

// Manager Panel (EM/PM/TPM)
import { ManagerLayout } from "./layouts/ManagerLayout";
import ManagerDashboard from "./pages/manager/Dashboard";
import ManagerOrganogram from "./pages/manager/Organogram";
import ManagerTeamFeedback from "./pages/manager/TeamFeedback";
import ManagerAnatomy from "./pages/manager/Anatomy";
import ManagerReports from "./pages/manager/Reports";
import ManagerUpsell from "./pages/manager/Upsell";
import ManagerLogIncident from "./pages/manager/LogIncident";
import ManagerActivities from "./pages/manager/Activities";
import ManagerRequests from "./pages/manager/Requests";
import ManagerProjects from "./pages/manager/Projects";
import ManagerOffboarding from "./pages/manager/Offboarding";

// PMO Panel
import { PmoLayout } from "./layouts/PmoLayout";
import PmoDashboard from "./pages/pmo/Dashboard";
import PMAuditCriteria from "./pages/pmo/PMAuditCriteria";
import PMOverallSummary from "./pages/pmo/PMOverallSummary";
import QAAuditCriteria from "./pages/pmo/QAAuditCriteria";
import QAOverallSummary from "./pages/pmo/QAOverallSummary";
import HistoricalAudits from "./pages/pmo/HistoricalAudits";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <TooltipProvider>
          <GlobalPopupProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
            <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/email-action" element={<EmailActionPage />} />
            
            {/* Director Panel Routes */}
            <Route path="/director" element={<DirectorLayout />}>
              <Route index element={<Navigate to="/director/dashboard" replace />} />
              <Route path="dashboard" element={<DirectorDashboard />} />
              <Route path="reports" element={<DirectorReports />} />
              <Route path="email-settings" element={<DirectorEmailSettings />} />
              <Route path="clients" element={<DirectorClients />} />
              <Route path="client-analytics" element={<DirectorClientAnalytics />} />
              <Route path="client-records" element={<DirectorClientRecords />} />
              <Route path="incidents" element={<DirectorIncidents />} />
              <Route path="activity-feed" element={<DirectorActivityFeed />} />
              <Route path="public-holiday" element={<DirectorPublicHoliday />} />
              <Route path="team-requests" element={<DirectorTeamRequests />} />
              <Route path="star-of-months" element={<DirectorStarOfMonths />} />
              <Route path="announcements" element={<DirectorAnnouncements />} />
              <Route path="organogram" element={<DirectorOrganogram />} />
              <Route path="team-feedback" element={<DirectorTeamFeedback />} />
              <Route path="off-boarding" element={<DirectorOffBoarding />} />
              <Route path="performance-review" element={<DirectorPerformanceReview />} />
              <Route path="assign-system-roles" element={<DirectorAssignLeaders />} />
              <Route path="attendance" element={<DirectorAttendance />} />
              <Route path="attendance-summary" element={<DirectorAttendanceSummary />} />
              <Route path="team-members" element={<DirectorTeamMembers />} />
              <Route path="invite" element={<DirectorInvite />} />
              <Route path="onboarding" element={<DirectorOnboarding />} />
              <Route path="organization-settings" element={<DirectorOrganizationSettings />} />
              <Route path="companies" element={<DirectorCompanies />} />
              {/* Ops Department */}
              <Route path="ops/reports" element={<OpsReports />} />
              <Route path="ops/manage-employees" element={<OpsManageEmployees />} />
              <Route path="ops/credential-request" element={<OpsCredentialRequest />} />
              <Route path="ops/employee-accounts-change" element={<OpsEmployeeAccountsChange />} />
              <Route path="ops/manage-projects" element={<OpsManageProjects />} />
              <Route path="ops/manage-clients" element={<OpsManageClients />} />
              <Route path="ops/manage-teams" element={<OpsManageTeams />} />
              <Route path="ops/define-skills" element={<OpsDefineSkills />} />
              <Route path="ops/employee-tag" element={<OpsEmployeeTag />} />
              <Route path="ops/helpdesk-management" element={<OpsHelpdeskManagement />} />
              <Route path="ops/helpdesk-tickets" element={<OpsHelpdeskTickets />} />
              <Route path="ops/onboarding-management" element={<OpsOnboardingManagement />} />
              <Route path="ops/offboarding-management" element={<OpsOffboardingManagement />} />
              <Route path="ops/employee-feedback" element={<OpsEmployeeFeedback />} />
              <Route path="ops/project-requests" element={<OpsProjectRequests />} />
              <Route path="ops/internal-projects" element={<OpsInternalProjects />} />
              <Route path="ops/resource-shift-requests" element={<OpsResourceShiftRequests />} />
              <Route path="ops/email-configurations" element={<OpsEmailConfigurations />} />
              {/* Resource Planning */}
              <Route path="resource-planning/requests" element={<ResourceRequests />} />
              <Route path="resource-planning/tech-stack" element={<EmployeeTechStack />} />
              <Route path="resource-planning/engagement-report" element={<EngagementReport />} />
              <Route path="resource-planning/manager-snapshot" element={<ManagerSnapshot />} />
              <Route path="resource-planning/task-logs" element={<TaskLogs />} />
              <Route path="resource-planning/project-stats" element={<ProjectStats />} />
              <Route path="resource-planning/employee-visibility" element={<EmployeeVisibility />} />
              {/* HR Department */}
              <Route path="hr/reports" element={<HRReports />} />
              <Route path="hr/playbook" element={<HRPlaybook />} />
              <Route path="hr/manage-employees" element={<HRManageEmployees />} />
              <Route path="hr/manage-teams" element={<HRManageTeams />} />
              <Route path="hr/set-penalties" element={<HRSetPenalties />} />
              <Route path="hr/mark-public-holidays" element={<HRMarkPublicHolidays />} />
              <Route path="hr/employee-status" element={<HREmployeeStatus />} />
              <Route path="hr/manage-adherence" element={<HRManageAdherence />} />
              <Route path="hr/stars-of-months" element={<HRStarsOfMonths />} />
              <Route path="hr/employment-status" element={<HREmploymentStatus />} />
              <Route path="hr/announcements" element={<HRAnnouncements />} />
              <Route path="hr/requests" element={<HRRequests />} />
              <Route path="hr/insurance" element={<HRInsurance />} />
              <Route path="hr/remove-tags" element={<HRRemoveTags />} />
              <Route path="hr/engagement-types" element={<HREngagementTypes />} />
              <Route path="hr/offboarding" element={<HROffboarding />} />
              <Route path="hr/helpdesk-tickets" element={<HRHelpdeskTickets />} />
              <Route path="hr/general-feedback" element={<HRGeneralFeedback />} />
              <Route path="hr/leave-management" element={<AccountsLeaveQuota />} />
              <Route path="hr/departments" element={<DirectorDepartmentManagement />} />
              <Route path="hr/device-api-keys" element={<OpsDeviceApiKeys />} />
              <Route path="hr/device-sync-logs" element={<OpsDeviceSyncLogs />} />
              
              {/* Accounts Department */}
              <Route path="accounts/reports" element={<AccountsReports />} />
              <Route path="accounts/view-profiles" element={<AccountsViewProfiles />} />
              <Route path="accounts/leave-quota" element={<AccountsLeaveQuota />} />
              <Route path="accounts/marriage-bonus" element={<AccountsMarriageBonus />} />
              <Route path="accounts/referral-bonus" element={<AccountsReferralBonus />} />
              <Route path="accounts/helpdesk-tickets" element={<AccountsHelpdeskTickets />} />
              
              {/* Finance Department */}
              <Route path="finance/invoice-projects" element={<FinanceInvoiceProjects />} />
              <Route path="finance/project-billing-terms" element={<FinanceProjectBillingTerms />} />
              <Route path="finance/invoice-status" element={<FinanceInvoiceStatus />} />
              <Route path="finance/manage-projects" element={<FinanceManageProjects />} />
              <Route path="finance/manage-clients" element={<FinanceManageClients />} />
              <Route path="finance/helpdesk-tickets" element={<FinanceHelpdeskTickets />} />
              
              {/* Admin Department */}
              <Route path="admin/offboarding" element={<AdminOffBoarding />} />
              <Route path="admin/team-status" element={<AdminTeamStatus />} />
              <Route path="admin/manage-profile" element={<AdminManageProfile />} />
              <Route path="admin/time-summary" element={<AdminTimeSummary />} />
              <Route path="admin/adherence-report" element={<AdminAdherenceReport />} />
              <Route path="admin/assets" element={<AdminAssets />} />
              <Route path="admin/assets/:id" element={<AdminAssetDetail />} />
              <Route path="admin/employees-data" element={<AdminEmployeesData />} />
              <Route path="admin/manager-team-report" element={<AdminManagerTeamReport />} />
              <Route path="admin/meal-report" element={<AdminMealReport />} />
              <Route path="admin/birthday-report" element={<AdminBirthdayReport />} />
              <Route path="admin/tracking-report" element={<AdminTrackingReport />} />
              <Route path="admin/helpdesk-tickets" element={<AdminHelpdeskTickets />} />
            </Route>

            {/* Professional/Employee Panel Routes */}
            <Route path="/employee" element={<ProfessionalLayout />}>
              <Route index element={<Navigate to="/employee/home" replace />} />
              <Route path="home" element={<EmployeeHome />} />
              <Route path="attendance" element={<EmployeeAttendance />} />
              <Route path="adherence" element={<EmployeeAdherence />} />
              <Route path="goals" element={<EmployeeGoals />} />
              <Route path="projects" element={<EmployeeProjects />} />
              <Route path="timesheet" element={<EmployeeTimesheet />} />
              <Route path="reports" element={<EmployeeReports />} />
              <Route path="submit-report" element={<EmployeeSubmitReport />} />
              <Route path="requests" element={<EmployeeRequests />} />
              <Route path="announcements" element={<EmployeeAnnouncements />} />
              <Route path="profile" element={<EmployeeProfile />} />
              <Route path="stars" element={<EmployeeStars />} />
              <Route path="feedback" element={<EmployeeFeedback />} />
              <Route path="helpdesk" element={<EmployeeHelpdesk />} />
              <Route path="settings" element={<EmployeeSettings />} />
              <Route path="playbook" element={<PlaybookReader canEdit={false} />} />
              <Route path="my-assets" element={<EmployeeMyAssets />} />
            </Route>

            {/* Leader Panel Routes - Professional + Department modules */}
            <Route path="/leader" element={<LeaderLayout />}>
              <Route index element={<Navigate to="/leader/home" replace />} />
              {/* Professional modules */}
              <Route path="home" element={<EmployeeHome />} />
              <Route path="team-dashboard" element={<LeaderTeamDashboard />} />
              <Route path="attendance" element={<EmployeeAttendance />} />
              <Route path="adherence" element={<EmployeeAdherence />} />
              <Route path="goals" element={<EmployeeGoals />} />
              <Route path="projects" element={<EmployeeProjects />} />
              <Route path="timesheet" element={<EmployeeTimesheet />} />
              <Route path="reports" element={<EmployeeReports />} />
              <Route path="submit-report" element={<EmployeeSubmitReport />} />
              <Route path="requests" element={<EmployeeRequests />} />
              <Route path="announcements" element={<EmployeeAnnouncements />} />
              <Route path="profile" element={<EmployeeProfile />} />
              <Route path="stars" element={<EmployeeStars />} />
              <Route path="feedback" element={<EmployeeFeedback />} />
              <Route path="helpdesk" element={<EmployeeHelpdesk />} />
              <Route path="settings" element={<EmployeeSettings />} />
              <Route path="playbook" element={<PlaybookReader canEdit={false} />} />
              <Route path="my-assets" element={<EmployeeMyAssets />} />
              
              {/* Ops Department - for Ops leaders */}
              <Route path="ops/reports" element={<OpsReports />} />
              <Route path="ops/approvals" element={<OpsApprovals />} />
              <Route path="ops/department-management" element={<DirectorDepartmentManagement />} />
              <Route path="ops/manage-employees" element={<OpsManageEmployees />} />
              <Route path="ops/credential-request" element={<OpsCredentialRequest />} />
              <Route path="ops/employee-accounts-change" element={<OpsEmployeeAccountsChange />} />
              <Route path="ops/manage-projects" element={<OpsManageProjects />} />
              <Route path="ops/manage-clients" element={<OpsManageClients />} />
              <Route path="ops/manage-teams" element={<OpsManageTeams />} />
              <Route path="ops/define-skills" element={<OpsDefineSkills />} />
              
              <Route path="ops/employee-tag" element={<OpsEmployeeTag />} />
              <Route path="ops/employee-feedback" element={<OpsEmployeeFeedback />} />
              <Route path="ops/helpdesk-tickets" element={<OpsHelpdeskTickets />} />
              <Route path="ops/onboarding-management" element={<OpsOnboardingManagement />} />
              <Route path="ops/offboarding-management" element={<OpsOffboardingManagement />} />
              <Route path="ops/internal-projects" element={<OpsInternalProjects />} />
              <Route path="ops/project-requests" element={<OpsProjectRequests />} />
              <Route path="ops/resource-shift-requests" element={<OpsResourceShiftRequests />} />
              <Route path="ops/email-configurations" element={<OpsEmailConfigurations />} />
              <Route path="ops/helpdesk-management" element={<OpsHelpdeskManagement />} />
              
              {/* HR Department - for HR leaders */}
              <Route path="hr/reports" element={<HRReports />} />
              <Route path="hr/approvals" element={<LeaderApprovals department="hr" />} />
              <Route path="hr/manage-employees" element={<HRManageEmployees />} />
              <Route path="hr/manage-teams" element={<HRManageTeams />} />
              <Route path="hr/set-penalties" element={<HRSetPenalties />} />
              <Route path="hr/mark-public-holidays" element={<HRMarkPublicHolidays />} />
              <Route path="hr/employee-status" element={<HREmployeeStatus />} />
              <Route path="hr/manage-adherence" element={<HRManageAdherence />} />
              <Route path="hr/stars-of-months" element={<HRStarsOfMonths />} />
              <Route path="hr/employment-status" element={<HREmploymentStatus />} />
              <Route path="hr/announcements" element={<HRAnnouncements />} />
              <Route path="hr/requests" element={<HRRequests />} />
              <Route path="hr/insurance" element={<HRInsurance />} />
              <Route path="hr/remove-tags" element={<HRRemoveTags />} />
              <Route path="hr/engagement-types" element={<HREngagementTypes />} />
              <Route path="hr/general-feedback" element={<HRGeneralFeedback />} />
              <Route path="hr/helpdesk-tickets" element={<HRHelpdeskTickets />} />
              <Route path="hr/leave-management" element={<AccountsLeaveQuota />} />
              
              {/* Accounts Department - for Accounts leaders */}
              <Route path="accounts/reports" element={<AccountsReports />} />
              <Route path="accounts/approvals" element={<LeaderApprovals department="accounts" />} />
              <Route path="accounts/view-profiles" element={<AccountsViewProfiles />} />
              <Route path="accounts/leave-quota" element={<AccountsLeaveQuota />} />
              <Route path="accounts/marriage-bonus" element={<AccountsMarriageBonus />} />
              <Route path="accounts/referral-bonus" element={<AccountsReferralBonus />} />
              <Route path="accounts/helpdesk-tickets" element={<AccountsHelpdeskTickets />} />
              
              {/* Finance Department - for Finance leaders */}
              <Route path="finance/reports" element={<FinanceInvoiceStatus />} />
              <Route path="finance/approvals" element={<LeaderApprovals department="finance" />} />
              <Route path="finance/invoice-projects" element={<FinanceInvoiceProjects />} />
              <Route path="finance/project-billing-terms" element={<FinanceProjectBillingTerms />} />
              <Route path="finance/invoice-status" element={<FinanceInvoiceStatus />} />
              <Route path="finance/manage-projects" element={<FinanceManageProjects />} />
              <Route path="finance/manage-clients" element={<FinanceManageClients />} />
              <Route path="finance/helpdesk-tickets" element={<FinanceHelpdeskTickets />} />
              
              {/* Admin Department - for Admin leaders */}
              <Route path="admin/reports" element={<AdminAdherenceReport />} />
              <Route path="admin/approvals" element={<LeaderApprovals department="admin" />} />
              <Route path="admin/offboarding" element={<AdminOffBoarding />} />
              <Route path="admin/team-status" element={<AdminTeamStatus />} />
              <Route path="admin/manage-profile" element={<AdminManageProfile />} />
              <Route path="admin/time-summary" element={<AdminTimeSummary />} />
              <Route path="admin/adherence-report" element={<AdminAdherenceReport />} />
              <Route path="admin/assets" element={<AdminAssets />} />
              <Route path="admin/employees-data" element={<AdminEmployeesData />} />
              <Route path="admin/manager-team-report" element={<AdminManagerTeamReport />} />
              <Route path="admin/meal-report" element={<AdminMealReport />} />
              <Route path="admin/birthday-report" element={<AdminBirthdayReport />} />
              <Route path="admin/tracking-report" element={<AdminTrackingReport />} />
              <Route path="admin/helpdesk-tickets" element={<AdminHelpdeskTickets />} />
              
              {/* HR Department - additional routes */}
              <Route path="hr/playbook" element={<HRPlaybook />} />
              <Route path="hr/offboarding" element={<HROffboarding />} />
              <Route path="hr/departments" element={<DirectorDepartmentManagement />} />
              <Route path="playbook" element={<PlaybookReader canEdit={false} />} />
              
              {/* Front Desk Department - for Front Desk leaders */}
              <Route path="front-desk/reports" element={<FrontDeskEmployeeStatus />} />
              <Route path="front-desk/approvals" element={<LeaderApprovals department="front_desk" />} />
              <Route path="front-desk/employee-status" element={<FrontDeskEmployeeStatus />} />
            </Route>

            {/* Manager Panel Routes (EM/PM/TPM) */}
            <Route path="/manager" element={<ManagerLayout />}>
              <Route index element={<Navigate to="/manager/home" replace />} />
              {/* Professional modules */}
              <Route path="home" element={<EmployeeHome />} />
              <Route path="attendance" element={<EmployeeAttendance />} />
              <Route path="adherence" element={<EmployeeAdherence />} />
              <Route path="goals" element={<EmployeeGoals />} />
              <Route path="projects" element={<EmployeeProjects />} />
              <Route path="timesheet" element={<EmployeeTimesheet />} />
              <Route path="reports" element={<EmployeeReports />} />
              <Route path="submit-report" element={<EmployeeSubmitReport />} />
              <Route path="requests" element={<EmployeeRequests />} />
              <Route path="announcements" element={<EmployeeAnnouncements />} />
              <Route path="profile" element={<EmployeeProfile />} />
              <Route path="stars" element={<EmployeeStars />} />
              <Route path="feedback" element={<EmployeeFeedback />} />
              <Route path="helpdesk" element={<EmployeeHelpdesk />} />
              <Route path="settings" element={<EmployeeSettings />} />
              <Route path="playbook" element={<PlaybookReader canEdit={false} />} />
              <Route path="my-assets" element={<EmployeeMyAssets />} />
              
              {/* Manager-specific modules */}
              <Route path="dashboard" element={<ManagerDashboard />} />
              <Route path="organogram" element={<ManagerOrganogram />} />
              <Route path="team-feedback" element={<ManagerTeamFeedback />} />
              <Route path="anatomy" element={<ManagerAnatomy />} />
              <Route path="manager-reports" element={<ManagerReports />} />
              <Route path="upsell" element={<ManagerUpsell />} />
              <Route path="log-incident" element={<ManagerLogIncident />} />
              <Route path="activities" element={<ManagerActivities />} />
              <Route path="manager-requests" element={<ManagerRequests />} />
              <Route path="manager-projects" element={<ManagerProjects />} />
              <Route path="offboarding" element={<ManagerOffboarding />} />
            </Route>

            {/* PMO Panel Routes */}
            <Route path="/pmo" element={<PmoLayout />}>
              <Route index element={<Navigate to="/pmo/dashboard" replace />} />
              {/* Professional modules */}
              <Route path="home" element={<EmployeeHome />} />
              <Route path="attendance" element={<EmployeeAttendance />} />
              <Route path="adherence" element={<EmployeeAdherence />} />
              <Route path="goals" element={<EmployeeGoals />} />
              <Route path="projects" element={<EmployeeProjects />} />
              <Route path="timesheet" element={<EmployeeTimesheet />} />
              <Route path="reports" element={<EmployeeReports />} />
              <Route path="submit-report" element={<EmployeeSubmitReport />} />
              <Route path="requests" element={<EmployeeRequests />} />
              <Route path="announcements" element={<EmployeeAnnouncements />} />
              <Route path="profile" element={<EmployeeProfile />} />
              <Route path="stars" element={<EmployeeStars />} />
              <Route path="feedback" element={<EmployeeFeedback />} />
              <Route path="helpdesk" element={<EmployeeHelpdesk />} />
              <Route path="settings" element={<EmployeeSettings />} />
              <Route path="playbook" element={<PlaybookReader canEdit={false} />} />
              <Route path="my-assets" element={<EmployeeMyAssets />} />
              {/* PMO modules */}
              <Route path="dashboard" element={<PmoDashboard />} />
              <Route path="pm-audit" element={<PMAuditCriteria />} />
              <Route path="pm-summary" element={<PMOverallSummary />} />
              <Route path="qa-audit" element={<QAAuditCriteria />} />
              <Route path="qa-summary" element={<QAOverallSummary />} />
              <Route path="history" element={<HistoricalAudits />} />
            </Route>
            
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
          </GlobalPopupProvider>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
