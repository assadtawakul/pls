import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { Save, Plus, Loader2, Lock, CheckCircle2 } from "lucide-react";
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

interface LocalQAAnswer {
  question_id: string;
  applicable: boolean;
  weight: number;
  score: number | null;
  comments: string;
  resolution: string;
}

export default function QAAuditCriteria() {
  const { organization } = useUserOrganization();
  const orgId = organization?.id;
  const { projects } = useProjects();
  const { employees } = useEmployees();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedQaId, setSelectedQaId] = useState("");
  const [auditBy, setAuditBy] = useState("");
  const [auditDate, setAuditDate] = useState(new Date().toISOString().split("T")[0]);
  const [nextAuditDate, setNextAuditDate] = useState("");
  const [meetingAttendees, setMeetingAttendees] = useState("");
  const [currentPhase, setCurrentPhase] = useState("");
  const [remarks, setRemarks] = useState("");
  const [issuesFeedback, setIssuesFeedback] = useState("");
  const [answers, setAnswers] = useState<Record<string, LocalQAAnswer>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [sessionStatus, setSessionStatus] = useState<string>("draft");

  const isFinalized = sessionStatus === "finalized";
  const now = new Date();

  // Fetch QA questions
  const { data: qaQuestions } = useQuery({
    queryKey: ["pmo-qa-questions", orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const { data } = await supabase
        .from("pmo_qa_questions")
        .select("*")
        .eq("organization_id", orgId)
        .order("display_order");
      return data || [];
    },
    enabled: !!orgId,
  });

  // Fetch sessions
  const { data: sessions, refetch: refetchSessions } = useQuery({
    queryKey: ["pmo-qa-sessions", orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const { data } = await supabase
        .from("pmo_qa_audit_sessions")
        .select("*, projects(name), employees:qa_employee_id(first_name, last_name)")
        .eq("organization_id", orgId)
        .order("created_at", { ascending: false });
      return data || [];
    },
    enabled: !!orgId,
  });

  // Auto-load session from URL query param
  useEffect(() => {
    const sessionParam = searchParams.get("session");
    if (sessionParam && sessions && !selectedSessionId) {
      const found = sessions.find((s: any) => s.id === sessionParam);
      if (found) {
        handleLoadSession(sessionParam);
      }
    }
  }, [searchParams, sessions]);

  // QA employees
  const qaEmployees = useMemo(() => {
    return employees?.filter((e) => {
      const d = (e.designation || "").toLowerCase();
      return d.includes("qa") || d.includes("quality") || d.includes("sqa") || d.includes("test");
    }) || [];
  }, [employees]);

  // Score calculation
  const scoreCalc = useMemo(() => {
    if (!qaQuestions) return { totalWeight: 0, totalScore: 0, kpi: 0, percentage: 0 };
    let totalWeight = 0;
    let totalScore = 0;
    qaQuestions.forEach((q: any) => {
      const a = answers[q.id];
      if (a?.applicable !== false) {
        const w = a?.weight ?? q.max_weight;
        totalWeight += w;
        if (a?.score) totalScore += a.score;
      }
    });
    const kpi = totalWeight > 0 ? totalScore / totalWeight : 0;
    return { totalWeight, totalScore, kpi, percentage: kpi * 100 };
  }, [qaQuestions, answers]);

  const handleCreateSession = async () => {
    if (!orgId || !selectedProjectId || !selectedQaId) {
      toast({ title: "Please select project and QA", variant: "destructive" });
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
      .from("pmo_qa_audit_sessions")
      .insert({
        organization_id: orgId,
        audit_month_id: month.id,
        project_id: selectedProjectId,
        qa_employee_id: selectedQaId,
        audit_by: auditBy,
        audit_date: auditDate,
        next_audit_date: nextAuditDate || null,
        meeting_attendees: meetingAttendees,
        current_phase: currentPhase,
      })
      .select("id")
      .single();

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    setSelectedSessionId(session.id);
    setSessionStatus("draft");
    refetchSessions();
    toast({ title: "QA Audit session created" });
  };

  const handleSave = async () => {
    if (!selectedSessionId) return;
    setIsSaving(true);
    try {
      const answerRows = Object.entries(answers).map(([qId, a]) => ({
        audit_session_id: selectedSessionId,
        question_id: qId,
        applicable: a.applicable,
        weight: a.weight,
        score: a.score,
        comments: a.comments,
        resolution: a.resolution,
      }));

      if (answerRows.length > 0) {
        await supabase.from("pmo_qa_answers").delete().eq("audit_session_id", selectedSessionId);
        await supabase.from("pmo_qa_answers").insert(answerRows);
      }

      await supabase
        .from("pmo_qa_audit_sessions")
        .update({
          remarks,
          issues_feedback: issuesFeedback,
          audit_by: auditBy,
          meeting_attendees: meetingAttendees,
          current_phase: currentPhase,
          audit_date: auditDate,
          next_audit_date: nextAuditDate || null,
          final_score: scoreCalc.percentage,
        })
        .eq("id", selectedSessionId);

      toast({ title: "QA Audit saved" });
    } catch (err: any) {
      toast({ title: "Error saving", description: err.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleFinalize = async () => {
    if (!selectedSessionId) return;
    await handleSave();

    const { error } = await supabase
      .from("pmo_qa_audit_sessions")
      .update({ status: "finalized" })
      .eq("id", selectedSessionId);

    if (error) {
      toast({ title: "Error finalizing", description: error.message, variant: "destructive" });
      return;
    }

    setSessionStatus("finalized");
    refetchSessions();
    queryClient.invalidateQueries({ queryKey: ["pmo-qa-sessions-summary"] });
    toast({ title: "QA Audit finalized and locked" });
  };

  const handleLoadSession = async (sessionId: string) => {
    setSelectedSessionId(sessionId);
    const session = sessions?.find((s: any) => s.id === sessionId);
    if (session) {
      setSelectedProjectId(session.project_id || "");
      setSelectedQaId(session.qa_employee_id || "");
      setAuditBy(session.audit_by || "");
      setAuditDate(session.audit_date || "");
      setNextAuditDate(session.next_audit_date || "");
      setMeetingAttendees(session.meeting_attendees || "");
      setCurrentPhase(session.current_phase || "");
      setRemarks(session.remarks || "");
      setIssuesFeedback(session.issues_feedback || "");
      setSessionStatus(session.status || "draft");
    }

    const { data: savedAnswers } = await supabase.from("pmo_qa_answers").select("*").eq("audit_session_id", sessionId);
    if (savedAnswers) {
      const map: Record<string, LocalQAAnswer> = {};
      savedAnswers.forEach((a: any) => {
        map[a.question_id] = { question_id: a.question_id, applicable: a.applicable, weight: a.weight, score: a.score, comments: a.comments || "", resolution: a.resolution || "" };
      });
      setAnswers(map);
    }
  };

  const updateAnswer = (qId: string, updates: Partial<LocalQAAnswer>) => {
    if (isFinalized) return;
    setAnswers((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], question_id: qId, applicable: true, weight: 0, score: null, comments: "", resolution: "", ...prev[qId], ...updates },
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">QA Audit - Monthly Criteria</h1>
          <p className="text-muted-foreground">Evaluate Quality Assurance engineers against structured criteria</p>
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
                      <AlertDialogTitle>Finalize this QA audit?</AlertDialogTitle>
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

      {/* Header */}
      <Card>
        <CardHeader><CardTitle>QA Audit Session</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {sessions && sessions.length > 0 && (
            <div className="space-y-2">
              <Label>Load Existing Session</Label>
              <Select value={selectedSessionId || ""} onValueChange={handleLoadSession}>
                <SelectTrigger><SelectValue placeholder="Select a session" /></SelectTrigger>
                <SelectContent>
                  {sessions.map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.projects?.name || "Unknown"} - {s.employees?.first_name} {s.employees?.last_name} ({s.status})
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
                  {projects?.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>QA Engineer</Label>
              <Select value={selectedQaId} onValueChange={setSelectedQaId} disabled={isFinalized}>
                <SelectTrigger><SelectValue placeholder="Select QA" /></SelectTrigger>
                <SelectContent>
                  {qaEmployees.map((e) => <SelectItem key={e.id} value={e.id}>{e.first_name} {e.last_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Audit By</Label><Input value={auditBy} onChange={(e) => setAuditBy(e.target.value)} disabled={isFinalized} /></div>
            <div className="space-y-2"><Label>Audit Date</Label><Input type="date" value={auditDate} onChange={(e) => setAuditDate(e.target.value)} disabled={isFinalized} /></div>
            <div className="space-y-2"><Label>Next Audit Date</Label><Input type="date" value={nextAuditDate} onChange={(e) => setNextAuditDate(e.target.value)} disabled={isFinalized} /></div>
            <div className="space-y-2">
              <Label>Current Phase</Label>
              <Select value={currentPhase} onValueChange={setCurrentPhase} disabled={isFinalized}>
                <SelectTrigger><SelectValue placeholder="Select phase" /></SelectTrigger>
                <SelectContent>
                  {["Initiation", "Planning", "Execution", "Monitoring & Control", "Closure"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {!selectedSessionId && (
            <Button onClick={handleCreateSession}><Plus className="h-4 w-4 mr-2" />Create QA Audit Session</Button>
          )}
        </CardContent>
      </Card>

      {/* Questions + Score */}
      {selectedSessionId && qaQuestions && (
        <div className="grid gap-6 lg:grid-cols-4">
          <div className="lg:col-span-3">
            <Card>
              <CardContent className="pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8">#</TableHead>
                      <TableHead className="min-w-[300px]">Question</TableHead>
                      <TableHead className="w-20">Applicable</TableHead>
                      <TableHead className="w-20">Weight</TableHead>
                      <TableHead className="w-24">Score (1-5)</TableHead>
                      <TableHead className="w-24">Total</TableHead>
                      <TableHead>Comments</TableHead>
                      <TableHead>Resolution</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {qaQuestions.map((q: any, idx: number) => {
                      const a = answers[q.id] || { applicable: true, weight: q.max_weight, score: null };
                      const total = a.applicable && a.score ? a.score : 0;
                      return (
                        <TableRow key={q.id}>
                          <TableCell>{idx + 1}</TableCell>
                          <TableCell className="text-sm">{q.question_text}</TableCell>
                          <TableCell><Switch checked={a.applicable} onCheckedChange={(v) => updateAnswer(q.id, { applicable: v })} disabled={isFinalized} /></TableCell>
                          <TableCell>
                            <Input type="number" className="w-16" value={a.weight || ""} onChange={(e) => updateAnswer(q.id, { weight: parseFloat(e.target.value) || 0 })} disabled={isFinalized} />
                          </TableCell>
                          <TableCell>
                            <Select value={a.score?.toString() || ""} onValueChange={(v) => updateAnswer(q.id, { score: parseInt(v) })} disabled={!a.applicable || isFinalized}>
                              <SelectTrigger className="w-16"><SelectValue placeholder="-" /></SelectTrigger>
                              <SelectContent>{[1, 2, 3, 4, 5].map((s) => <SelectItem key={s} value={s.toString()}>{s}</SelectItem>)}</SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="font-medium">{total}</TableCell>
                          <TableCell><Input value={answers[q.id]?.comments || ""} onChange={(e) => updateAnswer(q.id, { comments: e.target.value })} disabled={isFinalized} /></TableCell>
                          <TableCell><Input value={answers[q.id]?.resolution || ""} onChange={(e) => updateAnswer(q.id, { resolution: e.target.value })} disabled={isFinalized} /></TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>

                <div className="mt-6 space-y-4">
                  <div className="space-y-2"><Label>Remarks</Label><Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={3} disabled={isFinalized} /></div>
                  <div className="space-y-2"><Label>Issues / Feedback</Label><Textarea value={issuesFeedback} onChange={(e) => setIssuesFeedback(e.target.value)} rows={3} disabled={isFinalized} /></div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="sticky top-20 h-fit">
            <CardHeader><CardTitle className="text-sm">QA Score Summary</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="text-center"><AuditGradeBadge percentage={scoreCalc.percentage} type="qa" /></div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Total Weight</span><span>{scoreCalc.totalWeight}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Total Score</span><span>{scoreCalc.totalScore}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">KPI</span><span>{scoreCalc.kpi.toFixed(2)}</span></div>
                <hr className="border-border" />
                <div className="flex justify-between font-semibold"><span>Percentage</span><span>{scoreCalc.percentage.toFixed(1)}%</span></div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
