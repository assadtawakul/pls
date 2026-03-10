import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageSquare, Play, Send, Users, CheckCircle, Clock, AlertCircle, Star, Loader2, Filter, Eye } from "lucide-react";
import { format, startOfMonth } from "date-fns";
import DepartmentPage from "../DepartmentPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useEmployees } from "@/hooks/useEmployees";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useMonthlyFeedbackCycles } from "@/hooks/useMonthlyFeedbackCycles";
import { useEmployeeMonthlyFeedback, getRatingColor } from "@/hooks/useEmployeeMonthlyFeedback";
import { useTeamFeedback } from "@/hooks/useTeamFeedback";
import { getKpisForDesignation } from "@/lib/designations";
import { EmployeeFeedbackHistoryModal } from "@/components/ops/EmployeeFeedbackHistoryModal";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Star rating component
function StarRating({ value, onChange, readonly = false }: { value: number; onChange?: (val: number) => void; readonly?: boolean }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          className={cn(
            "transition-all",
            readonly ? "cursor-default" : "cursor-pointer hover:scale-110",
            star <= value ? "text-amber-500" : "text-muted-foreground/30"
          )}
        >
          <Star className={cn("h-5 w-5", star <= value && "fill-current")} />
        </button>
      ))}
    </div>
  );
}

interface EmployeeWithLineManager {
  id: string;
  first_name: string;
  last_name: string;
  employee_code: string;
  designation: string | null;
  employee_role: string;
  line_pm_id: string | null;
  line_pm_name: string | null;
  line_em_id: string | null;
  line_em_name: string | null;
  line_director_id: string | null;
  line_director_name: string | null;
}

type MergedFeedback = typeof feedbackEntries[number] & {
  displayStatus: string;
  pmFeedback: {
    id: string;
    content: string;
    ratings?: string | Array<{ kpi_name: string; star_rating: number }> | null;
    [key: string]: any;
  } | null;
};

