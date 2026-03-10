import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useNavigate } from "react-router-dom";
import { ExternalLink } from "lucide-react";

export default function HistoricalAudits() {
  const { organization } = useUserOrganization();
  const orgId = organization?.id;
  const navigate = useNavigate();

  const { data: auditMonths } = useQuery({
    queryKey: ["pmo-audit-months-enhanced", orgId],
    queryFn: async () => {
      if (!orgId) return [];
      const { data: months } = await supabase
        .from("pmo_audit_months")
        .select("*")
        .eq("organization_id", orgId)
        .order("year", { ascending: false })
        .order("month", { ascending: false });

      if (!months) return [];

      // Fetch session counts & avg scores for each month
      const enriched = await Promise.all(
        months.map(async (m: any) => {
          const { data: pmSessions } = await supabase
            .from("pmo_pm_audit_sessions")
            .select("id, status, final_score")
            .eq("audit_month_id", m.id);

          const { data: qaSessions } = await supabase
            .from("pmo_qa_audit_sessions")
            .select("id, status, final_score")
            .eq("audit_month_id", m.id);

          const pmScores = (pmSessions || []).filter((s: any) => s.final_score != null).map((s: any) => s.final_score);
          const qaScores = (qaSessions || []).filter((s: any) => s.final_score != null).map((s: any) => s.final_score);

          return {
            ...m,
            pmCount: pmSessions?.length || 0,
            qaCount: qaSessions?.length || 0,
            pmFinalized: pmSessions?.filter((s: any) => s.status === "finalized").length || 0,
            qaFinalized: qaSessions?.filter((s: any) => s.status === "finalized").length || 0,
            avgPmScore: pmScores.length > 0 ? pmScores.reduce((a: number, b: number) => a + b, 0) / pmScores.length : null,
            avgQaScore: qaScores.length > 0 ? qaScores.reduce((a: number, b: number) => a + b, 0) / qaScores.length : null,
          };
        })
      );

      return enriched;
    },
    enabled: !!orgId,
  });

  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Historical Audits</h1>
        <p className="text-muted-foreground">Browse past months' audit summaries with scores</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          {!auditMonths || auditMonths.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No audit periods found. Create audits via PM/QA Audit pages.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-center">PM Audits</TableHead>
                  <TableHead className="text-center">QA Audits</TableHead>
                  <TableHead className="text-right">Avg PM Score</TableHead>
                  <TableHead className="text-right">Avg QA Score</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditMonths.map((m: any) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{MONTHS[m.month - 1]} {m.year}</TableCell>
                    <TableCell className="text-center">
                      <span className="font-medium">{m.pmFinalized}</span>
                      <span className="text-muted-foreground">/{m.pmCount}</span>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="font-medium">{m.qaFinalized}</span>
                      <span className="text-muted-foreground">/{m.qaCount}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      {m.avgPmScore != null ? (
                        <span className="font-medium">{m.avgPmScore.toFixed(1)}%</span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {m.avgQaScore != null ? (
                        <span className="font-medium">{m.avgQaScore.toFixed(1)}%</span>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={m.status === "finalized" ? "default" : "secondary"}>
                        {m.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/pmo/pm-summary?month=${m.month}&year=${m.year}`)}
                        >
                          PM <ExternalLink className="h-3 w-3 ml-1" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/pmo/qa-summary?month=${m.month}&year=${m.year}`)}
                        >
                          QA <ExternalLink className="h-3 w-3 ml-1" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
