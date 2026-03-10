import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Send, Loader2, Clock, Plus, Trash2, CheckCircle, FileText, AlertCircle, Calendar, Eye } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useEmployeeProjects } from "@/hooks/useProjectAssignments";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useEmployeeAttendance } from "@/hooks/useEmployeeAttendance";
import { useDailyReports } from "@/hooks/useDailyReports";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

const DEFAULT_PROJECT_PRODUCTIVITY: Record<string, boolean> = {
  "r&d": false,
  interviews: true,
  "project estimation": true,
};

interface ReportItem {
  id: string;
  projectId: string;
  projectName: string;
  hours: number;
  isProductive: boolean;
  description: string;
}

const COLORS = [
  "hsl(var(--primary))",
  "hsl(142, 76%, 36%)",
  "hsl(221, 83%, 53%)",
  "hsl(45, 93%, 47%)",
  "hsl(280, 65%, 60%)",
  "hsl(0, 84%, 60%)",
  "hsl(180, 70%, 45%)",
  "hsl(330, 65%, 55%)",
];

const statusColors: Record<string, string> = {
  submitted: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  reviewed: "bg-green-500/10 text-green-600 border-green-500/20",
  draft: "bg-muted text-muted-foreground border-muted",
};

export default function EmployeeSubmitReport() {
  const { toast } = useToast();
  const { employee } = useCurrentEmployee();
  const { projects: assignedProjects } = useEmployeeProjects(employee?.id);
  const { attendance: todayAttendance } = useEmployeeAttendance();
  const [searchParams] = useSearchParams();
  const targetDate = searchParams.get("date") || undefined;
  const effectiveDate = targetDate || new Date().toISOString().split("T")[0];
  const isBackfill = !!targetDate && targetDate !== new Date().toISOString().split("T")[0];

  const { todayReport, createReport, myReports, isLoading } = useDailyReports(targetDate);

  // For backfill dates, fetch ALL attendance rounds for that specific date and aggregate
  const { data: backfillAttendance } = useQuery({
    queryKey: ["backfill-attendance", employee?.id, targetDate],
    queryFn: async () => {
      if (!employee?.id || !targetDate) return null;
      const { data, error } = await supabase
        .from("attendance")
        .select("*")
        .eq("employee_id", employee.id)
        .eq("date", targetDate)
        .order("round", { ascending: true });
      if (error) throw error;
      if (!data || data.length === 0) return null;
      
      // Aggregate all rounds into a single summary
      let totalMinutes = 0;
      let totalBreak = 0;
      let earliestCheckIn: string | null = null;
      let latestCheckOut: string | null = null;
      
      for (const r of data) {
        if (r.check_in) {
          if (!earliestCheckIn || r.check_in < earliestCheckIn) earliestCheckIn = r.check_in;
          const cin = new Date(r.check_in);
          const cout = r.check_out ? new Date(r.check_out) : cin;
          totalMinutes += Math.floor((cout.getTime() - cin.getTime()) / 60000);
        }
        if (r.check_out && (!latestCheckOut || r.check_out > latestCheckOut)) latestCheckOut = r.check_out;
        totalBreak += r.break_duration || 0;
      }
      
      return {
        check_in: earliestCheckIn,
        check_out: latestCheckOut,
        break_duration: totalBreak,
        _aggregated_minutes: totalMinutes,
        status: data[data.length - 1].status,
        date: targetDate,
      };
    },
    enabled: !!employee?.id && isBackfill,
  });

  const attendance = isBackfill ? backfillAttendance : todayAttendance;

  const [reportItems, setReportItems] = useState<ReportItem[]>([]);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);

  // Generate auto title: Name - Date - Time
  const autoTitle = useMemo(() => {
    const name = employee?.first_name || "Employee";
    const dateObj = new Date(effectiveDate + "T00:00:00");
    const date = format(dateObj, "dd MMM yyyy");
    const time = isBackfill ? "backfill" : format(new Date(), "HH:mm");
    return `${name} - ${date} - ${time}`;
  }, [employee, effectiveDate, isBackfill]);

  // Calculate available work hours from attendance (aggregated across rounds)
  const workHoursAvailable = useMemo(() => {
    if (!attendance?.check_in) return 8;
    
    // If backfill with aggregated data, use pre-computed minutes
    if (isBackfill && (attendance as any)?._aggregated_minutes) {
      const totalMinutes = (attendance as any)._aggregated_minutes;
      const breakMinutes = attendance.break_duration || 0;
      return Math.max(0, (totalMinutes - breakMinutes) / 60);
    }
    
    const checkIn = new Date(attendance.check_in);
    const checkOut = attendance.check_out ? new Date(attendance.check_out) : (isBackfill ? checkIn : new Date());
    const totalMinutes = Math.floor((checkOut.getTime() - checkIn.getTime()) / 60000);
    const breakMinutes = attendance.break_duration || 0;
    const netMinutes = totalMinutes - breakMinutes;
    return Math.max(0, netMinutes / 60);
  }, [attendance, isBackfill]);

  const totalAllocatedHours = useMemo(() => {
    return reportItems.reduce((sum, item) => sum + item.hours, 0);
  }, [reportItems]);

  const remainingHours = workHoursAvailable - totalAllocatedHours;

  const allProjects = useMemo(() => {
    const uniqueProjects = new Map<string, { id: string; name: string; isProductive: boolean }>();

    (assignedProjects || []).forEach((assignment) => {
      const projectId = assignment.project?.id;
      const projectName = assignment.project?.name;

      if (!projectId || !projectName || uniqueProjects.has(projectId)) return;

      uniqueProjects.set(projectId, {
        id: projectId,
        name: projectName,
        isProductive: DEFAULT_PROJECT_PRODUCTIVITY[projectName.toLowerCase()] ?? true,
      });
    });

    return Array.from(uniqueProjects.values());
  }, [assignedProjects]);

  const availableProjects = useMemo(() => {
    const addedProjectIds = reportItems.map((item) => item.projectId);
    return allProjects.filter((p) => !addedProjectIds.includes(p.id));
  }, [allProjects, reportItems]);

  const chartData = useMemo(() => {
    const data = reportItems.map((item) => ({
      name: item.projectName,
      value: item.hours,
      isProductive: item.isProductive,
    }));
    if (remainingHours > 0) {
      data.push({ name: "Unallocated", value: remainingHours, isProductive: true });
    }
    return data;
  }, [reportItems, remainingHours]);

  const addReportItem = () => {
    if (availableProjects.length === 0) return;
    const defaultProject = availableProjects[0];
    setReportItems([
      ...reportItems,
      {
        id: crypto.randomUUID(),
        projectId: defaultProject.id,
        projectName: defaultProject.name,
        hours: 0,
        isProductive: defaultProject.isProductive,
        description: "",
      },
    ]);
  };

  const updateReportItem = (id: string, updates: Partial<ReportItem>) => {
    setReportItems(
      reportItems.map((item) => {
        if (item.id === id) {
          if (updates.projectId) {
            const project = allProjects.find((p) => p.id === updates.projectId);
            if (project) {
              return { ...item, ...updates, projectName: project.name, isProductive: project.isProductive };
            }
          }
          return { ...item, ...updates };
        }
        return item;
      })
    );
  };

  const removeReportItem = (id: string) => {
    setReportItems(reportItems.filter((item) => item.id !== id));
  };

  const handleOpenConfirmDialog = (e: React.FormEvent) => {
    e.preventDefault();
    if (reportItems.length === 0) {
      toast({ title: "No Time Allocated", description: "Please add at least one project with hours.", variant: "destructive" });
      return;
    }
    if (totalAllocatedHours > workHoursAvailable) {
      toast({ title: "Hours Exceeded", description: `Total hours (${totalAllocatedHours.toFixed(1)}) exceed available hours (${workHoursAvailable.toFixed(1)})`, variant: "destructive" });
      return;
    }
    // Validate minimum 20 characters for each project description
    const invalidItems = reportItems.filter(item => item.description.trim().length < 20);
    if (invalidItems.length > 0) {
      toast({ 
        title: "Description Required", 
        description: `Each project must have at least 20 characters of description. ${invalidItems.length} item(s) need more detail.`, 
        variant: "destructive" 
      });
      return;
    }
    setShowConfirmDialog(true);
  };

  const handleConfirmSubmit = async () => {
    setIsSubmitting(true);
    try {
      await createReport.mutateAsync({
        title: autoTitle,
        report_date: effectiveDate,
        total_work_hours: workHoursAvailable,
        break_minutes: attendance?.break_duration || 0,
        net_work_hours: totalAllocatedHours,
        notes,
        items: reportItems.map((item) => ({
          project_id: item.projectId,
          project_name: item.projectName,
          hours: item.hours,
          is_productive: item.isProductive,
          description: item.description,
        })),
      });
      toast({ title: "Report Submitted", description: "Your daily report has been submitted successfully." });
      setReportItems([]);
      setNotes("");
      setShowConfirmDialog(false);
    } catch (error) {
      toast({ title: "Error", description: "Failed to submit report. Please try again.", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const productiveHours = useMemo(() => {
    return reportItems.filter(item => item.isProductive).reduce((sum, item) => sum + item.hours, 0);
  }, [reportItems]);

  const isCheckedIn = !!attendance?.check_in;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Submit Report</h1>
        <p className="text-muted-foreground">
          {isBackfill
            ? `Submitting report for ${format(new Date(effectiveDate + "T00:00:00"), "EEEE, MMM d, yyyy")}`
            : "Daily time allocation report"}
        </p>
      </div>

      <Tabs defaultValue={todayReport ? "history" : "submit"}>
        <TabsList>
          <TabsTrigger value="submit">Submit Report</TabsTrigger>
          <TabsTrigger value="history">Report History</TabsTrigger>
        </TabsList>

        <TabsContent value="submit" className="space-y-6">
          {todayReport ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle className="h-16 w-16 mx-auto mb-4 text-emerald-500" />
                <h2 className="text-xl font-semibold mb-2">Report Already Submitted</h2>
                <p className="text-muted-foreground">
                  You have already submitted your daily report for {isBackfill ? format(new Date(effectiveDate + "T00:00:00"), "MMM d, yyyy") : "today"}.
                </p>
                <p className="text-sm text-muted-foreground mt-2">Submitted: {todayReport.title}</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Confirmation Dialog */}
              <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <AlertDialogContent className="max-w-lg">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Confirm Daily Report Submission
                    </AlertDialogTitle>
                    <AlertDialogDescription>Please review your report before submitting.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Report Title</p>
                      <p className="font-medium">{autoTitle}</p>
                    </div>
                    <Separator />
                    <div className="grid grid-cols-3 gap-4 text-center">
                       <div>
                        <p className="text-2xl font-bold">{workHoursAvailable.toFixed(1)}h</p>
                        <p className="text-xs text-muted-foreground">Logged Today</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-primary">{totalAllocatedHours.toFixed(1)}h</p>
                        <p className="text-xs text-muted-foreground">Allocated</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-green-600 dark:text-green-400">{productiveHours.toFixed(1)}h</p>
                        <p className="text-xs text-muted-foreground">Productive</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Time Breakdown</p>
                     <div className="space-y-2 max-h-64 overflow-y-auto">
                        {reportItems.map((item) => (
                          <div key={item.id} className="p-3 bg-muted/50 rounded-lg space-y-1">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">{item.projectName}</span>
                                {!item.isProductive && <Badge variant="secondary" className="text-xs">Unproductive</Badge>}
                              </div>
                              <span className="font-medium">{item.hours.toFixed(1)}h</span>
                            </div>
                            {item.description && (
                              <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    {notes && (
                      <>
                        <Separator />
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">Additional Notes</p>
                          <p className="text-sm">{notes}</p>
                        </div>
                      </>
                    )}
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleConfirmSubmit} disabled={isSubmitting}>
                      {isSubmitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Submitting...</> : <><Send className="h-4 w-4 mr-2" />Submit Report</>}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <form onSubmit={handleOpenConfirmDialog}>
                <div className="grid gap-6 lg:grid-cols-3">
                  <div className="lg:col-span-2 space-y-6">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Send className="h-5 w-5" />Daily Report</CardTitle>
                        <CardDescription>Allocate your work hours across projects</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        <div className="space-y-2">
                          <Label>Report Title (Auto-generated)</Label>
                          <Input value={autoTitle} disabled className="bg-muted" />
                        </div>

                        <div className="grid grid-cols-3 gap-4 p-4 bg-muted/50 rounded-lg">
                          <div className="text-center">
                            <p className="text-2xl font-bold text-foreground">{workHoursAvailable.toFixed(1)}h</p>
                            <p className="text-xs text-muted-foreground">Logged Today</p>
                          </div>
                          <div className="text-center">
                            <p className="text-2xl font-bold text-primary">{totalAllocatedHours.toFixed(1)}h</p>
                            <p className="text-xs text-muted-foreground">Allocated</p>
                          </div>
                          <div className="text-center">
                            <p className={`text-2xl font-bold ${remainingHours < 0 ? "text-destructive" : "text-muted-foreground"}`}>{remainingHours.toFixed(1)}h</p>
                            <p className="text-xs text-muted-foreground">Remaining</p>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <Label>Time Allocation</Label>
                            <Button type="button" variant="outline" size="sm" onClick={addReportItem} disabled={availableProjects.length === 0}>
                              <Plus className="h-4 w-4 mr-1" />Add Project
                            </Button>
                          </div>

                          {reportItems.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground border rounded-lg border-dashed">
                              <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                              <p>No projects added yet</p>
                              <p className="text-sm">Click "Add Project" to allocate your time</p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {reportItems.map((item) => (
                                <div key={item.id} className="p-4 border rounded-lg space-y-3 bg-card">
                                  <div className="flex items-center gap-3">
                                    <div className="flex-1">
                                      <Select value={item.projectId} onValueChange={(value) => updateReportItem(item.id, { projectId: value })}>
                                        <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value={item.projectId}>{item.projectName}{!item.isProductive && " (Unproductive)"}</SelectItem>
                                          {availableProjects.map((project) => (
                                            <SelectItem key={project.id} value={project.id}>{project.name}{!project.isProductive && " (Unproductive)"}</SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    <div className="w-24">
                                      <Input
                                        type="number"
                                        min="0"
                                        max={Math.max(0, remainingHours + item.hours)}
                                        step="0.5"
                                        placeholder="Hours"
                                        value={item.hours || ""}
                                        onChange={(e) => {
                                          const newValue = parseFloat(e.target.value) || 0;
                                          const maxAllowed = remainingHours + item.hours;
                                          updateReportItem(item.id, { hours: Math.min(newValue, maxAllowed) });
                                        }}
                                      />
                                    </div>
                                    <Button type="button" variant="ghost" size="icon" onClick={() => removeReportItem(item.id)}>
                                      <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                  </div>
                                  <div className="space-y-1">
                                    <Textarea
                                      placeholder="Describe what you worked on (min 20 characters)..."
                                      value={item.description}
                                      onChange={(e) => updateReportItem(item.id, { description: e.target.value })}
                                      rows={2}
                                      className={item.description.trim().length > 0 && item.description.trim().length < 20 ? "border-destructive" : ""}
                                      maxLength={1000}
                                    />
                                    <div className="flex items-center justify-between">
                                      <p className={`text-xs ${item.description.trim().length < 20 ? "text-destructive" : "text-muted-foreground"}`}>
                                        {item.description.trim().length < 20
                                          ? `${20 - item.description.trim().length} more characters needed`
                                          : "✓ Description OK"}
                                      </p>
                                      <span className={`text-xs ${item.description.length >= 900 ? "text-destructive font-medium" : "text-muted-foreground"}`}>
                                        {item.description.length}/1000
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="notes">Additional Notes (Optional)</Label>
                          <Textarea id="notes" placeholder="Any additional notes about your day..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
                        </div>

                        {!isCheckedIn && (
                          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            You must check in before submitting a daily report.
                          </div>
                        )}

                        <Button type="submit" disabled={isSubmitting || reportItems.length === 0 || !isCheckedIn} className="w-full">
                          {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                          Submit Report
                        </Button>
                      </CardContent>
                    </Card>
                  </div>

                  <div>
                    <Card className="sticky top-6">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg"><Clock className="h-5 w-5" />Time Allocation</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {chartData.length > 0 && chartData.some(d => d.value > 0) ? (
                          <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                              <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="value" label={({ name, value }) => `${value.toFixed(1)}h`} labelLine={false}>
                                {chartData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.name === "Unallocated" ? "hsl(var(--muted))" : entry.isProductive ? COLORS[index % COLORS.length] : "hsl(var(--destructive) / 0.6)"} />
                                ))}
                              </Pie>
                              <Tooltip formatter={(value: number) => `${value.toFixed(1)} hours`} />
                              <Legend layout="vertical" align="left" verticalAlign="bottom" wrapperStyle={{ fontSize: "12px" }} />
                            </PieChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                            <div className="text-center">
                              <Clock className="h-12 w-12 mx-auto mb-2 opacity-30" />
                              <p className="text-sm">Add projects to see allocation</p>
                            </div>
                          </div>
                        )}
                        <div className="mt-4 pt-4 border-t space-y-2">
                          <div className="flex items-center gap-2 text-sm"><div className="w-3 h-3 rounded-full bg-primary" /><span>Productive Time</span></div>
                          <div className="flex items-center gap-2 text-sm"><div className="w-3 h-3 rounded-full bg-destructive/60" /><span>Unproductive (R&D)</span></div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </form>
            </>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" />Report History</CardTitle>
              <CardDescription>Your recently submitted reports</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />)}
                </div>
              ) : myReports.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
                  <p className="text-muted-foreground">No reports submitted yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myReports.map((report) => (
                    <div key={report.id} className="flex items-center justify-between p-4 rounded-lg border bg-card hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{report.title}</p>
                          <p className="text-sm text-muted-foreground">{format(new Date(report.report_date), "EEEE, MMMM d, yyyy")}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="font-semibold flex items-center gap-1"><Clock className="h-4 w-4 text-muted-foreground" />{report.net_work_hours}h</p>
                          <p className="text-xs text-muted-foreground">{report.break_minutes ? `${report.break_minutes}m break` : "No break"}</p>
                        </div>
                        <Badge variant="outline" className={statusColors[report.status || "submitted"]}>{report.status || "submitted"}</Badge>
                        <Button variant="ghost" size="icon" onClick={() => setSelectedReport(report)}><Eye className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Report Detail Modal */}
      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedReport?.title}</DialogTitle>
            <DialogDescription>{selectedReport && format(new Date(selectedReport.report_date), "EEEE, MMMM d, yyyy")}</DialogDescription>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold">{selectedReport.total_work_hours}h</p>
                  <p className="text-xs text-muted-foreground">Total Hours</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold">{selectedReport.break_minutes || 0}m</p>
                  <p className="text-xs text-muted-foreground">Break Time</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-muted/50">
                  <p className="text-2xl font-bold">{selectedReport.net_work_hours}h</p>
                  <p className="text-xs text-muted-foreground">Net Hours</p>
                </div>
              </div>
              {selectedReport.notes && (
                <div>
                  <p className="text-sm font-medium mb-1">Notes</p>
                  <p className="text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">{selectedReport.notes}</p>
                </div>
              )}
              <div className="flex items-center justify-between pt-2">
                <Badge variant="outline" className={statusColors[selectedReport.status || "submitted"]}>
                  <CheckCircle className="h-3 w-3 mr-1" />{selectedReport.status || "submitted"}
                </Badge>
                <p className="text-xs text-muted-foreground">Submitted {format(new Date(selectedReport.created_at), "MMM d, yyyy 'at' h:mm a")}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
