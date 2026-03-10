import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useProjects } from "@/hooks/useProjects";
import { useEmployees } from "@/hooks/useEmployees";
import { useToast } from "@/hooks/use-toast";
import { AuditGradeBadge } from "@/components/pmo/AuditGradeBadge";
import { calculateMilestoneScore, calculateReportEvaluationScore, calculateProjectHealthScore } from "@/hooks/usePmoScoreCalculation";
import { Save, Plus, Loader2, Lock, CheckCircle2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// PM Report Evaluation documents
const REPORT_DOCUMENTS = [
  { name: "Project Charter", weight: 9 },
  { name: "Stakeholders Register", weight: 9 },
  { name: "Communication Matrix", weight: 9 },
  { name: "Risk Register", weight: 9 },
  { name: "Issue Log", weight: 8 },
  { name: "Lesson Learned Register", weight: 8 },
  { name: "Change Log", weight: 8 },
  { name: "Team Charter", weight: 8 },
  { name: "Product Roadmap", weight: 8 },
  { name: "Technical Documents", weight: 8 },
  { name: "Project Closure Report", weight: 8 },
  { name: "Sanity Checklist", weight: 8 },
];

interface LocalAnswer {
  question_id: string;
  applicable: boolean;
  weight: number;
  attained_score: number | null;
  comments: string;
  resolution: string;
  notes: string;
}

interface LocalReportEval {
  document_name: string;
  weight: number;
  attained_score: number | null;
  remarks: string;
  display_order: number;
}

export default function PMAuditCriteria() {
  const { organization } = useUserOrganization();
  const orgId = organization?.id;
  const { projects } = useProjects();
  const { employees } = useEmployees();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedPmId, setSelectedPmId] = useState("");
  const [auditBy, setAuditBy] = useState("");
  const [auditDate, setAuditDate] = useState(new Date().toISOString().split("T")[0]);
  const [nextAuditDate, setNextAuditDate] = useState("");
  const [meetingAttendees, setMeetingAttendees] = useState("");
  const [currentPhase, setCurrentPhase] = useState("");
  const [remarks, setRemarks] = useState("");
  const [projectIssues, setProjectIssues] = useState("");
  const [clientIssues, setClientIssues] = useState("");
  const [resourceIssues, setResourceIssues] = useState("");
  const [timelineIssues, setTimelineIssues] = useState("");
  const [answers, setAnswers] = useState<Record<string, LocalAnswer>>({});
  const [reportEvals, setReportEvals] = useState<LocalReportEval[]>(
    REPORT_DOCUMENTS.map((d, i) => ({ document_name: d.name, weight: d.weight, attained_score: null, remarks: "", display_order: i }))
  );
  const [activeTab, setActiveTab] = useState("report");
  const [isSaving, setIsSaving] = useState(false);
  const [healthAnswers, setHealthAnswers] = useState<Record<string, number | null>>({});
  const [violationToggles, setViolationToggles] = useState<Record<string, boolean>>({});
  const [sessionStatus, setSessionStatus] = useState<string>("draft");

  const isFinalized = sessionStatus === "finalized";

  // Fetch milestones
  const { data: milestones } = useQuery({
    queryKey: ["pmo-pm-milestones", orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const { data } = await supabase
        .from("pmo_pm_milestones")
        .select("*")
        .eq("organization_id", orgId)
        .order("display_order");
      return data || [];
    },
    enabled: !!orgId,
  });

  // Fetch questions
  const { data: questions } = useQuery({
    queryKey: ["pmo-pm-questions", orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const { data } = await supabase
        .from("pmo_pm_questions")
        .select("*")
        .eq("organization_id", orgId)
        .order("display_order");
      return data || [];
    },
    enabled: !!orgId,
  });

  // Fetch project health areas & questions
  const { data: healthAreas } = useQuery({
    queryKey: ["pmo-health-areas", orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const { data } = await supabase.from("pmo_pm_project_health_areas").select("*").eq("organization_id", orgId).order("display_order");
      return data || [];
    },
    enabled: !!orgId,
  });

  const { data: healthQuestions } = useQuery({
    queryKey: ["pmo-health-questions"],
    queryFn: async () => {
      if (!healthAreas?.length) return [];
      const areaIds = healthAreas.map((a: any) => a.id);
      const { data } = await supabase.from("pmo_pm_project_health_questions").select("*").in("area_id", areaIds).order("display_order");
      return data || [];
    },
    enabled: !!healthAreas?.length,
  });

  // Initialize answers for ALL questions when they load so scoring reacts live
  useEffect(() => {
    if (!questions || questions.length === 0) return;
    setAnswers((prev) => {
      const updated = { ...prev };
      let changed = false;
      for (const q of questions) {
        if (!updated[q.id]) {
          updated[q.id] = {
            question_id: q.id,
            applicable: true,
            weight: (q as any).default_weight ?? 0,
            attained_score: null,
            comments: "",
            resolution: "",
            notes: "",
          };
          changed = true;
        }
      }
      return changed ? updated : prev;
    });
  }, [questions]);

  // Initialize health answers for ALL health questions
  useEffect(() => {
    if (!healthQuestions || healthQuestions.length === 0) return;
    setHealthAnswers((prev) => {
      const updated = { ...prev };
      let changed = false;
      for (const q of healthQuestions) {
        if (updated[q.id] === undefined) {
          updated[q.id] = null;
          changed = true;
        }
      }
      return changed ? updated : prev;
    });
  }, [healthQuestions]);

  // Fetch critical violation definitions
  const { data: violationDefs } = useQuery({
    queryKey: ["pmo-violation-defs", orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const { data } = await supabase.from("pmo_pm_critical_violation_defs").select("*").eq("organization_id", orgId).order("display_order");
      return data || [];
    },
    enabled: !!orgId,
  });

  // Fetch current month audit sessions
  const now = new Date();
  const { data: currentMonthSessions, refetch: refetchSessions } = useQuery({
    queryKey: ["pmo-pm-sessions", orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const { data } = await supabase
        .from("pmo_pm_audit_sessions")
        .select("*, pmo_audit_months(*), projects(name), employees:pm_employee_id(first_name, last_name)")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false });
      return data || [];
    },
    enabled: !!orgId,
  });

  // Auto-load session from URL query param
  useEffect(() => {
    const sessionParam = searchParams.get("session");
    if (sessionParam && currentMonthSessions && !selectedSessionId) {
      const found = currentMonthSessions.find((s: any) => s.id === sessionParam);
      if (found) {
        handleLoadSession(sessionParam);
      }
    }
  }, [searchParams, currentMonthSessions]);

  // PM employees
  const pmEmployees = useMemo(() => {
    return employees?.filter((e) => {
      const d = (e.designation || "").toLowerCase();
      return d.includes("project manager") || d.includes("engagement manager") || d.includes("product manager") || d.includes("pmo");
    }) || [];
  }, [employees]);

  // Milestone scores calculation
  const milestoneScores = useMemo(() => {
    if (!milestones || !questions) return [];
    return milestones
      .filter((m: any) => m.name !== "Project Health" && m.name !== "Report Evaluation")
      .map((m: any) => {
        const mQuestions = questions.filter((q: any) => q.milestone_id === m.id);
        const mAnswers = mQuestions.map((q: any) => {
          const a = answers[q.id];
          return {
            applicable: a?.applicable ?? true,
            weight: a?.weight ?? 0,
            attained_score: a?.attained_score ?? null,
          };
        });
        const calc = calculateMilestoneScore(mAnswers, m.weight);
        return { ...calc, milestoneId: m.id, milestoneName: m.name, weight: m.weight };
      });
  }, [milestones, questions, answers]);

  // Project Health score
  const projectHealthScore = useMemo(() => {
    if (!healthAreas || !healthQuestions) return 0;
    return calculateProjectHealthScore(
      healthAreas.map((a: any) => ({ id: a.id, weight: a.weight })),
      healthQuestions.map((q: any) => ({ id: q.id, area_id: q.area_id, default_weight: q.default_weight })),
      Object.entries(healthAnswers).map(([qId, score]) => ({ question_id: qId, score }))
    );
  }, [healthAreas, healthQuestions, healthAnswers]);

  // Project Health mapped to weight 50
  const projectHealthAggregated = (projectHealthScore / 100) * 50;

  const reportEvalScore = useMemo(() => {
    return calculateReportEvaluationScore(
      reportEvals.map((e) => ({ max_score: 5, weight: e.weight, attained_score: e.attained_score }))
    );
  }, [reportEvals]);

  const processEvaluation = useMemo(() => {
    return milestoneScores.reduce((sum, ms) => sum + ms.aggregatedScore, 0) + projectHealthAggregated;
  }, [milestoneScores, projectHealthAggregated]);

  // Violation penalties
  const totalViolationPenalty = useMemo(() => {
    if (!violationDefs || !milestoneScores) return 0;
    let penalty = 0;
    for (const ms of milestoneScores) {
      const msDefs = violationDefs.filter((d: any) => d.milestone_id === ms.milestoneId);
      const triggeredCount = msDefs.filter((d: any) => violationToggles[d.id]).length;
      if (triggeredCount > 0 && msDefs.length > 0) {
        const threshold = msDefs[0].threshold_percentage || 75;
        penalty += ms.aggregatedScore * (threshold / 100) * triggeredCount;
      }
    }
    return penalty;
  }, [violationDefs, milestoneScores, violationToggles]);

  const finalScoreWithout = (processEvaluation + reportEvalScore) / 2;
  const finalScoreWith = finalScoreWithout - totalViolationPenalty;

  // Create new session
  const handleCreateSession = async () => {
    if (!orgId || !selectedProjectId || !selectedPmId) {
      toast({ title: "Please select project and PM", variant: "destructive" });
      return;
    }

    let { data: month } = await supabase
      .from("pmo_audit_months")
      .select("id")
      .eq("organization_id", orgId)
      .eq("month", now.getMonth() + 1)
      .eq("year", now.getFullYear())
      .maybeSingle();

    if (!month) {
      const { data: newMonth } = await supabase
        .from("pmo_audit_months")
        .insert({ organization_id: orgId, month: now.getMonth() + 1, year: now.getFullYear() })
        .select("id")
        .single();
      month = newMonth;
    }

    if (!month) return;

    const { data: session, error } = await supabase
      .from("pmo_pm_audit_sessions")
      .insert({
        organization_id: orgId,
        audit_month_id: month.id,
        project_id: selectedProjectId,
        pm_employee_id: selectedPmId,
        audit_by: auditBy,
        audit_date: auditDate,
        next_audit_date: nextAuditDate || null,
        meeting_attendees: meetingAttendees,
        current_phase: currentPhase,
      })
      .select("id")
      .single();

    if (error) {
      toast({ title: "Error creating session", description: error.message, variant: "destructive" });
      return;
    }

    setSelectedSessionId(session.id);
    setSessionStatus("draft");
    refetchSessions();
    toast({ title: "Audit session created" });
  };

  // Save answers + health + violations + scores
  const handleSave = async () => {
    if (!selectedSessionId) return;
    setIsSaving(true);

    try {
      // Save answers
      const answerRows = Object.entries(answers).map(([qId, a]) => ({
        audit_session_id: selectedSessionId,
        question_id: qId,
        applicable: a.applicable,
        weight: a.weight,
        attained_score: a.attained_score,
        comments: a.comments,
        resolution: a.resolution,
        notes: a.notes,
      }));

      if (answerRows.length > 0) {
        await supabase.from("pmo_pm_answers").delete().eq("audit_session_id", selectedSessionId);
        await supabase.from("pmo_pm_answers").insert(answerRows);
      }

      // Save report evals
      await supabase.from("pmo_pm_report_evaluations").delete().eq("audit_session_id", selectedSessionId);
      await supabase.from("pmo_pm_report_evaluations").insert(
        reportEvals.map((e) => ({
          audit_session_id: selectedSessionId,
          document_name: e.document_name,
          max_score: 5,
          weight: e.weight,
          attained_score: e.attained_score,
          remarks: e.remarks,
          display_order: e.display_order,
        }))
      );

      // Save health answers
      await supabase.from("pmo_pm_health_answers").delete().eq("audit_session_id", selectedSessionId);
      const healthRows = Object.entries(healthAnswers)
        .filter(([_, score]) => score !== null)
        .map(([qId, score]) => ({
          audit_session_id: selectedSessionId,
          question_id: qId,
          score,
        }));
      if (healthRows.length > 0) {
        await supabase.from("pmo_pm_health_answers").insert(healthRows);
      }

      // Save violations
      await supabase.from("pmo_pm_violations").delete().eq("audit_session_id", selectedSessionId);
      const violationRows = Object.entries(violationToggles).map(([defId, triggered]) => ({
        audit_session_id: selectedSessionId,
        violation_def_id: defId,
        is_triggered: triggered,
      }));
      if (violationRows.length > 0) {
        await supabase.from("pmo_pm_violations").insert(violationRows);
      }

      // Update session fields + computed scores
      await supabase
        .from("pmo_pm_audit_sessions")
        .update({
          remarks,
          project_related_issues: projectIssues,
          client_related_issues: clientIssues,
          resource_related_issues: resourceIssues,
          timeline_issues: timelineIssues,
          audit_by: auditBy,
          meeting_attendees: meetingAttendees,
          current_phase: currentPhase,
          audit_date: auditDate,
          next_audit_date: nextAuditDate || null,
          process_eval_score: processEvaluation,
          report_eval_score: reportEvalScore,
          health_score: projectHealthAggregated,
          violation_penalty: totalViolationPenalty,
          final_score: finalScoreWith,
        })
        .eq("id", selectedSessionId);

      toast({ title: "Audit saved successfully" });
    } catch (err: any) {
      toast({ title: "Error saving", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  // Finalize audit
  const handleFinalize = async () => {
    if (!selectedSessionId) return;
    await handleSave();

    const { error } = await supabase
      .from("pmo_pm_audit_sessions")
      .update({ status: "finalized" })
      .eq("id", selectedSessionId);

    if (error) {
      toast({ title: "Error finalizing", description: error.message, variant: "destructive" });
      return;
    }

    setSessionStatus("finalized");
    refetchSessions();
    queryClient.invalidateQueries({ queryKey: ["pmo-pm-sessions-summary"] });
    toast({ title: "Audit finalized and locked" });
  };

  // Load session data
  const handleLoadSession = async (sessionId: string) => {
    setSelectedSessionId(sessionId);
    const session = currentMonthSessions?.find((s: any) => s.id === sessionId);
    if (session) {
      setSelectedProjectId(session.project_id || "");
      setSelectedPmId(session.pm_employee_id || "");
      setAuditBy(session.audit_by || "");
      setAuditDate(session.audit_date || "");
      setNextAuditDate(session.next_audit_date || "");
      setMeetingAttendees(session.meeting_attendees || "");
      setCurrentPhase(session.current_phase || "");
      setRemarks(session.remarks || "");
      setProjectIssues(session.project_related_issues || "");
      setClientIssues(session.client_related_issues || "");
      setResourceIssues(session.resource_related_issues || "");
      setTimelineIssues(session.timeline_issues || "");
      setSessionStatus(session.status || "draft");
    }

    // Load answers
    const { data: savedAnswers } = await supabase
      .from("pmo_pm_answers")
      .select("*")
      .eq("audit_session_id", sessionId);

    if (savedAnswers) {
      const map: Record<string, LocalAnswer> = {};
      savedAnswers.forEach((a: any) => {
        map[a.question_id] = {
          question_id: a.question_id,
          applicable: a.applicable,
          weight: a.weight,
          attained_score: a.attained_score,
          comments: a.comments || "",
          resolution: a.resolution || "",
          notes: a.notes || "",
        };
      });
      setAnswers(map);
    }

    // Load report evals
    const { data: savedEvals } = await supabase
      .from("pmo_pm_report_evaluations")
      .select("*")
      .eq("audit_session_id", sessionId)
      .order("display_order");

    if (savedEvals && savedEvals.length > 0) {
      setReportEvals(
        savedEvals.map((e: any) => ({
          document_name: e.document_name,
          weight: e.weight,
          attained_score: e.attained_score,
          remarks: e.remarks || "",
          display_order: e.display_order,
        }))
      );
    }

    // Load health answers
    const { data: savedHealth } = await supabase
      .from("pmo_pm_health_answers")
      .select("*")
      .eq("audit_session_id", sessionId);

    if (savedHealth && savedHealth.length > 0) {
      const hMap: Record<string, number | null> = {};
      savedHealth.forEach((h: any) => {
        hMap[h.question_id] = h.score;
      });
      setHealthAnswers((prev) => ({ ...prev, ...hMap }));
    }

    // Load violations
    const { data: savedViolations } = await supabase
      .from("pmo_pm_violations")
      .select("*")
      .eq("audit_session_id", sessionId);

    if (savedViolations && savedViolations.length > 0) {
      const vMap: Record<string, boolean> = {};
      savedViolations.forEach((v: any) => {
        vMap[v.violation_def_id] = v.is_triggered;
      });
      setViolationToggles(vMap);
    }
  };

  const updateAnswer = (qId: string, updates: Partial<LocalAnswer>) => {
    if (isFinalized) return;
    setAnswers((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], question_id: qId, applicable: true, weight: 0, attained_score: null, comments: "", resolution: "", notes: "", ...prev[qId], ...updates },
    }));
  };

  const updateReportEval = (index: number, updates: Partial<LocalReportEval>) => {
    if (isFinalized) return;
    setReportEvals((prev) => prev.map((e, i) => (i === index ? { ...e, ...updates } : e)));
  };

  const renderMilestoneTab = (milestone: any) => {
    const mQuestions = questions?.filter((q: any) => q.milestone_id === milestone.id) || [];

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">{milestone.name} (Weight: {milestone.weight})</h3>
          {milestoneScores.find((ms) => ms.milestoneId === milestone.id) && (
            <Badge variant="outline">
              Score: {milestoneScores.find((ms) => ms.milestoneId === milestone.id)!.aggregatedScore.toFixed(2)} / {milestone.weight}
            </Badge>
          )}
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8">#</TableHead>
                <TableHead className="min-w-[300px]">Question</TableHead>
                <TableHead className="w-20">Applicable</TableHead>
                <TableHead className="w-20">Weight</TableHead>
                <TableHead className="w-24">Score (1-5)</TableHead>
                <TableHead className="w-24">Agg. Score</TableHead>
                <TableHead className="min-w-[150px]">Comments</TableHead>
                <TableHead className="min-w-[150px]">Resolution</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mQuestions.map((q: any, idx: number) => {
                const a = answers[q.id] || { applicable: true, weight: 0, attained_score: null };
                const aggScore = a.applicable && a.attained_score ? (a.weight * a.attained_score) / 5 : 0;
                return (
                  <TableRow key={q.id}>
                    <TableCell>{idx + 1}</TableCell>
                    <TableCell className="text-sm">{q.question_text}</TableCell>
                    <TableCell>
                      <Switch
                        checked={a.applicable}
                        onCheckedChange={(v) => updateAnswer(q.id, { applicable: v })}
                        disabled={isFinalized}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        className="w-16"
                        value={a.weight ?? ""}
                        onChange={(e) => updateAnswer(q.id, { weight: parseFloat(e.target.value) || 0 })}
                        disabled={isFinalized}
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        value={a.attained_score?.toString() || ""}
                        onValueChange={(v) => updateAnswer(q.id, { attained_score: parseInt(v) })}
                        disabled={!a.applicable || isFinalized}
                      >
                        <SelectTrigger className="w-16"><SelectValue placeholder="-" /></SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <SelectItem key={s} value={s.toString()}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="font-medium">{aggScore.toFixed(2)}</TableCell>
                    <TableCell>
                      <Input
                        value={answers[q.id]?.comments || ""}
                        onChange={(e) => updateAnswer(q.id, { comments: e.target.value })}
                        placeholder="Comments"
                        disabled={isFinalized}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={answers[q.id]?.resolution || ""}
                        onChange={(e) => updateAnswer(q.id, { resolution: e.target.value })}
                        placeholder="Resolution"
                        disabled={isFinalized}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">PM Audit - Monthly Criteria</h1>
          <p className="text-muted-foreground">Evaluate Project Managers against structured milestones</p>
        </div>
        {selectedSessionId && (
          <div className="flex items-center gap-2">
            {isFinalized && (
              <Badge variant="default" className="bg-success text-success-foreground gap-1">
                <Lock className="h-3 w-3" /> Finalized
              </Badge>
            )}
            {!isFinalized && (
              <>
                <Button onClick={handleSave} disabled={isSaving} variant="outline">
                  {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  Save Draft
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button disabled={isSaving}>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Finalize Audit
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Finalize this audit?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Once finalized, all scores will be locked and the audit cannot be edited. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleFinalize}>Finalize</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Main content */}
        <div className="lg:col-span-3 space-y-6">
          {/* Session selector / creator */}
          <Card>
            <CardHeader>
              <CardTitle>Audit Session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {currentMonthSessions && currentMonthSessions.length > 0 && (
                <div className="space-y-2">
                  <Label>Load Existing Session</Label>
                  <Select value={selectedSessionId || ""} onValueChange={handleLoadSession}>
                    <SelectTrigger><SelectValue placeholder="Select a session" /></SelectTrigger>
                    <SelectContent>
                      {currentMonthSessions.map((s: any) => (
                        <SelectItem key={s.id} value={s.id}>
                          {(s as any).projects?.name || "Unknown"} - {(s as any).employees?.first_name} {(s as any).employees?.last_name} ({s.status})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Project</Label>
                  <Select value={selectedProjectId} onValueChange={setSelectedProjectId} disabled={isFinalized}>
                    <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                    <SelectContent>
                      {projects?.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Project Manager</Label>
                  <Select value={selectedPmId} onValueChange={setSelectedPmId} disabled={isFinalized}>
                    <SelectTrigger><SelectValue placeholder="Select PM" /></SelectTrigger>
                    <SelectContent>
                      {pmEmployees.map((e) => (
                        <SelectItem key={e.id} value={e.id}>{e.first_name} {e.last_name} ({e.designation})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Audit By</Label>
                  <Input value={auditBy} onChange={(e) => setAuditBy(e.target.value)} placeholder="Auditor name" disabled={isFinalized} />
                </div>
                <div className="space-y-2">
                  <Label>Audit Date</Label>
                  <Input type="date" value={auditDate} onChange={(e) => setAuditDate(e.target.value)} disabled={isFinalized} />
                </div>
                <div className="space-y-2">
                  <Label>Next Audit Date</Label>
                  <Input type="date" value={nextAuditDate} onChange={(e) => setNextAuditDate(e.target.value)} disabled={isFinalized} />
                </div>
                <div className="space-y-2">
                  <Label>Current Phase</Label>
                  <Select value={currentPhase} onValueChange={setCurrentPhase} disabled={isFinalized}>
                    <SelectTrigger><SelectValue placeholder="Select phase" /></SelectTrigger>
                    <SelectContent>
                      {["Initiation", "Planning", "Execution", "Monitoring & Control", "Closure"].map((p) => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Meeting Attendees</Label>
                  <Input value={meetingAttendees} onChange={(e) => setMeetingAttendees(e.target.value)} placeholder="Names of attendees" disabled={isFinalized} />
                </div>
              </div>
              {!selectedSessionId && (
                <Button onClick={handleCreateSession}>
                  <Plus className="h-4 w-4 mr-2" />Create Audit Session
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Tabbed audit form */}
          {selectedSessionId && milestones && (
            <Card>
              <CardContent className="pt-6">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <ScrollArea className="w-full">
                    <TabsList className="w-full flex-wrap h-auto gap-1 p-1">
                      <TabsTrigger value="report" className="text-xs">Report</TabsTrigger>
                      {milestones
                        .filter((m: any) => m.name !== "Project Health" && m.name !== "Report Evaluation")
                        .map((m: any) => (
                          <TabsTrigger key={m.id} value={m.id} className="text-xs">{m.name}</TabsTrigger>
                        ))}
                      <TabsTrigger value="health" className="text-xs">Project Health</TabsTrigger>
                      <TabsTrigger value="violations" className="text-xs">Critical Violations</TabsTrigger>
                      <TabsTrigger value="remarks" className="text-xs">Remarks</TabsTrigger>
                    </TabsList>
                  </ScrollArea>

                  {/* Report Evaluation tab */}
                  <TabsContent value="report">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">Report Evaluation</h3>
                        <Badge variant="outline">Score: {reportEvalScore.toFixed(2)} / 100</Badge>
                      </div>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-8">#</TableHead>
                            <TableHead>Document</TableHead>
                            <TableHead className="w-20">Max Score</TableHead>
                            <TableHead className="w-20">Weight</TableHead>
                            <TableHead className="w-24">Score (1-5)</TableHead>
                            <TableHead className="w-24">Agg. Score</TableHead>
                            <TableHead className="min-w-[150px]">Remarks</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {reportEvals.map((e, idx) => {
                            const agg = e.attained_score ? (e.attained_score / 5) * e.weight : 0;
                            return (
                              <TableRow key={idx}>
                                <TableCell>{idx + 1}</TableCell>
                                <TableCell>{e.document_name}</TableCell>
                                <TableCell>5</TableCell>
                                <TableCell>{e.weight}</TableCell>
                                <TableCell>
                                  <Select
                                    value={e.attained_score?.toString() || ""}
                                    onValueChange={(v) => updateReportEval(idx, { attained_score: parseInt(v) })}
                                    disabled={isFinalized}
                                  >
                                    <SelectTrigger className="w-16"><SelectValue placeholder="-" /></SelectTrigger>
                                    <SelectContent>
                                      {[1, 2, 3, 4, 5].map((s) => (
                                        <SelectItem key={s} value={s.toString()}>{s}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </TableCell>
                                <TableCell className="font-medium">{agg.toFixed(2)}</TableCell>
                                <TableCell>
                                  <Input
                                    value={e.remarks}
                                    onChange={(ev) => updateReportEval(idx, { remarks: ev.target.value })}
                                    placeholder="Remarks"
                                    disabled={isFinalized}
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </TabsContent>

                  {/* Milestone tabs */}
                  {milestones
                    .filter((m: any) => m.name !== "Project Health" && m.name !== "Report Evaluation")
                    .map((m: any) => (
                      <TabsContent key={m.id} value={m.id}>
                        {renderMilestoneTab(m)}
                      </TabsContent>
                    ))}

                  {/* Project Health tab */}
                  <TabsContent value="health">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">Project Health (Weight: 50)</h3>
                        <Badge variant="outline">Score: {projectHealthScore.toFixed(1)}/100 → {projectHealthAggregated.toFixed(1)}/50</Badge>
                      </div>
                      {healthAreas?.map((area: any) => {
                        const areaQuestions = healthQuestions?.filter((q: any) => q.area_id === area.id) || [];
                        return (
                          <div key={area.id} className="space-y-2">
                            <h4 className="font-medium text-sm">{area.area_name} (Weight: {area.weight})</h4>
                            {area.evidence_description && (
                              <p className="text-xs text-muted-foreground">Evidence: {area.evidence_description}</p>
                            )}
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="w-8">#</TableHead>
                                  <TableHead className="min-w-[300px]">Question</TableHead>
                                  <TableHead className="w-20">Ref Weight</TableHead>
                                  <TableHead className="w-24">Score (1-5)</TableHead>
                                  <TableHead className="w-24">Weighted</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {areaQuestions.map((q: any, idx: number) => {
                                  const qWeight = q.default_weight ?? (areaQuestions.length > 0 ? area.weight / areaQuestions.length : 0);
                                  const score = healthAnswers[q.id] ?? null;
                                  const weighted = score ? (qWeight / 5) * score : 0;
                                  return (
                                    <TableRow key={q.id}>
                                      <TableCell>{idx + 1}</TableCell>
                                      <TableCell className="text-sm">{q.question_text}</TableCell>
                                      <TableCell>{qWeight.toFixed(2)}</TableCell>
                                      <TableCell>
                                        <Select
                                          value={score?.toString() || ""}
                                          onValueChange={(v) => !isFinalized && setHealthAnswers(prev => ({ ...prev, [q.id]: parseInt(v) }))}
                                          disabled={isFinalized}
                                        >
                                          <SelectTrigger className="w-16"><SelectValue placeholder="-" /></SelectTrigger>
                                          <SelectContent>{[1, 2, 3, 4, 5].map(s => <SelectItem key={s} value={s.toString()}>{s}</SelectItem>)}</SelectContent>
                                        </Select>
                                      </TableCell>
                                      <TableCell className="font-medium">{weighted.toFixed(2)}</TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </div>
                        );
                      })}
                    </div>
                  </TabsContent>

                  {/* Critical Violations tab */}
                  <TabsContent value="violations">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">Critical Violations</h3>
                        <Badge variant={totalViolationPenalty > 0 ? "destructive" : "outline"}>
                          Penalty: -{totalViolationPenalty.toFixed(2)}
                        </Badge>
                      </div>
                      {milestones?.filter((m: any) => m.name !== "Project Health" && m.name !== "Report Evaluation").map((m: any) => {
                        const mViolations = violationDefs?.filter((v: any) => v.milestone_id === m.id) || [];
                        if (mViolations.length === 0) return null;
                        return (
                          <div key={m.id} className="space-y-2">
                            <h4 className="font-medium text-sm">{m.name} (Threshold: {mViolations[0]?.threshold_percentage}%)</h4>
                            <div className="space-y-2">
                              {mViolations.map((v: any) => (
                                <div key={v.id} className="flex items-center gap-3 pl-2">
                                  <Switch
                                    checked={!!violationToggles[v.id]}
                                    onCheckedChange={(checked) => !isFinalized && setViolationToggles(prev => ({ ...prev, [v.id]: checked }))}
                                    disabled={isFinalized}
                                  />
                                  <span className="text-sm">{v.violation_description}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </TabsContent>

                  {/* Remarks tab */}
                  <TabsContent value="remarks">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Audit Remarks</Label>
                        <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={4} placeholder="Comprehensive audit remarks..." disabled={isFinalized} />
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Project Related Issues</Label>
                          <Textarea value={projectIssues} onChange={(e) => setProjectIssues(e.target.value)} rows={3} disabled={isFinalized} />
                        </div>
                        <div className="space-y-2">
                          <Label>Client Related Issues</Label>
                          <Textarea value={clientIssues} onChange={(e) => setClientIssues(e.target.value)} rows={3} disabled={isFinalized} />
                        </div>
                        <div className="space-y-2">
                          <Label>Resource Related Issues</Label>
                          <Textarea value={resourceIssues} onChange={(e) => setResourceIssues(e.target.value)} rows={3} disabled={isFinalized} />
                        </div>
                        <div className="space-y-2">
                          <Label>Timeline Issues</Label>
                          <Textarea value={timelineIssues} onChange={(e) => setTimelineIssues(e.target.value)} rows={3} disabled={isFinalized} />
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Score Summary Panel */}
        <div className="space-y-4">
          <Card className="sticky top-20">
            <CardHeader>
              <CardTitle className="text-sm">Score Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedSessionId ? (
                <>
                  <div className="text-center mb-4">
                    <AuditGradeBadge percentage={finalScoreWith} type="pm" />
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Report Eval</span>
                      <span className="font-medium">{reportEvalScore.toFixed(1)}/100</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Process Eval</span>
                      <span className="font-medium">{processEvaluation.toFixed(1)}/100</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Health Score</span>
                      <span className="font-medium">{projectHealthAggregated.toFixed(1)}/50</span>
                    </div>
                    <hr className="border-border" />
                    <div className="flex justify-between font-semibold">
                      <span>Without Violations</span>
                      <span>{finalScoreWithout.toFixed(1)}%</span>
                    </div>
                    {totalViolationPenalty > 0 && (
                      <div className="flex justify-between text-destructive">
                        <span>Violation Penalty</span>
                        <span>-{totalViolationPenalty.toFixed(1)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-base">
                      <span>Final Score</span>
                      <span>{finalScoreWith.toFixed(1)}%</span>
                    </div>
                  </div>

                  <hr className="border-border" />

                  <div className="space-y-1 text-xs">
                    {milestoneScores.map((ms) => (
                      <div key={ms.milestoneId} className="flex justify-between">
                        <span className="text-muted-foreground truncate mr-2">{ms.milestoneName}</span>
                        <span>{ms.aggregatedScore.toFixed(1)}/{ms.weight}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">Create or select a session to see scores</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