// Past Ratings content component
function PastRatingsContent({ 
  cycles, 
  designationFilter, 
  dateRangeFilter 
}: { 
  cycles: { id: string; month: string }[];
  designationFilter: string;
  dateRangeFilter: string;
}) {
  const { organization } = useUserOrganization();
  
  const { data: pastFeedback = [], isLoading } = useQuery({
    queryKey: ["past-employee-feedback", organization?.id, cycles.map(c => c.id), designationFilter, dateRangeFilter],
    queryFn: async () => {
      if (!organization?.id || cycles.length === 0) return [];
      
      // Filter cycles based on date range
      let filteredCycles = cycles;
      const now = new Date();
      
      if (dateRangeFilter === "last_month") {
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        filteredCycles = cycles.filter(c => new Date(c.month) >= lastMonth);
      } else if (dateRangeFilter === "current_month") {
        const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        filteredCycles = cycles.filter(c => {
          const cycleMonth = new Date(c.month);
          return cycleMonth.getMonth() === currentMonth.getMonth() && cycleMonth.getFullYear() === currentMonth.getFullYear();
        });
      } else if (dateRangeFilter === "last_6_months") {
        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
        filteredCycles = cycles.filter(c => new Date(c.month) >= sixMonthsAgo);
      } else if (dateRangeFilter === "last_year") {
        const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1);
        filteredCycles = cycles.filter(c => new Date(c.month) >= oneYearAgo);
      }
      
      if (filteredCycles.length === 0) return [];
      
      let query = supabase
        .from("employee_monthly_feedback")
        .select(`
          *,
          employee:employees!employee_monthly_feedback_employee_id_fkey(first_name, last_name, designation),
          manager:employees!employee_monthly_feedback_manager_id_fkey(first_name, last_name),
          cycle:monthly_feedback_cycles(month, status),
          ratings:employee_feedback_kpi_ratings(star_rating)
        `)
        .eq("status", "submitted")
        .in("cycle_id", filteredCycles.map(c => c.id));
      
      // Apply designation filter
      if (designationFilter !== "all") {
        query = query.eq("designation_snapshot", designationFilter);
      }
      
      const { data, error } = await query.order("submitted_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!organization?.id && cycles.length > 0,
  });
  
  if (isLoading) {
    return (
      <TableRow>
        <TableCell colSpan={5} className="text-center py-8">
          <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
        </TableCell>
      </TableRow>
    );
  }
  
  if (pastFeedback.length === 0) {
    return (
      <TableRow>
        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
          No feedback found for the selected filters.
        </TableCell>
      </TableRow>
    );
  }
  
  return (
    <>
      {pastFeedback.map((feedback: any) => {
        // Calculate average rating
        const ratings = feedback.ratings || [];
        const avgRating = ratings.length > 0 
          ? (ratings.reduce((sum: number, r: any) => sum + (r.star_rating || 0), 0) / ratings.length).toFixed(1)
          : "-";
        
        return (
          <TableRow key={feedback.id}>
            <TableCell>
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>
                    {feedback.employee?.first_name?.[0]}{feedback.employee?.last_name?.[0]}
                  </AvatarFallback>
                </Avatar>
                <span>{feedback.employee?.first_name} {feedback.employee?.last_name}</span>
              </div>
            </TableCell>
            <TableCell>
              <Badge variant="outline">{feedback.designation_snapshot || "-"}</Badge>
            </TableCell>
            <TableCell>
              {feedback.manager?.first_name} {feedback.manager?.last_name}
            </TableCell>
            <TableCell>
              {feedback.cycle?.month 
                ? format(new Date(feedback.cycle.month), "MMMM yyyy")
                : "-"
              }
            </TableCell>
            <TableCell>
              {avgRating !== "-" ? (
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                  <span className="font-medium">{avgRating}</span>
                </div>
              ) : (
                "-"
              )}
            </TableCell>
          </TableRow>
        );
      })}
    </>
  );
}

// Dummy reference for type inference
const feedbackEntries: ReturnType<typeof useEmployeeMonthlyFeedback>['feedbackEntries'] = [];

export default function OpsEmployeeFeedback() {
  const { employees } = useEmployees();
  const { organization } = useUserOrganization();
  const { cycles, currentCycle, isLoading: cyclesLoading, createCycle, updateCycleStatus } = useMonthlyFeedbackCycles();
  const { feedbackEntries, isLoading: feedbackLoading, createFeedbackEntries, submitFeedback } = useEmployeeMonthlyFeedback(currentCycle?.id);
  const { pmFeedbackQueue, isPmQueueLoading, reviewFeedback } = useTeamFeedback({ forOpsReview: true });
  
  const [selectedTab, setSelectedTab] = useState("current");
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isRolloutDialogOpen, setIsRolloutDialogOpen] = useState(false);
  const [selectedFeedback, setSelectedFeedback] = useState<MergedFeedback | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeWithLineManager | null>(null);
  const [feedbackComment, setFeedbackComment] = useState("");
  const [kpiRatings, setKpiRatings] = useState<Record<string, number>>({});
  
  // Past ratings filters
  const [designationFilter, setDesignationFilter] = useState<string>("all");
  const [dateRangeFilter, setDateRangeFilter] = useState<string>("last_month");
  const [feedbackHistoryEmployee, setFeedbackHistoryEmployee] = useState<any>(null);

  // Fetch employees with their line managers from employee_professional_info
  const { data: employeesWithLineManagers = [], isLoading: employeesLoading } = useQuery({
    queryKey: ["employees-with-line-managers", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];
      
      // First get all employees
      const { data: allEmployees, error: empError } = await supabase
        .from("employees")
        .select("id, first_name, last_name, employee_code, designation, employee_role, status")
        .eq("organization_id", organization.id)
        .eq("status", "active");
      
      if (empError) throw empError;
      
      // Get professional info with line managers
      const { data: profInfo, error: profError } = await supabase
        .from("employee_professional_info")
        .select("employee_id, line_project_manager_id, line_engagement_manager_id, line_director_id");
      
      if (profError) throw profError;
      
      // Create a map of employee id to professional info
      const profMap = new Map(profInfo?.map(p => [p.employee_id, p]) || []);
      
      // Create a map of employee id to name
      const empNameMap = new Map(allEmployees?.map(e => [e.id, `${e.first_name} ${e.last_name}`]) || []);
      
      // Build the result with line manager names - only professionals need feedback
      const result: EmployeeWithLineManager[] = (allEmployees || [])
        .filter(e => e.employee_role === "professional")
        .map(emp => {
          const prof = profMap.get(emp.id);
          return {
            id: emp.id,
            first_name: emp.first_name,
            last_name: emp.last_name,
            employee_code: emp.employee_code || "",
            designation: emp.designation,
            employee_role: emp.employee_role || "professional",
            line_pm_id: prof?.line_project_manager_id || null,
            line_pm_name: prof?.line_project_manager_id ? empNameMap.get(prof.line_project_manager_id) || null : null,
            line_em_id: prof?.line_engagement_manager_id || null,
            line_em_name: prof?.line_engagement_manager_id ? empNameMap.get(prof.line_engagement_manager_id) || null : null,
            line_director_id: prof?.line_director_id || null,
            line_director_name: prof?.line_director_id ? empNameMap.get(prof.line_director_id) || null : null,
          };
        });
      
      return result;
    },
    enabled: !!organization?.id,
  });

  // Merge feedbackEntries with pmFeedbackQueue - match by employee_id to update status
  const mergedFeedbackList = useMemo(() => {
    if (!currentCycle || feedbackEntries.length === 0) return [];
    
    // Create a map of employee_id to PM feedback (received from managers)
    const pmFeedbackMap = new Map(
      pmFeedbackQueue.map(pf => [pf.to_employee_id, pf])
    );
    
    return feedbackEntries.map(entry => {
      const pmFeedback = pmFeedbackMap.get(entry.employee_id);
      return {
        ...entry,
        // If manager submitted feedback via team_feedback, mark as "received"
        displayStatus: pmFeedback ? "received" : entry.status,
        pmFeedback: pmFeedback || null,
      } as typeof entry & { displayStatus: string; pmFeedback: typeof pmFeedbackQueue[number] | null };
    });
  }, [feedbackEntries, pmFeedbackQueue, currentCycle]);

  // Calculate stats
  const stats = useMemo(() => {
    if (currentCycle && mergedFeedbackList.length > 0) {
      const total = mergedFeedbackList.length;
      const pending = mergedFeedbackList.filter(f => f.displayStatus === "pending").length;
      const received = mergedFeedbackList.filter(f => f.displayStatus === "received").length;
      const completed = mergedFeedbackList.filter(f => f.displayStatus === "submitted").length;
      const completionPercent = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { total, pending, received, completed, completionPercent };
    }
    
    // Use real employees for stats when no cycle
    const total = employeesWithLineManagers.length;
    return { total, pending: total, received: 0, completed: 0, completionPercent: 0 };
  }, [mergedFeedbackList, currentCycle, employeesWithLineManagers]);

  // Get KPIs for an employee's designation using centralized function
  const getKpis = (designationName: string | null | undefined) => {
    if (!designationName) return [];
    return getKpisForDesignation(designationName);
  };

  // Start new cycle - uses line_pm_id as the manager for feedback
  const handleStartCycle = async () => {
    try {
      const cycle = await createCycle.mutateAsync(new Date());
      
      // Create feedback entries for professionals with line managers
      const entries = employeesWithLineManagers
        .filter(e => e.line_pm_id) // Only professionals with a line PM assigned
        .map(e => ({
          employee_id: e.id,
          manager_id: e.line_pm_id!, // Line PM gives the feedback
          designation_snapshot: e.designation || undefined,
        }));

      if (entries.length > 0) {
        await createFeedbackEntries.mutateAsync({ cycleId: cycle.id, entries });
      }

      toast.success(`Feedback cycle started! ${entries.length} employees assigned for feedback.`);
    } catch {
      toast.error("Failed to start feedback cycle");
    }
  };

  // Open feedback modal for real feedback entry
  const handleOpenFeedback = (feedback: MergedFeedback) => {
    setSelectedFeedback(feedback);
    setSelectedEmployee(null);
    setFeedbackComment(feedback.comment || "");
    
    const designation = feedback.designation_snapshot || feedback.employee?.designation;
    const kpisForDesig = getKpisForDesignation(designation);
    const initialRatings: Record<string, number> = {};
    kpisForDesig.forEach((_, idx) => {
      initialRatings[`kpi_${idx}`] = 3;
    });
    setKpiRatings(initialRatings);
    setIsFeedbackModalOpen(true);
  };

  // Open feedback modal for employee (preview before cycle starts)
  const handleOpenEmployeeFeedback = (emp: EmployeeWithLineManager) => {
    setSelectedEmployee(emp);
    setSelectedFeedback(null);
    setFeedbackComment("");
    
    const kpisForDesig = getKpisForDesignation(emp.designation);
    const initialRatings: Record<string, number> = {};
    kpisForDesig.forEach((_, idx) => {
      initialRatings[`kpi_${idx}`] = 3;
    });
    setKpiRatings(initialRatings);
    setIsFeedbackModalOpen(true);
  };

  // Submit feedback
  const handleSubmitFeedback = async () => {
    if (selectedEmployee) {
      toast.info("Start a feedback cycle first to submit feedback");
      setIsFeedbackModalOpen(false);
      return;
    }

    if (!selectedFeedback) return;

    // Validation
    if (!feedbackComment.trim()) {
      toast.error("Comment is required");
      return;
    }

    const designation = selectedFeedback.designation_snapshot || selectedFeedback.employee?.designation;
    const kpisForDesig = getKpisForDesignation(designation);
    
    // Check if we have PM ratings to transfer from team_feedback
    let ratings;
    if (selectedFeedback.pmFeedback?.ratings) {
      // Use ratings from manager's team_feedback
      const pmRatings = typeof selectedFeedback.pmFeedback.ratings === 'string' 
        ? JSON.parse(selectedFeedback.pmFeedback.ratings)
        : selectedFeedback.pmFeedback.ratings;
      
      ratings = pmRatings.map((r: any, idx: number) => ({
        kpi_id: `kpi_${idx}`,
        star_rating: r.star_rating,
      }));
    } else {
      // Use ratings from current modal state
      ratings = kpisForDesig.map((_, idx) => ({
        kpi_id: `dummy_${idx}`,
        star_rating: kpiRatings[`kpi_${idx}`] || 3,
      }));
    }

    try {
      await submitFeedback.mutateAsync({
        feedbackId: selectedFeedback.id,
        comment: feedbackComment,
        ratings,
      });
      toast.success("Feedback submitted successfully");
      setIsFeedbackModalOpen(false);
      setSelectedFeedback(null);
    } catch {
      toast.error("Failed to submit feedback");
    }
  };

  // Rollout feedback - sends text-only emails to employees
  const handleRollout = async () => {
    if (!currentCycle) return;

    try {
      // Get all completed feedback for this cycle
      const completedFeedback = feedbackEntries.filter(f => f.status === "submitted");
      
      // Trigger email for each employee with their feedback content only (no stars)
      for (const feedback of completedFeedback) {
        try {
          await supabase.functions.invoke("send-notification", {
            body: {
              type: "feedback_rollout",
              data: {
                employeeId: feedback.employee_id,
                comment: feedback.comment, // Text only, no stars
                cycleMonth: format(new Date(currentCycle.month), "MMMM yyyy"),
              },
            },
          });
        } catch (emailError) {
          console.error("Failed to send rollout email:", emailError);
        }
      }
      
      await updateCycleStatus.mutateAsync({ cycleId: currentCycle.id, status: "rolled_out" });
      toast.success("Feedback rolled out! Comments are now visible to employees.");
      setIsRolloutDialogOpen(false);
    } catch {
      toast.error("Failed to rollout feedback");
    }
  };

  // Get unique designations from real employees only
  const designations = useMemo(() => {
    const allDesigs = employees.map(e => e.designation);
    const set = new Set(allDesigs.filter(Boolean) as string[]);
    return Array.from(set).sort();
  }, [employees]);

  // Rolled out cycles for past ratings
  const rolledOutCycles = cycles.filter(c => c.status === "rolled_out");

  const isLoading = cyclesLoading || feedbackLoading || employeesLoading;

  // Get current designation and KPIs for modal
  const currentDesignation = selectedFeedback 
    ? (selectedFeedback.designation_snapshot || selectedFeedback.employee?.designation)
    : selectedEmployee?.designation;
  const currentKpis = getKpisForDesignation(currentDesignation);

  return (
    <DepartmentPage
      title="Employee Feedback"
      description="Designation-driven monthly employee feedback and ratings"
      icon={MessageSquare}
      department="ops"
    >
      <div className="space-y-6">
        <Tabs value={selectedTab} onValueChange={setSelectedTab}>
          <TabsList>
            <TabsTrigger value="current">Current Feedback</TabsTrigger>
            <TabsTrigger value="past">Past Ratings</TabsTrigger>
          </TabsList>

          <TabsContent value="current" className="space-y-6">
            {/* Current Month Header */}
            <Card>
              <CardHeader className="pb-2">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <CardTitle className="text-lg">
                      {currentCycle 
                        ? `Feedback Cycle: ${format(new Date(currentCycle.month), "MMMM yyyy")}`
                        : `${format(new Date(), "MMMM yyyy")} - No Active Cycle`
                      }
                    </CardTitle>
                    {currentCycle && (
                      <Badge 
                        variant={currentCycle.status === "rolled_out" ? "default" : "secondary"}
                        className="mt-2"
                      >
                        {currentCycle.status === "rolled_out" ? "Rolled Out" : "Collecting Feedback"}
                      </Badge>
                    )}
                    {employeesWithLineManagers.length === 0 && !currentCycle && (
                      <Badge variant="outline" className="mt-2">
                        No Professionals Found
                      </Badge>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {!currentCycle && (
                      <Button onClick={handleStartCycle} disabled={createCycle.isPending}>
                        {createCycle.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        <Play className="h-4 w-4 mr-2" />
                        Start {format(startOfMonth(new Date()), "MMMM")} Cycle
                      </Button>
                    )}
                    {currentCycle && currentCycle.status !== "rolled_out" && stats.completed > 0 && (
                      <Button onClick={() => setIsRolloutDialogOpen(true)} className="bg-green-600 hover:bg-green-700">
                        <Send className="h-4 w-4 mr-2" />
                        Rollout Feedback ({stats.completed} ready)
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
            </Card>

            {/* Stats Cards - Always visible */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats.total}</p>
                      <p className="text-sm text-muted-foreground">Total</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-amber-500/10 rounded-lg">
                      <Clock className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats.pending}</p>
                      <p className="text-sm text-muted-foreground">Pending</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-500/10 rounded-lg">
                      <MessageSquare className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats.received}</p>
                      <p className="text-sm text-muted-foreground">Received</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-500/10 rounded-lg">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{stats.completed}</p>
                      <p className="text-sm text-muted-foreground">Completed</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Employee List - Always visible */}
            <Card>
              <CardHeader>
                <CardTitle>All Employees</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Employee</TableHead>
                          <TableHead>Designation</TableHead>
                          <TableHead>Line Manager</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {/* Show merged feedback list if cycle exists */}
                        {currentCycle && mergedFeedbackList.length > 0 ? (
                          mergedFeedbackList.map((feedback) => (
                            <TableRow key={feedback.id}>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-8 w-8">
                                    <AvatarFallback>
                                      {feedback.employee?.first_name?.[0]}{feedback.employee?.last_name?.[0]}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-medium">
                                      {feedback.employee?.first_name} {feedback.employee?.last_name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {feedback.employee?.employee_code}
                                    </p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">
                                  {feedback.designation_snapshot || feedback.employee?.designation || "-"}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {feedback.manager?.first_name} {feedback.manager?.last_name}
                              </TableCell>
                              <TableCell>
                                {feedback.displayStatus === "received" ? (
                                  <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/30">
                                    Received
                                  </Badge>
                                ) : feedback.displayStatus === "submitted" ? (
                                  <Badge className="bg-green-500/10 text-green-600 border-green-500/30">
                                    Completed
                                  </Badge>
                                ) : (
                                  <Badge variant="secondary">Pending</Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => setFeedbackHistoryEmployee(feedback.employee)}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                    {feedback.displayStatus === "received" && feedback.pmFeedback ? (
                                    <Button 
                                      size="sm"
                                      onClick={() => {
                                        // Open modal to view & complete the received feedback
                                        setSelectedFeedback(feedback);
                                        setFeedbackComment(feedback.pmFeedback?.content || "");
                                        
                                        // Parse and set PM ratings if available
                                        if (feedback.pmFeedback?.ratings) {
                                          const pmRatings = typeof feedback.pmFeedback.ratings === 'string'
                                            ? JSON.parse(feedback.pmFeedback.ratings)
                                            : feedback.pmFeedback.ratings;
                                          
                                          const ratingState: Record<string, number> = {};
                                          pmRatings.forEach((r: any, idx: number) => {
                                            ratingState[`kpi_${idx}`] = r.star_rating;
                                          });
                                          setKpiRatings(ratingState);
                                        }
                                        
                                        setIsFeedbackModalOpen(true);
                                      }}
                                    >
                                      View & Complete
                                    </Button>
                                  ) : feedback.displayStatus === "submitted" ? (
                                    <Button size="sm" variant="outline" onClick={() => handleOpenFeedback(feedback)}>
                                      View
                                    </Button>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">Awaiting Manager</span>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          // Show employee list when no cycle
                          employeesWithLineManagers.map((emp) => (
                            <TableRow key={emp.id}>
                              <TableCell>
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-8 w-8">
                                    <AvatarFallback>
                                      {emp.first_name?.[0]}{emp.last_name?.[0]}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-medium">
                                      {emp.first_name} {emp.last_name}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {emp.employee_code}
                                    </p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">
                                  {emp.designation || "-"}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {emp.line_pm_name || <span className="text-muted-foreground">Not Assigned</span>}
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary">Pending</Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => handleOpenEmployeeFeedback(emp)}
                                  disabled={!emp.line_pm_id}
                                  title={!emp.line_pm_id ? "Assign a Line PM first" : "Preview KPIs"}
                                >
                                  Preview
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>


          <TabsContent value="past" className="space-y-6">
            {/* Filters */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex flex-wrap gap-4 items-end">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Filter className="h-4 w-4" />
                      Designation
                    </Label>
                    <Select value={designationFilter} onValueChange={setDesignationFilter}>
                      <SelectTrigger className="w-[220px]">
                        <SelectValue placeholder="All Designations" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Designations</SelectItem>
                        {designations.map(d => (
                          <SelectItem key={d} value={d}>{d}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Date Range</Label>
                    <Select value={dateRangeFilter} onValueChange={setDateRangeFilter}>
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Select range" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="last_month">Last Month</SelectItem>
                        <SelectItem value="current_month">Current Month</SelectItem>
                        <SelectItem value="last_6_months">Last 6 Months</SelectItem>
                        <SelectItem value="last_year">Last 1 Year</SelectItem>
                        <SelectItem value="all_time">Till Date</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Past Ratings Table */}
            <Card>
              <CardHeader>
                <CardTitle>Rating History</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Designation</TableHead>
                        <TableHead>Manager</TableHead>
                        <TableHead>Month</TableHead>
                        <TableHead>Avg Rating</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {/* Show past feedback from rolled out cycles */}
                      {rolledOutCycles.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                            No past feedback data available. Start a feedback cycle and roll it out to see history.
                          </TableCell>
                        </TableRow>
                      ) : (
                        <PastRatingsContent 
                          cycles={rolledOutCycles} 
                          designationFilter={designationFilter}
                          dateRangeFilter={dateRangeFilter}
                        />
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Feedback Modal */}
      <Dialog open={isFeedbackModalOpen} onOpenChange={setIsFeedbackModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedFeedback 
                ? `Feedback for ${selectedFeedback.employee?.first_name} ${selectedFeedback.employee?.last_name}`
                : selectedEmployee 
                  ? `Feedback for ${selectedEmployee.first_name} ${selectedEmployee.last_name}`
                  : "Submit Feedback"
              }
            </DialogTitle>
            <DialogDescription>
              Rate each KPI from 1-5 stars based on performance
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Employee Info */}
            <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
              <Avatar className="h-12 w-12">
                <AvatarFallback>
                  {selectedFeedback?.employee?.first_name?.[0] || selectedEmployee?.first_name?.[0]}
                  {selectedFeedback?.employee?.last_name?.[0] || selectedEmployee?.last_name?.[0]}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">
                  {selectedFeedback?.employee?.first_name || selectedEmployee?.first_name}{" "}
                  {selectedFeedback?.employee?.last_name || selectedEmployee?.last_name}
                </p>
                <Badge variant="outline">{currentDesignation || "No Designation"}</Badge>
              </div>
            </div>

            {/* KPI Ratings */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">KPI Ratings <span className="text-destructive">*</span></Label>
              {currentKpis.length === 0 ? (
                <p className="text-sm text-muted-foreground">No KPIs defined for this designation.</p>
              ) : (
                <div className="space-y-4">
                  {currentKpis.map((kpi, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{kpi.name}</p>
                        <p className="text-sm text-muted-foreground">Weight: {kpi.weight}%</p>
                      </div>
                      <StarRating
                        value={kpiRatings[`kpi_${idx}`] || 3}
                        onChange={(val) => setKpiRatings(prev => ({ ...prev, [`kpi_${idx}`]: val }))}
                        readonly={selectedFeedback?.status === "submitted"}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Comment */}
            <div className="space-y-2">
              <Label>Comment <span className="text-destructive">*</span> (visible to employee after rollout)</Label>
              <Textarea
                placeholder="Enter feedback comments..."
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                rows={4}
                disabled={selectedFeedback?.status === "submitted"}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsFeedbackModalOpen(false)}>
              Cancel
            </Button>
            {(selectedFeedback?.status !== "submitted" || selectedEmployee) && (
              <Button onClick={handleSubmitFeedback} disabled={submitFeedback.isPending}>
                {submitFeedback.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Submit Feedback
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rollout Confirmation Dialog */}
      <AlertDialog open={isRolloutDialogOpen} onOpenChange={setIsRolloutDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rollout Feedback?</AlertDialogTitle>
            <AlertDialogDescription>
              This will make feedback comments visible to employees. Star ratings will remain hidden.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRollout}>
              Rollout to Employees
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Employee Feedback History Modal */}
      <EmployeeFeedbackHistoryModal
        open={!!feedbackHistoryEmployee}
        onOpenChange={(open) => !open && setFeedbackHistoryEmployee(null)}
        employee={feedbackHistoryEmployee}
      />
    </DepartmentPage>
  );
}
