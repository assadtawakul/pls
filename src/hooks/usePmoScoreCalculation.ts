import { useMemo } from "react";

interface Answer {
  applicable: boolean;
  weight: number;
  attained_score: number | null;
}

interface ReportEval {
  max_score: number;
  weight: number;
  attained_score: number | null;
}

interface ViolationDef {
  milestone_id: string;
  threshold_percentage: number;
}

interface Violation {
  violation_def_id: string;
  is_triggered: boolean;
}

interface HealthAnswer {
  score: number | null;
  question_id: string;
}

interface HealthQuestion {
  id: string;
  area_id: string;
  default_weight?: number;
}

interface HealthArea {
  id: string;
  weight: number;
}

export interface MilestoneScore {
  milestoneId: string;
  milestoneName: string;
  weight: number;
  score: number;
  total: number;
  percentage: number;
  aggregatedScore: number;
  violationPenalty: number;
}

export function calculateMilestoneScore(
  answers: Answer[],
  milestoneWeight: number
): { score: number; total: number; percentage: number; aggregatedScore: number } {
  const applicableAnswers = answers.filter((a) => a.applicable);
  if (applicableAnswers.length === 0) return { score: 0, total: 0, percentage: 0, aggregatedScore: 0 };

  const total = applicableAnswers.reduce((sum, a) => sum + a.weight, 0);
  const score = applicableAnswers.reduce((sum, a) => {
    if (!a.attained_score) return sum;
    return sum + (a.weight * a.attained_score) / 5;
  }, 0);

  const percentage = total > 0 ? (score / total) * 100 : 0;
  const aggregatedScore = (percentage / 100) * milestoneWeight;

  return { score, total, percentage, aggregatedScore };
}

export function calculateReportEvaluationScore(evals: ReportEval[]): number {
  return evals.reduce((sum, e) => {
    if (!e.attained_score) return sum;
    return sum + (e.attained_score / e.max_score) * e.weight;
  }, 0);
}

export function calculateProjectHealthScore(
  areas: HealthArea[],
  questions: HealthQuestion[],
  answers: HealthAnswer[]
): number {
  let totalScore = 0;

  for (const area of areas) {
    const areaQuestions = questions.filter((q) => q.area_id === area.id);
    if (areaQuestions.length === 0) continue;

    let areaScore = 0;

    for (const q of areaQuestions) {
      const qWeight = q.default_weight ?? (area.weight / areaQuestions.length);
      const ans = answers.find((a) => a.question_id === q.id);
      if (ans?.score) {
        areaScore += (qWeight / 5) * ans.score;
      }
    }
    totalScore += areaScore;
  }

  return totalScore; // out of 100, mapped to weight 50
}

export function calculateViolationPenalty(
  milestoneId: string,
  violationDefs: ViolationDef[],
  violations: Violation[],
  milestoneAggregatedScore: number
): number {
  const milestoneDefs = violationDefs.filter((d) => d.milestone_id === milestoneId);
  const triggered = milestoneDefs.some((def) => {
    const v = violations.find((v) => v.violation_def_id === (def as any).id);
    return v?.is_triggered;
  });

  if (!triggered) return 0;

  const threshold = milestoneDefs[0]?.threshold_percentage || 75;
  return milestoneAggregatedScore * (threshold / 100);
}

export function usePmoScoreCalculation() {
  return useMemo(
    () => ({
      calculateMilestoneScore,
      calculateReportEvaluationScore,
      calculateProjectHealthScore,
      calculateViolationPenalty,
    }),
    []
  );
}
