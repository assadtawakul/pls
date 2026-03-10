import { useState } from "react";
import { UserCog, Search } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useOffboarding, type OffboardingRequest, type OffboardingStage } from "@/hooks/useOffboarding";
import { useEmployees } from "@/hooks/useEmployees";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { OffboardingTable } from "@/components/offboarding/OffboardingTable";
import { OffboardingFormModal } from "@/components/offboarding/OffboardingFormModal";

export default function HROffboarding() {
  const { offboardingRequests, isLoading, stats, completeStage } = useOffboarding();
  const { employees } = useEmployees();
  const { employee: currentEmployee } = useCurrentEmployee();

  const [searchQuery, setSearchQuery] = useState("");

  const [selectedRequest, setSelectedRequest] = useState<OffboardingRequest | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // HR only sees requests that have reached the HR stage or are completed
  const hrRequests = offboardingRequests.filter(
    (req) => (req as any).current_stage === "hr" || (req as any).current_stage === "completed"
  );

  const filteredRequests = hrRequests.filter((req) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      req.employee?.first_name?.toLowerCase().includes(query) ||
      req.employee?.last_name?.toLowerCase().includes(query) ||
      req.employee?.email?.toLowerCase().includes(query)
    );
  });


  const handleOffboardClick = (request: OffboardingRequest) => {
    setSelectedRequest(request);
    setIsFormModalOpen(true);
  };

  const handleSubmitStage = async (requestId: string, notes: string) => {
    if (!currentEmployee?.id) return;
    
    setIsSubmitting(true);
    try {
      await completeStage.mutateAsync({
        requestId,
        stage: "hr" as OffboardingStage,
        completedBy: currentEmployee.id,
        notes,
      });
      setIsFormModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DepartmentPage
      title="Offboarding Management"
      description="Manage employee offboarding processes"
      icon={UserCog}
      department="hr"
    >
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Requests</CardDescription>
              <CardTitle className="text-2xl">{stats.total}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Pending</CardDescription>
              <CardTitle className="text-2xl text-warning">{stats.pending}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>In Progress</CardDescription>
              <CardTitle className="text-2xl text-primary">{stats.inProgress}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Completed</CardDescription>
              <CardTitle className="text-2xl text-accent-foreground">{stats.completed}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Search */}
        <div className="flex items-center">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search employees..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Offboarding Requests</CardTitle>
            <CardDescription>
              Employees whose offboarding has been initiated
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OffboardingTable
              requests={filteredRequests}
              onOffboardClick={handleOffboardClick}
              isLoading={isLoading}
            />
          </CardContent>
        </Card>

        {/* Offboarding Form Modal */}
        <OffboardingFormModal
          open={isFormModalOpen}
          onOpenChange={setIsFormModalOpen}
          request={selectedRequest}
          userRole="hr"
          onSubmitStage={handleSubmitStage}
          isSubmitting={isSubmitting}
        />
      </div>
    </DepartmentPage>
  );
}