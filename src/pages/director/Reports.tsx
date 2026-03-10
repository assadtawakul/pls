import { useState } from "react";
import { ReportCard } from "@/components/director/reports/ReportCard";
import { ReportModal } from "@/components/director/reports/ReportModal";
import {
  reportCategories,
  reportDefinitions,
  getReportsByCategory,
  ReportDefinition,
} from "@/components/director/reports/reportDefinitions";
import { useEmployees } from "@/hooks/useEmployees";
import { useProjects } from "@/hooks/useProjects";
import { useClients } from "@/hooks/useClients";

const categoryGradients: Record<string, string> = {
  blue: "from-blue-500/10 via-blue-500/5 to-transparent border-blue-500/20",
  emerald: "from-emerald-500/10 via-emerald-500/5 to-transparent border-emerald-500/20",
  teal: "from-teal-500/10 via-teal-500/5 to-transparent border-teal-500/20",
  amber: "from-amber-500/10 via-amber-500/5 to-transparent border-amber-500/20",
  rose: "from-rose-500/10 via-rose-500/5 to-transparent border-rose-500/20",
  cyan: "from-cyan-500/10 via-cyan-500/5 to-transparent border-cyan-500/20",
};

export default function DirectorReports() {
  const [selectedReport, setSelectedReport] = useState<ReportDefinition | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const { employees } = useEmployees();
  const { projects } = useProjects();
  const { clients } = useClients();

  // Build manager options from employees with manager roles
  const managerOptions = (employees || [])
    .filter((e) => ["team_lead", "project_manager", "engagement_manager"].includes(e.employee_role || ""))
    .map((e) => ({
      id: e.id,
      name: `${e.first_name} ${e.last_name}`,
    }));

  const handleReportClick = (report: ReportDefinition) => {
    setSelectedReport(report);
    setModalOpen(true);
  };

  // Transform employees for the searchable dropdown with department info
  const employeeOptions = (employees || []).map((e) => ({
    id: e.id,
    name: `${e.first_name} ${e.last_name}`,
    department: e.department,
  }));

  const projectOptions = (projects || []).map((p) => ({
    id: p.id,
    name: p.name,
  }));

  const clientOptions = (clients || []).map((c) => ({
    id: c.id,
    name: c.name,
  }));

  const departmentOptions = [
    { id: "ops", name: "Operations" },
    { id: "hr", name: "HR" },
    { id: "accounts", name: "Accounts" },
    { id: "finance", name: "Finance" },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports Hub</h1>
        <p className="text-muted-foreground mt-1">
          View, filter, and export comprehensive reports across all departments
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border/60 bg-gradient-to-br from-primary/5 to-transparent p-4">
          <p className="text-2xl font-bold">{reportDefinitions.length}</p>
          <p className="text-xs text-muted-foreground">Total Reports</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-gradient-to-br from-blue-500/5 to-transparent p-4">
          <p className="text-2xl font-bold">{getReportsByCategory("productivity").length}</p>
          <p className="text-xs text-muted-foreground">Productivity Reports</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-gradient-to-br from-emerald-500/5 to-transparent p-4">
          <p className="text-2xl font-bold">{getReportsByCategory("projects").length}</p>
          <p className="text-xs text-muted-foreground">Project Reports</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-gradient-to-br from-amber-500/5 to-transparent p-4">
          <p className="text-2xl font-bold">{getReportsByCategory("clients").length}</p>
          <p className="text-xs text-muted-foreground">Client Reports</p>
        </div>
      </div>

      {/* Report Categories */}
      {reportCategories.map((category) => {
        const reports = getReportsByCategory(category.id);
        return (
          <section key={category.id} className="space-y-4">
            <div
              className={`rounded-xl border bg-gradient-to-r p-4 ${categoryGradients[category.color]}`}
            >
              <h2 className="text-lg font-semibold">{category.title}</h2>
              <p className="text-sm text-muted-foreground">{category.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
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
          </section>
        );
      })}

      {/* Report Modal */}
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
    </div>
  );
}
