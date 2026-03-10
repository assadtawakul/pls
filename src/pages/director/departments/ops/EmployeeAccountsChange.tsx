import { useState } from "react";
import { UserMinus, CheckCircle, Clock, Search, AlertCircle, Loader2 } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useEmployees } from "@/hooks/useEmployees";
import { useAccountClosing } from "@/hooks/useAccountClosing";
import { AccountClosingModal } from "@/components/ops/AccountClosingModal";
import { toast } from "sonner";
import { format, isToday, isBefore, parseISO } from "date-fns";

export default function OpsEmployeeAccountsClosing() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [showChecklistModal, setShowChecklistModal] = useState(false);

  const { employees, isLoading: employeesLoading } = useEmployees();
  const { closings, isLoading: closingsLoading } = useAccountClosing();

  // Filter to show only terminated/resigned employees
  const terminatedEmployees = employees.filter(
    (emp) => emp.status === "terminated" || emp.status === "resigned"
  );

  const filteredEmployees = terminatedEmployees.filter((emp) => {
    const fullName = `${emp.first_name} ${emp.last_name}`.toLowerCase();
    return (
      fullName.includes(searchTerm.toLowerCase()) ||
      emp.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.employee_code?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const getClosingStatus = (employeeId: string) => {
    const closing = closings.find((c) => c.employee_id === employeeId);
    return closing?.status || "pending";
  };

  const isApprovalEnabled = (exitDate: string | null) => {
    if (!exitDate) return false;
    const exitDateParsed = parseISO(exitDate);
    return isToday(exitDateParsed) || isBefore(exitDateParsed, new Date());
  };

  const handleOpenChecklist = (employee: any) => {
    setSelectedEmployee(employee);
    setShowChecklistModal(true);
  };

  const handleClosingSuccess = () => {
    toast.success("Account closing approved successfully");
  };

  const stats = {
    total: terminatedEmployees.length,
    pending: terminatedEmployees.filter((e) => getClosingStatus(e.id) === "pending").length,
    completed: terminatedEmployees.filter((e) => getClosingStatus(e.id) === "completed").length,
  };

  const isLoading = employeesLoading || closingsLoading;

  return (
    <DepartmentPage
      title="Employee Accounts Closing"
      description="Manage account closures for terminated and resigned employees"
      icon={UserMinus}
      department="ops"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <UserMinus className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search & Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Employees Pending Account Closure</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, or employee code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredEmployees.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <UserMinus className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No terminated or resigned employees found</p>
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Exit Date</TableHead>
                      <TableHead>Closing Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEmployees.map((employee) => {
                      const closingStatus = getClosingStatus(employee.id);
                      const canApprove = isApprovalEnabled(employee.exit_date);
                      const isCompleted = closingStatus === "completed";

                      return (
                        <TableRow key={employee.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9">
                                <AvatarImage src={employee.avatar_url || ""} />
                                <AvatarFallback>
                                  {employee.first_name?.[0]}
                                  {employee.last_name?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium">
                                  {employee.first_name} {employee.last_name}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  {employee.email}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                employee.status === "terminated"
                                  ? "bg-red-500/10 text-red-600 border-red-500/20"
                                  : "bg-orange-500/10 text-orange-600 border-orange-500/20"
                              }
                            >
                              {employee.status === "terminated" ? "Terminated" : "Resigned"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {employee.exit_date ? (
                              <div className="flex items-center gap-2">
                                <span>{format(parseISO(employee.exit_date), "MMM d, yyyy")}</span>
                                {!canApprove && (
                                  <Badge variant="outline" className="text-xs">
                                    Future
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Not set</span>
                            )}
                          </TableCell>
                          <TableCell>
                            {isCompleted ? (
                              <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Completed
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">
                                <Clock className="h-3 w-3 mr-1" />
                                Pending
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {isCompleted ? (
                              <Button variant="ghost" size="sm" disabled>
                                Closed
                              </Button>
                            ) : (
                              <Button
                                variant={canApprove ? "default" : "outline"}
                                size="sm"
                                disabled={!canApprove}
                                onClick={() => handleOpenChecklist(employee)}
                                title={
                                  !canApprove
                                    ? "Approval will be enabled on the employee's exit date"
                                    : "Approve account closing"
                                }
                              >
                                {!canApprove && <AlertCircle className="h-3 w-3 mr-1" />}
                                Approve
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Account Closing Checklist Modal */}
      <AccountClosingModal
        open={showChecklistModal}
        onOpenChange={setShowChecklistModal}
        employee={selectedEmployee}
        onSuccess={handleClosingSuccess}
      />
    </DepartmentPage>
  );
}
