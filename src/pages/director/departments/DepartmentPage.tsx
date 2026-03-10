import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";

interface DepartmentPageProps {
  title: string;
  description: string;
  icon: LucideIcon;
  department: string;
  children?: ReactNode;
}

export default function DepartmentPage({ title, description, icon: Icon, department, children }: DepartmentPageProps) {
  const departmentLabels: Record<string, string> = {
    ops: "Ops Department",
    hr: "HR Department",
    accounts: "Accounts Department",
    finance: "Finance Department",
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground mb-1">{departmentLabels[department]}</p>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
      </div>
      
      {children}
    </div>
  );
}
