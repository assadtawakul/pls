import { useMemo, useState } from "react";
import {
  CalendarDays,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ReportCard } from "@/components/director/reports/ReportCard";
import { ReportModal } from "@/components/director/reports/ReportModal";
import { Skeleton } from "@/components/ui/skeleton";
import { accountsReportDefinitions, type ReportDefinition } from "@/components/director/reports/reportDefinitions";
import { useEmployees } from "@/hooks/useEmployees";
import { useExportData } from "@/hooks/useExportData";
import { useLeaveQuota } from "@/hooks/useLeaveQuota";
import { useMarriageBonuses } from "@/hooks/useMarriageBonuses";
import { useReferralBonuses } from "@/hooks/useReferralBonuses";
import { toast } from "sonner";

export default function AccountsReports() {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedReport, setSelectedReport] = useState<ReportDefinition | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { leaveQuotas, isLoading: leaveLoading, stats: leaveStats } = useLeaveQuota(selectedYear);
  const { stats: marriageStats, isLoading: marriageLoading } = useMarriageBonuses();
  const { stats: referralStats, isLoading: referralLoading } = useReferralBonuses();
  const { employees, isLoading: employeesLoading } = useEmployees();
  const { exportToPDF, exportToExcel, exportToCSV } = useExportData();

  const isLoading = leaveLoading || marriageLoading || referralLoading || employeesLoading;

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

  const filteredReports = accountsReportDefinitions.filter((report) => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return true;
    return report.title.toLowerCase().includes(query) || report.description.toLowerCase().includes(query);
  });

  const leaveByDepartment = ["ops", "hr", "accounts", "finance"]
    .map((department) => {
      const departmentQuotas = leaveQuotas?.filter((quota) => quota.employee?.department === department) || [];
      return {
        name: department.toUpperCase(),
        annual: departmentQuotas.reduce((total, quota) => total + quota.used_annual, 0),
        sick: departmentQuotas.reduce((total, quota) => total + quota.used_sick, 0),
        casual: departmentQuotas.reduce((total, quota) => total + quota.used_casual, 0),
      };
    })
    .filter((item) => item.annual > 0 || item.sick > 0 || item.casual > 0);

  const bonusDistribution = [
    { name: "Marriage", value: marriageStats.paidAmount, color: "hsl(var(--chart-1))" },
    { name: "Referral", value: referralStats.paidAmount, color: "hsl(var(--chart-2))" },
  ];

  const marriageStatusData = [
    { name: "Pending", value: marriageStats.pending, color: "hsl(var(--chart-3))" },
    { name: "Approved", value: marriageStats.approved, color: "hsl(var(--chart-4))" },
    { name: "Paid", value: marriageStats.paid, color: "hsl(var(--chart-1))" },
  ].filter((item) => item.value > 0);

  const referralStatusData = [
    { name: "Pending", value: referralStats.pending, color: "hsl(var(--chart-3))" },
    { name: "Approved", value: referralStats.approved, color: "hsl(var(--chart-4))" },
    { name: "Paid", value: referralStats.paid, color: "hsl(var(--chart-1))" },
  ].filter((item) => item.value > 0);

  const handleFinancialExport = (type: "pdf" | "excel" | "csv") => {
    const data = [
      { category: "Leave Stats", metric: "Total Employees with Quota", value: leaveStats.totalEmployees },
      { category: "Leave Stats", metric: "Annual Used", value: leaveStats.totalAnnualUsed },
      { category: "Leave Stats", metric: "Sick Used", value: leaveStats.totalSickUsed },
      { category: "Leave Stats", metric: "Casual Used", value: leaveStats.totalCasualUsed },
      { category: "Marriage Bonus", metric: "Total Claims", value: marriageStats.total },
      { category: "Marriage Bonus", metric: "Pending", value: marriageStats.pending },
      { category: "Marriage Bonus", metric: "Paid", value: marriageStats.paid },
      { category: "Marriage Bonus", metric: "Total Paid Amount", value: `$${marriageStats.paidAmount}` },
      { category: "Referral Bonus", metric: "Total Referrals", value: referralStats.total },
      { category: "Referral Bonus", metric: "Pending", value: referralStats.pending },
      { category: "Referral Bonus", metric: "Paid", value: referralStats.paid },
      { category: "Referral Bonus", metric: "Total Paid Amount", value: `$${referralStats.paidAmount}` },
    ];

    const options = {
      title: "Accounts Financial Report",
      filename: `accounts-financial-report-${selectedYear}`,
      columns: [
        { header: "Category", key: "category", width: 20 },
        { header: "Metric", key: "metric", width: 30 },
        { header: "Value", key: "value", width: 20 },
      ],
      data,
      subtitle: `Year: ${selectedYear}`,
    };

    if (type === "pdf") exportToPDF(options);
    else if (type === "excel") exportToExcel(options);
    else exportToCSV(options);

    toast.success(`Exported ${type.toUpperCase()} successfully`);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  return (
    <DepartmentPage
      title="Accounts Reports"
      description="Financial overview and employee accounts reporting"
      icon={FileText}
      department="accounts"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search reports..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={selectedYear}
              onChange={(event) => setSelectedYear(Number(event.target.value))}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              {[currentYear - 1, currentYear, currentYear + 1].map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Download className="h-4 w-4" />
                  Export Dashboard
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleFinancialExport("pdf")}>
                  <FileText className="mr-2 h-4 w-4" />
                  Export as PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleFinancialExport("excel")}>
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Export as Excel
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleFinancialExport("csv")}>
                  <Download className="mr-2 h-4 w-4" />
                  Export as CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-primary/10 p-3">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{employees.length}</div>
                  <p className="text-sm text-muted-foreground">Total Employees</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-secondary p-3">
                  <CalendarDays className="h-5 w-5 text-foreground" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {leaveStats.totalAnnualUsed + leaveStats.totalSickUsed + leaveStats.totalCasualUsed}
                  </div>
                  <p className="text-sm text-muted-foreground">Total Leaves Used</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-secondary p-3">
                  <DollarSign className="h-5 w-5 text-foreground" />
                </div>
                <div>
                  <div className="text-2xl font-bold">${marriageStats.paidAmount.toLocaleString()}</div>
                  <p className="text-sm text-muted-foreground">Marriage Bonus Paid</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="rounded-lg bg-secondary p-3">
                  <TrendingUp className="h-5 w-5 text-foreground" />
                </div>
                <div>
                  <div className="text-2xl font-bold">${referralStats.paidAmount.toLocaleString()}</div>
                  <p className="text-sm text-muted-foreground">Referral Bonus Paid</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Leave Usage by Department</CardTitle>
              <CardDescription>Breakdown of leave types used per department</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={leaveByDepartment}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="annual" name="Annual" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="sick" name="Sick" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="casual" name="Casual" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Bonus Distribution</CardTitle>
              <CardDescription>Marriage vs referral bonus payments</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={bonusDistribution} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                      {bonusDistribution.map((entry, index) => (
                        <Cell key={`bonus-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => `$${value.toLocaleString()}`}
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Marriage Bonus Status</CardTitle>
              <CardDescription>Current status of marriage bonus claims</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={marriageStatusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                      {marriageStatusData.map((entry, index) => (
                        <Cell key={`marriage-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Referral Bonus Status</CardTitle>
              <CardDescription>Current status of referral bonus claims</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={referralStatusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                      {referralStatusData.map((entry, index) => (
                        <Cell key={`referral-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Employee Accounts Reports</h2>
            <p className="text-sm text-muted-foreground">Open any report to preview data and export PDF, Excel, or CSV.</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredReports.map((report) => (
              <ReportCard
                key={report.id}
                title={report.title}
                description={report.description}
                icon={report.icon}
                color={report.color}
                onClick={() => {
                  setSelectedReport(report);
                  setIsModalOpen(true);
                }}
              />
            ))}
          </div>

          {filteredReports.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              <FileText className="mx-auto mb-4 h-12 w-12 opacity-50" />
              <p>No reports found matching “{searchQuery}”</p>
            </div>
          )}
        </div>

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
