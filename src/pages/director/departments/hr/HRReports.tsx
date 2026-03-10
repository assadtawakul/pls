import { useMemo, useState } from "react";
import { FileText, Search } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ReportCard } from "@/components/director/reports/ReportCard";
import { ReportModal } from "@/components/director/reports/ReportModal";
import { hrReportDefinitions, type ReportDefinition } from "@/components/director/reports/reportDefinitions";
import { useEmployees } from "@/hooks/useEmployees";

const categories = ["All", "Workforce", "Onboarding", "Leave", "Attendance", "Recognition", "Compliance", "Benefits"];

const categoryMap: Record<string, string[]> = {
  Workforce: ["hr-headcount", "hr-employee-status", "hr-employment-type", "hr-department-wise"],
  Onboarding: ["hr-onboarding-progress"],
  Leave: ["hr-leave-summary", "hr-leave-balance"],
  Attendance: ["hr-attendance-summary", "hr-late-arrivals"],
  Recognition: ["hr-stars-of-month"],
  Compliance: ["hr-penalty-summary"],
  Benefits: ["hr-insurance-coverage"],
};

function getReportCategory(reportId: string) {
  return Object.entries(categoryMap).find(([, reportIds]) => reportIds.includes(reportId))?.[0] ?? "Workforce";
}

export default function HRReports() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedReport, setSelectedReport] = useState<ReportDefinition | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { employees } = useEmployees();

  const employeeOptions = employees.map((employee) => ({
    id: employee.id,
    name: `${employee.first_name} ${employee.last_name}`,
    department: employee.department,
  }));

  const departmentOptions = useMemo(() => {
    const departments = [...new Set(employees.map((employee) => employee.department).filter(Boolean))];
    return departments.map((department) => ({
      id: department,
      name: department.charAt(0).toUpperCase() + department.slice(1),
    }));
  }, [employees]);

  const filteredReports = hrReportDefinitions.filter((report) => {
    const reportCategory = getReportCategory(report.id);
    const matchesSearch =
      report.title.toLowerCase().includes(search.toLowerCase()) ||
      report.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || reportCategory === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleReportClick = (report: ReportDefinition) => {
    setSelectedReport(report);
    setIsModalOpen(true);
  };

  return (
    <DepartmentPage
      title="HR Reports"
      description="View and generate human resources reports"
      icon={FileText}
      department="hr"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search reports..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {selectedCategory === "All" ? (
          categories
            .filter((category) => category !== "All")
            .map((category) => {
              const reports = filteredReports.filter((report) => getReportCategory(report.id) === category);
              if (reports.length === 0) return null;

              return (
                <div key={category} className="space-y-3">
                  <h3 className="text-lg font-semibold text-foreground">{category}</h3>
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
              );
            })
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredReports.map((report) => (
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
        )}

        {filteredReports.length === 0 && (
          <div className="py-12 text-center text-muted-foreground">
            <FileText className="mx-auto mb-4 h-12 w-12 opacity-50" />
            <p>No reports found matching your criteria</p>
          </div>
        )}

        {selectedReport && (
          <ReportModal
            open={isModalOpen}
            onOpenChange={setIsModalOpen}
            reportId={selectedReport.id}
            title={selectedReport.title}
            description={selectedReport.description}
            columns={selectedReport.columns}
            availableFilters={selectedReport.availableFilters}
            departments={departmentOptions}
            employees={employeeOptions}
          />
        )}
      </div>
    </DepartmentPage>
  );
}
