import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useEmployees } from "@/hooks/useEmployees";
import { Network, Maximize2 } from "lucide-react";

export default function ManagerOrganogram() {
  const { employee } = useCurrentEmployee();
  const { employees } = useEmployees();
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Get managers from employees
  const directors = employees.filter(e => e.employee_role === null);
  const engagementManagers = employees.filter(e => e.employee_role === "engagement_manager");
  const projectManagers = employees.filter(e => e.employee_role === "project_manager");

  const OrgNode = ({ name, role, avatarUrl }: { name: string; role: string; avatarUrl?: string | null }) => (
    <div className="flex flex-col items-center">
      <Avatar className="h-12 w-12 border-2 border-primary/20">
        <AvatarImage src={avatarUrl || undefined} />
        <AvatarFallback className="bg-primary/10 text-primary">
          {name.split(" ").map(n => n[0]).join("").slice(0, 2)}
        </AvatarFallback>
      </Avatar>
      <div className="mt-2 text-center">
        <p className="text-sm font-medium">{name}</p>
        <p className="text-xs text-muted-foreground">{role}</p>
      </div>
    </div>
  );

  const OrgChart = ({ compact = false }: { compact?: boolean }) => (
    <div className={`flex flex-col items-center ${compact ? "gap-4" : "gap-8"}`}>
      {/* Director Level */}
      <div className="flex flex-col items-center">
        <div className="px-4 py-2 bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg border border-primary/20">
          <OrgNode name="Director" role="Organization Head" />
        </div>
        <div className="h-8 w-px bg-border" />
      </div>

      {/* Engagement Manager Level */}
      <div className="flex flex-col items-center">
        <div className="flex flex-wrap justify-center gap-4">
          {engagementManagers.length > 0 ? (
            engagementManagers.map((em) => (
              <div key={em.id} className="px-4 py-2 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
                <OrgNode 
                  name={`${em.first_name} ${em.last_name}`} 
                  role="Engagement Manager" 
                  avatarUrl={em.avatar_url}
                />
              </div>
            ))
          ) : (
            <div className="px-4 py-2 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
              <OrgNode name="Engagement Manager" role="Not Assigned" />
            </div>
          )}
        </div>
        <div className="h-8 w-px bg-border" />
      </div>

      {/* Project Manager Level */}
      <div className="flex flex-wrap justify-center gap-4">
        {projectManagers.length > 0 ? (
          projectManagers.map((pm) => (
            <div key={pm.id} className="px-4 py-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
              <OrgNode 
                name={`${pm.first_name} ${pm.last_name}`} 
                role="Project Manager" 
                avatarUrl={pm.avatar_url}
              />
            </div>
          ))
        ) : (
          <div className="px-4 py-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
            <OrgNode name="Project Manager" role="Not Assigned" />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Organogram</h1>
          <p className="text-muted-foreground">
            View your team's reporting structure
          </p>
        </div>
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="gap-2">
              <Maximize2 className="h-4 w-4" />
              View Full Organogram
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
            <DialogHeader>
              <DialogTitle>Company Organogram</DialogTitle>
            </DialogHeader>
            <div className="py-8">
              <OrgChart />
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Network className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Team Hierarchy</CardTitle>
          </div>
          <CardDescription>
            Your position in the reporting structure
          </CardDescription>
        </CardHeader>
        <CardContent className="py-8">
          <OrgChart compact />
        </CardContent>
      </Card>
    </div>
  );
}
