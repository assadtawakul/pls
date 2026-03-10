import { Network, User, Users, ChevronDown, ChevronRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useEmployees } from "@/hooks/useEmployees";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface OrgNode {
  id: string;
  name: string;
  role: string;
  department: string;
  children: OrgNode[];
}

const roleLabels: Record<string, string> = {
  engagement_manager: "Engagement Manager",
  project_manager: "Project Manager",
  team_lead: "Team Lead",
  professional: "Professional",
};

const rolePriority: Record<string, number> = {
  engagement_manager: 1,
  project_manager: 2,
  team_lead: 3,
  professional: 4,
};

const departmentColors: Record<string, string> = {
  ops: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  hr: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  finance: "bg-green-500/10 text-green-600 border-green-500/20",
  accounts: "bg-orange-500/10 text-orange-600 border-orange-500/20",
};

function OrgNodeCard({ node, level = 0 }: { node: OrgNode; level?: number }) {
  const [expanded, setExpanded] = useState(level < 2);
  const hasChildren = node.children.length > 0;

  return (
    <div className="flex flex-col items-center">
      <div
        className={cn(
          "relative p-4 rounded-lg border bg-card hover:shadow-md transition-all cursor-pointer min-w-[200px]",
          level === 0 && "border-primary shadow-lg"
        )}
        onClick={() => hasChildren && setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-primary/10 text-primary">
              {node.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{node.name}</p>
            <p className="text-xs text-muted-foreground">{node.role}</p>
          </div>
          {hasChildren && (
            <div className="text-muted-foreground">
              {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </div>
          )}
        </div>
        <Badge variant="outline" className={cn("mt-2 text-xs", departmentColors[node.department])}>
          {node.department.toUpperCase()}
        </Badge>
      </div>

      {hasChildren && expanded && (
        <>
          <div className="w-px h-6 bg-border" />
          <div className="flex gap-8 relative">
            {node.children.length > 1 && (
              <div 
                className="absolute top-0 left-1/2 -translate-x-1/2 h-px bg-border"
                style={{ 
                  width: `calc(100% - 200px)`,
                  left: '50%',
                }}
              />
            )}
            {node.children.map((child, idx) => (
              <div key={child.id} className="flex flex-col items-center">
                <div className="w-px h-6 bg-border" />
                <OrgNodeCard node={child} level={level + 1} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function DirectorOrganogram() {
  const { employees, isLoading } = useEmployees();
  const { organization } = useUserOrganization();

  // Build hierarchy tree
  const buildHierarchy = (): OrgNode | null => {
    if (!employees.length) return null;

    // Create a map of employees by ID
    const employeeMap = new Map(employees.map(e => [e.id, e]));
    
    // Group employees by role
    const byRole = employees.reduce((acc, emp) => {
      const role = emp.employee_role || "professional";
      if (!acc[role]) acc[role] = [];
      acc[role].push(emp);
      return acc;
    }, {} as Record<string, typeof employees>);

    // Director/Owner node (root)
    const rootNode: OrgNode = {
      id: "director",
      name: organization?.name || "Director",
      role: "Director",
      department: "ops",
      children: [],
    };

    // Add Engagement Managers directly under Director
    const ems = byRole["engagement_manager"] || [];
    ems.forEach(em => {
      const emNode: OrgNode = {
        id: em.id,
        name: `${em.first_name} ${em.last_name}`,
        role: roleLabels[em.employee_role || "professional"],
        department: em.department,
        children: [],
      };

      // Find PMs who report to this EM
      const pms = (byRole["project_manager"] || []).filter(pm => pm.reports_to === em.id);
      pms.forEach(pm => {
        const pmNode: OrgNode = {
          id: pm.id,
          name: `${pm.first_name} ${pm.last_name}`,
          role: roleLabels[pm.employee_role || "professional"],
          department: pm.department,
          children: [],
        };

        // Find Team Leads who report to this PM
        const tls = (byRole["team_lead"] || []).filter(tl => tl.reports_to === pm.id);
        tls.forEach(tl => {
          const tlNode: OrgNode = {
            id: tl.id,
            name: `${tl.first_name} ${tl.last_name}`,
            role: roleLabels[tl.employee_role || "professional"],
            department: tl.department,
            children: [],
          };

          // Find professionals who report to this TL
          const pros = (byRole["professional"] || []).filter(p => p.reports_to === tl.id);
          pros.forEach(pro => {
            tlNode.children.push({
              id: pro.id,
              name: `${pro.first_name} ${pro.last_name}`,
              role: roleLabels[pro.employee_role || "professional"],
              department: pro.department,
              children: [],
            });
          });

          pmNode.children.push(tlNode);
        });

        // Also add professionals who report directly to PM
        const prosUnderPM = (byRole["professional"] || []).filter(p => p.reports_to === pm.id);
        prosUnderPM.forEach(pro => {
          pmNode.children.push({
            id: pro.id,
            name: `${pro.first_name} ${pro.last_name}`,
            role: roleLabels[pro.employee_role || "professional"],
            department: pro.department,
            children: [],
          });
        });

        emNode.children.push(pmNode);
      });

      rootNode.children.push(emNode);
    });

    // Add unassigned PMs directly under Director
    const unassignedPMs = (byRole["project_manager"] || []).filter(pm => !pm.reports_to);
    unassignedPMs.forEach(pm => {
      rootNode.children.push({
        id: pm.id,
        name: `${pm.first_name} ${pm.last_name}`,
        role: roleLabels[pm.employee_role || "professional"],
        department: pm.department,
        children: [],
      });
    });

    return rootNode;
  };

  const hierarchy = buildHierarchy();

  // Stats
  const roleStats = employees.reduce((acc, emp) => {
    const role = emp.employee_role || "professional";
    acc[role] = (acc[role] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const deptStats = employees.reduce((acc, emp) => {
    acc[emp.department] = (acc[emp.department] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Organogram</h1>
        <p className="text-muted-foreground">View organization structure and hierarchy</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Employees</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{employees.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Engagement Managers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{roleStats["engagement_manager"] || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Project Managers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{roleStats["project_manager"] || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Professionals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{roleStats["professional"] || 0}</div>
          </CardContent>
        </Card>
      </div>

      {/* Department breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Department Distribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {Object.entries(deptStats).map(([dept, count]) => (
              <div key={dept} className="flex items-center gap-2">
                <Badge variant="outline" className={departmentColors[dept]}>
                  {dept.toUpperCase()}
                </Badge>
                <span className="font-medium">{count}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      
      {/* Organization Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Network className="h-5 w-5" />
            Organization Chart
          </CardTitle>
          <CardDescription>Click on nodes to expand/collapse. Visual representation of reporting hierarchy.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {isLoading ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <Skeleton className="h-24 w-48" />
              <Skeleton className="h-px w-1" />
              <div className="flex gap-8">
                <Skeleton className="h-20 w-40" />
                <Skeleton className="h-20 w-40" />
                <Skeleton className="h-20 w-40" />
              </div>
            </div>
          ) : hierarchy ? (
            <div className="flex justify-center py-8 min-w-max">
              <OrgNodeCard node={hierarchy} />
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No employees found. Add employees to see the organization chart.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
