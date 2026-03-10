import { useState, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { AuditGradeBadge, getPMGrade } from "@/components/pmo/AuditGradeBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Award, TrendingUp, TrendingDown, Users, ExternalLink } from "lucide-react";

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const GRADE_COLORS = ["#00B050", "#92D050", "#FFFF00", "#FFC000", "#FF0000"];

export default function PMOverallSummary() {
  const { organization } = useUserOrganization();
  const orgId = organization?.id;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(parseInt(searchParams.get("month") || "") || now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(parseInt(searchParams.get("year") || "") || now.getFullYear());

  const { data: sessions } = useQuery({
    queryKey: ["pmo-pm-summary", orgId, selectedMonth, selectedYear],
    queryFn: async () => {
      if (!orgId) return [];
      const { data: month } = await supabase
        .from("pmo_audit_months")
        .select("id")
        .eq("organization_id", orgId)
        .eq("month", selectedMonth)
        .eq("year", selectedYear)
        .maybeSingle();

      if (!month) return [];

      const { data } = await supabase
        .from("pmo_pm_audit_sessions")
        .select("*, projects(name), employees:pm_employee_id(first_name, last_name)")
        .eq("audit_month_id", month.id)
        .order("created_at");

      return data || [];
    },
    enabled: !!orgId,
  });

  const sessionRows = useMemo(() => {
    if (!sessions) return [];
    return sessions.map((s: any, idx: number) => {
      const pmName = s.employees ? `${s.employees.first_name} ${s.employees.last_name}` : "Unknown";
      const projectName = s.projects?.name || "Unknown";
      const finalScore = s.final_score ?? 0;
      const grade = getPMGrade(finalScore);
      return {
        id: s.id,
        sr: idx + 1,
        pmName,
        projectName,
        processEval: s.process_eval_score ?? 0,
        reportEval: s.report_eval_score ?? 0,
        healthScore: s.health_score ?? 0,
        violationPenalty: s.violation_penalty ?? 0,
        finalScore,
        grade,
        status: s.status,
        remarks: s.remarks || "",
      };
    });
  }, [sessions]);

  const stats = useMemo(() => {
    if (sessionRows.length === 0) return { total: 0, avg: 0, highest: 0, lowest: 0, highestName: "-", lowestName: "-" };
    const scores = sessionRows.map(r => r.finalScore);
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    const maxIdx = scores.indexOf(Math.max(...scores));
    const minIdx = scores.indexOf(Math.min(...scores));
    return {
      total: sessionRows.length,
      avg,
      highest: scores[maxIdx],
      lowest: scores[minIdx],
      highestName: sessionRows[maxIdx]?.pmName || "-",
      lowestName: sessionRows[minIdx]?.pmName || "-",
    };
  }, [sessionRows]);

  // Bar chart data
  const barData = useMemo(() => {
    return sessionRows.map(r => ({
      name: `${r.pmName.split(" ")[0]} - ${r.projectName.substring(0, 12)}`,
      score: parseFloat(r.finalScore.toFixed(1)),
      fill: r.grade.color,
    }));
  }, [sessionRows]);

  // Pie chart data - grade distribution
  const pieData = useMemo(() => {
    const dist: Record<string, number> = {};
    sessionRows.forEach(r => {
      dist[r.grade.grade] = (dist[r.grade.grade] || 0) + 1;
    });
    const gradeOrder = ["Top Scorer", "Good Scorer", "Satisfactory", "Below Average", "Poor"];
    return gradeOrder
      .filter(g => dist[g])
      .map((g, i) => ({ name: g, value: dist[g], color: GRADE_COLORS[gradeOrder.indexOf(g)] }));
  }, [sessionRows]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">PM Overall Summary</h1>
        <p className="text-muted-foreground">Monthly aggregated PM audit report with analytics</p>
      </div>

      <div className="flex gap-4">
        <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(parseInt(v))}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {MONTHS.map((m, i) => (
              <SelectItem key={i} value={(i + 1).toString()}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
          <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
          <SelectContent>
            {[2024, 2025, 2026].map((y) => (
              <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {sessionRows.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <p className="text-center text-muted-foreground">No PM audits found for {MONTHS[selectedMonth - 1]} {selectedYear}</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <CleanStatCard label="PMs Audited" value={stats.total} icon={<Users className="h-4 w-4" />} color="primary" />
            <CleanStatCard label="Average Score" value={`${stats.avg.toFixed(1)}%`} icon={<Award className="h-4 w-4" />} color="info" />
            <CleanStatCard label={`Highest: ${stats.highestName}`} value={`${stats.highest.toFixed(1)}%`} icon={<TrendingUp className="h-4 w-4" />} color="success" />
            <CleanStatCard label={`Lowest: ${stats.lowestName}`} value={`${stats.lowest.toFixed(1)}%`} icon={<TrendingDown className="h-4 w-4" />} color="destructive" />
          </div>

          {/* Charts */}
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="md:col-span-2">
              <CardHeader><CardTitle className="text-sm">PM Score Comparison</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={barData} margin={{ top: 5, right: 20, bottom: 60, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" fontSize={11} className="fill-muted-foreground" />
                    <YAxis domain={[0, 100]} className="fill-muted-foreground" />
                    <Tooltip
                      contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }}
                      labelStyle={{ color: "hsl(var(--foreground))" }}
                    />
                    <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                      {barData.map((entry, index) => (
                        <Cell key={index} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-sm">Grade Distribution</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                      {pieData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Score Table */}
          <Card>
            <CardHeader><CardTitle className="text-sm">Detailed Scores</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">Sr.#</TableHead>
                      <TableHead>Project Manager</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead className="text-right">Process Eval</TableHead>
                      <TableHead className="text-right">Report Eval</TableHead>
                      <TableHead className="text-right">Health</TableHead>
                      <TableHead className="text-right">Violations</TableHead>
                      <TableHead className="text-right">Final Score</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Remarks</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessionRows.map((row) => (
                      <TableRow key={row.sr}>
                        <TableCell>{row.sr}</TableCell>
                        <TableCell className="font-medium">{row.pmName}</TableCell>
                        <TableCell className="text-sm">{row.projectName}</TableCell>
                        <TableCell className="text-right">{row.processEval.toFixed(1)}</TableCell>
                        <TableCell className="text-right">{row.reportEval.toFixed(1)}</TableCell>
                        <TableCell className="text-right">{row.healthScore.toFixed(1)}</TableCell>
                        <TableCell className="text-right text-destructive">{row.violationPenalty > 0 ? `-${row.violationPenalty.toFixed(1)}` : "0"}</TableCell>
                        <TableCell className="text-right font-bold">{row.finalScore.toFixed(1)}%</TableCell>
                        <TableCell><AuditGradeBadge percentage={row.finalScore} type="pm" showLabel={false} /></TableCell>
                        <TableCell>
                          <Badge variant={row.status === "finalized" ? "default" : "secondary"}>{row.status}</Badge>
                        </TableCell>
                        <TableCell className="text-sm max-w-[200px] truncate">{row.remarks || "-"}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => navigate(`/pmo/pm-audit?session=${row.id}`)}>
                            View <ExternalLink className="h-3 w-3 ml-1" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Legend */}
          <Card>
            <CardContent className="pt-4">
              <p className="text-sm font-medium mb-2">Grading Scale</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "95-100% Top Scorer", color: "#00B050" },
                  { label: "90-94% Good", color: "#92D050" },
                  { label: "80-89% Satisfactory", color: "#FFFF00" },
                  { label: "76-79% Below Average", color: "#FFC000" },
                  { label: "≤75% Poor", color: "#FF0000" },
                ].map((g) => (
                  <Badge key={g.label} style={{ backgroundColor: g.color, color: g.color === "#FFFF00" || g.color === "#FFC000" ? "#000" : "#fff", border: "none" }}>
                    {g.label}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
