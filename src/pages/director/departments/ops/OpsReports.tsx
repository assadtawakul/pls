import { useState } from "react";
import { FileText, Search } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReportCard } from "@/components/director/reports/ReportCard";
import { ReportModal } from "@/components/director/reports/ReportModal";
import {
  getReportsByCategory,
  reportCategories,
  type ReportDefinition,
} from "@/components/director/reports/reportDefinitions";
import { EditableTaskLogModal } from "@/components/ops/EditableTaskLogModal";
import { useEmployees } from "@/hooks/useEmployees";
import { useProjects } from "@/hooks/useProjects";
import { useClients } from "@/hooks/useClients";
import { Clock } from "lucide-react";

const taskLogReport: ReportDefinition = {
  id: "task-log-summary",
  title: "Task Log Summary",
  description: "Review and edit task logs per employee.",
  icon: Clock,
  color: "blue",
  category: "productivity",
  availableFilters: ["department", "employee"],
  columns: [
    { header: "Employee", key: "employee_name" },
    { header: "Department", key: "department" },
    { header: "Tasks Completed", key: "tasks_completed" },
    { header: "Hours Logged", key: "hours_logged" },
  ],
};

const categoryLabelOverrides: Record<string, string> = {
  productivity: "Productivity / Adherence",
  clients: "Clients Reports",
  projects: "Projects Reports",
  managers: "Managers Reports",
  employees: "Employees Reports",
};

function getOpsReportsByCategory(categoryId: string) {
  const sharedReports = getReportsByCategory(categoryId);

  if (categoryId === "productivity") {
    return [taskLogReport, ...sharedReports];
  }

  return sharedReports;
}

export default function OpsReports() {
  const { employees } = useEmployees();
  const { projects } = useProjects();
  const { clients } = useClients();

  const [selectedReport, setSelectedReport] = useState<ReportDefinition | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [taskLogModalOpen, setTaskLogModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState(reportCategories[0]?.id ?? "productivity");

  const handleReportClick = (report: ReportDefinition) => {
    if (report.id === "task-log-summary") {
      setTaskLogModalOpen(true);
      return;
    }

    setSelectedReport(report);
    setModalOpen(true);
  };

  const employeeOptions = (employees || []).map((employee) => ({
    id: employee.id,
    name: `${employee.first_name} ${employee.last_name}`,
    department: employee.department,
  }));

  const managerOptions = (employees || [])
    .filter((employee) =>
      ["team_lead", "project_manager", "engagement_manager", "trainee_project_manager"].includes(
        employee.employee_role || ""
      )
    )
    .map((employee) => ({
      id: employee.id,
      name: `${employee.first_name} ${employee.last_name}`,
    }));

  const projectOptions = (projects || []).map((project) => ({
    id: project.id,
    name: project.name,
  }));

  const clientOptions = (clients || []).map((client) => ({
    id: client.id,
    name: client.name,
  }));

  const departmentOptions = [
    { id: "ops", name: "Operations" },
    { id: "hr", name: "HR" },
    { id: "accounts", name: "Accounts" },
    { id: "finance", name: "Finance" },
    { id: "admin", name: "Admin" },
    { id: "front_desk", name: "Front Desk" },
  ];

  const normalizedSearch = search.trim().toLowerCase();
  const allMatchingReports = normalizedSearch
    ? reportCategories.flatMap((category) =>
        getOpsReportsByCategory(category.id)
          .filter(
            (report) =>
              report.title.toLowerCase().includes(normalizedSearch) ||
              report.description.toLowerCase().includes(normalizedSearch)
          )
          .map((report) => ({
            ...report,
            categoryLabel: categoryLabelOverrides[category.id] ?? category.title,
          }))
      )
    : [];

  return (
    <DepartmentPage
      title="Ops Reports"
      description="View operational and productivity reports"
      icon={FileText}
      department="ops"
    >
      <div className="space-y-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search reports..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-10"
          />
        </div>

        {normalizedSearch ? (
          <div className="mt-6 space-y-6">
            {allMatchingReports.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <FileText className="mx-auto mb-4 h-12 w-12 opacity-50" />
                <p>No reports found matching “{search}”</p>
              </div>
            ) : (
              Object.entries(
                allMatchingReports.reduce((groups, report) => {
                  if (!groups[report.categoryLabel]) {
                    groups[report.categoryLabel] = [];
                  }

                  groups[report.categoryLabel].push(report);
                  return groups;
                }, {} as Record<string, typeof allMatchingReports>)
              ).map(([categoryLabel, reports]) => (
                <div key={categoryLabel}>
                  <h3 className="mb-3 text-sm font-semibold text-muted-foreground">{categoryLabel}</h3>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {reports.map((report) => (
                      <ReportCard
                        key={report.id}
                        title={report.title}
                        description={report.description}
                        icon={report.icon}
                        color={report.color}
                        onClick={() => handleReportClick(report)}
                      />
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <Tabs value={activeCategory} onValueChange={setActiveCategory}>
            <TabsList className="flex h-auto flex-wrap gap-1 bg-muted/50 p-1">
              {reportCategories.map((category) => (
                <TabsTrigger
                  key={category.id}
                  value={category.id}
                  className="flex items-center gap-2 text-xs sm:text-sm"
                >
                  <span className="hidden sm:inline">
                    {categoryLabelOverrides[category.id] ?? category.title}
                  </span>
                  <span className="sm:hidden">{category.title}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            {reportCategories.map((category) => {
              const reports = getOpsReportsByCategory(category.id);

              return (
                <TabsContent key={category.id} value={category.id} className="mt-6">
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {reports.map((report) => (
                      <ReportCard
                        key={report.id}
                        title={report.title}
                        description={report.description}
                        icon={report.icon}
                        color={report.color}
                        onClick={() => handleReportClick(report)}
                      />
                    ))}
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        )}

        {selectedReport && (
          <ReportModal
            open={modalOpen}
            onOpenChange={setModalOpen}
            reportId={selectedReport.id}
            title={selectedReport.title}
            description={selectedReport.description}
            columns={selectedReport.columns}
            availableFilters={selectedReport.availableFilters}
            departments={departmentOptions}
            employees={employeeOptions}
            projects={projectOptions}
            clients={clientOptions}
            managers={managerOptions}
          />
        )}

        <EditableTaskLogModal open={taskLogModalOpen} onOpenChange={setTaskLogModalOpen} />
      </div>
    </DepartmentPage>
  );
}
