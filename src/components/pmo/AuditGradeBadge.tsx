import { Badge } from "@/components/ui/badge";

interface AuditGradeBadgeProps {
  percentage: number;
  type?: "pm" | "qa";
  showLabel?: boolean;
}

export function getPMGrade(percentage: number) {
  if (percentage >= 95) return { grade: "Top Scorer", color: "#00B050", rating: 5 };
  if (percentage >= 90) return { grade: "Good Scorer", color: "#92D050", rating: 4 };
  if (percentage >= 80) return { grade: "Satisfactory", color: "#FFFF00", rating: 3 };
  if (percentage >= 76) return { grade: "Below Average", color: "#FFC000", rating: 2 };
  return { grade: "Poor", color: "#FF0000", rating: 1 };
}

export function getQAGrade(percentage: number) {
  if (percentage >= 90) return { grade: "Very Good", color: "#00B050" };
  if (percentage >= 80) return { grade: "Good", color: "#92D050" };
  if (percentage >= 70) return { grade: "Average", color: "#FFFF00" };
  return { grade: "Poor", color: "#FF0000" };
}

export function AuditGradeBadge({ percentage, type = "pm", showLabel = true }: AuditGradeBadgeProps) {
  const gradeInfo = type === "pm" ? getPMGrade(percentage) : getQAGrade(percentage);

  return (
    <Badge
      className="text-xs font-bold px-3 py-1"
      style={{
        backgroundColor: gradeInfo.color,
        color: gradeInfo.color === "#FFFF00" || gradeInfo.color === "#FFC000" ? "#000" : "#fff",
        border: "none",
      }}
    >
      {showLabel ? `${gradeInfo.grade} (${percentage.toFixed(1)}%)` : `${percentage.toFixed(1)}%`}
    </Badge>
  );
}
