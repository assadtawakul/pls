export type EmployeeRole =
  | "professional"
  | "team_lead"
  | "project_manager"
  | "engagement_manager"
  | "trainee_project_manager";

export const EMPLOYEE_ROLE_LABELS: Record<EmployeeRole, string> = {
  professional: "Professional",
  team_lead: "Team Lead",
  project_manager: "Project Manager",
  engagement_manager: "Engagement Manager",
  trainee_project_manager: "Trainee PM",
};

export function getEmployeeRoleLabel(role: string | null | undefined): string | null {
  if (!role) return null;

  if (role in EMPLOYEE_ROLE_LABELS) {
    return EMPLOYEE_ROLE_LABELS[role as EmployeeRole];
  }

  return role
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
