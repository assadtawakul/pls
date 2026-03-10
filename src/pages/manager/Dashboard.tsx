import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useManagerTeam } from "@/hooks/useManagerTeam";
import { useProjects } from "@/hooks/useProjects";
import { useAttendance } from "@/hooks/useAttendance";
import { 
  CheckCircle2, 
  Coffee, 
  LogOut, 
  Clock, 
  Pause, 
  ArrowUpRight,
  Calendar,
  Home,
  HelpCircle,
  Beaker,
  Users,
  AlertTriangle,
  CalendarX,
  Timer,
  LogIn,
  FileX,
  Loader2,
} from "lucide-react";

export default function ManagerDashboard() {
  const { teamMembers, isLoading: teamLoading } = useManagerTeam();
  const { projects } = useProjects();
  const { attendance, isLoading: attendanceLoading } = useAttendance();
  const [dateRange, setDateRange] = useState("7");
  const [selectedMember, setSelectedMember] = useState<string>("all");

  const isLoading = teamLoading || attendanceLoading;

  const activeProjects = projects.filter(p => p.status === "active");

  // Filter attendance to team members only (today's attendance)
  const teamIds = useMemo(() => new Set(teamMembers.map(m => m.id)), [teamMembers]);
  
  const teamAttendance = useMemo(() => {
    return attendance.filter(a => teamIds.has(a.employee_id));
  }, [attendance, teamIds]);

  // Calculate real stats based on team attendance
  const teamStatusStats = useMemo(() => {
    const checkedIn = teamAttendance.filter(a => a.status === "checked_in").length;
    const onBreak = teamAttendance.filter(a => a.status === "on_break").length;
    const checkedOut = teamAttendance.filter(a => a.status === "checked_out").length;
    const late = teamAttendance.filter(a => a.status === "late").length;
    const onLeave = teamAttendance.filter(a => a.status === "informed_leave").length;
    const wfh = teamAttendance.filter(a => a.status === "wfh").length;
    const halfDay = teamAttendance.filter(a => a.status === "half_day").length;
    
    // Employees without attendance record today haven't arrived
    const hasAttendanceToday = new Set(teamAttendance.map(a => a.employee_id));
    const notArrived = teamMembers.filter(m => !hasAttendanceToday.has(m.id)).length;
    
    return [
      { label: "Checked In", value: checkedIn, icon: CheckCircle2, color: "text-green-600" },
      { label: "On Break", value: onBreak, icon: Coffee, color: "text-amber-600" },
      { label: "Checked Out", value: checkedOut, icon: LogOut, color: "text-muted-foreground" },
      { label: "Late", value: late, icon: Clock, color: "text-red-600" },
      { label: "Idle", value: 0, icon: Pause, color: "text-orange-500" },
      { label: "Early", value: 0, icon: ArrowUpRight, color: "text-blue-500" },
      { label: "Informed Leaves", value: onLeave, icon: Calendar, color: "text-purple-500" },
      { label: "Working From Home", value: wfh, icon: Home, color: "text-teal-500" },
      { label: "On Half Days", value: halfDay, icon: HelpCircle, color: "text-indigo-500" },
      { label: "Hasn't Arrived", value: notArrived, icon: AlertTriangle, color: "text-red-400" },
      { label: "R&D", value: 0, icon: Beaker, color: "text-cyan-500" },
      { label: "My All Team", value: teamMembers.length, icon: Users, color: "text-primary" },
    ];
  }, [teamAttendance, teamMembers]);

  // Adherence stats would require historical data - showing 0 for now (will be calculated from real data)
  const adherenceStats = [
    { label: "Late Days", value: 0, icon: Clock, color: "text-red-500" },
    { label: "Leaves", value: 0, icon: Calendar, color: "text-purple-500" },
    { label: "Non Working Days", value: 0, icon: CalendarX, color: "text-muted-foreground" },
    { label: "< 8 hrs", value: 0, icon: Timer, color: "text-amber-500" },
    { label: "Half Days", value: 0, icon: HelpCircle, color: "text-indigo-500" },
    { label: "Forget Checkouts", value: 0, icon: LogIn, color: "text-orange-500" },
    { label: "Forget Reports", value: 0, icon: FileX, color: "text-red-400" },
    { label: "Early Day", value: 0, icon: ArrowUpRight, color: "text-green-500" },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manager Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your team's status and performance
        </p>
      </div>

      {/* Team's Current Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Team's Current Status</CardTitle>
          <CardDescription>Real-time status of team members</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {teamStatusStats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col items-center justify-center p-4 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <stat.icon className={`h-6 w-6 mb-2 ${stat.color}`} />
                <span className="text-2xl font-bold">{stat.value}</span>
                <span className="text-xs text-muted-foreground text-center">{stat.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Team Adherence */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Team Adherence</CardTitle>
          <CardDescription>Adherence metrics for the current period</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            {adherenceStats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col items-center justify-center p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <stat.icon className={`h-5 w-5 mb-1 ${stat.color}`} />
                <span className="text-xl font-bold">{stat.value}</span>
                <span className="text-[10px] text-muted-foreground text-center">{stat.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Team Engagement */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle className="text-lg">Team Engagement</CardTitle>
              <CardDescription>Engagement metrics for team members</CardDescription>
            </div>
            <div className="flex gap-2">
              <Select value={selectedMember} onValueChange={setSelectedMember}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select member" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Members</SelectItem>
                  {teamMembers.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.first_name} {member.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 Days</SelectItem>
                  <SelectItem value="15">15 Days</SelectItem>
                  <SelectItem value="30">30 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teamMembers.slice(0, 10).map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    {member.first_name} {member.last_name}
                  </TableCell>
                  <TableCell>{member.designation || "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {member.employee_role?.replace("_", " ") || "Professional"}
                    </Badge>
                  </TableCell>
                  <TableCell className="capitalize">
                    {member.department?.replace("_", " ") || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={member.status === "active" ? "default" : "secondary"}>
                      {member.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {teamMembers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    No team members found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Active Projects */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Active Projects</CardTitle>
          <CardDescription>Projects currently in progress</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project Name</TableHead>
                <TableHead>Project Type</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeProjects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="font-medium">{project.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">Client</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="default" className="capitalize">
                      {project.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {activeProjects.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                    No active projects found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
