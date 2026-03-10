import { useState } from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Layers, Plus, Search, Edit, Trash2, Users, UserPlus, UserMinus, Clock } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useTeams, useTeamMembers } from "@/hooks/useTeams";
import { useEmployees } from "@/hooks/useEmployees";
import { toast } from "sonner";
import { format } from "date-fns";

export default function OpsManageTeams() {
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [membersDialogOpen, setMembersDialogOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    team_lead_id: "",
  });
  const [memberHours, setMemberHours] = useState<Record<string, number>>({});

  const { teams, isLoading, createTeam, updateTeam, deleteTeam, addTeamMember, removeTeamMember } = useTeams();
  const { employees } = useEmployees();
  const { members: teamMembers, isLoading: membersLoading } = useTeamMembers(selectedTeam?.id);

  const filteredTeams = teams?.filter((team) => {
    const matchesSearch =
      team.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      team.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const handleOpenDialog = (team?: any) => {
    if (team) {
      setSelectedTeam(team);
      setFormData({
        name: team.name,
        description: team.description || "",
        team_lead_id: team.team_lead_id || team.lead_id || "",
      });
    } else {
      setSelectedTeam(null);
      setFormData({
        name: "",
        description: "",
        team_lead_id: "",
      });
    }
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast.error("Team name is required");
      return;
    }
    if (!formData.description.trim()) {
      toast.error("Description is required");
      return;
    }
    if (!formData.team_lead_id) {
      toast.error("Team lead is required");
      return;
    }

    try {
      if (selectedTeam) {
        await updateTeam.mutateAsync({
          id: selectedTeam.id,
          name: formData.name,
          description: formData.description,
          lead_id: formData.team_lead_id || null,
        });
        toast.success("Team updated successfully");
      } else {
        await createTeam.mutateAsync({
          name: formData.name,
          description: formData.description,
          lead_id: formData.team_lead_id || null,
          department: null,
        });
        toast.success("Team created successfully");
      }
      setDialogOpen(false);
    } catch (error) {
      toast.error("Failed to save team");
    }
  };

  const handleDelete = async () => {
    if (!selectedTeam) return;
    
    try {
      await deleteTeam.mutateAsync(selectedTeam.id);
      toast.success("Team deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedTeam(null);
    } catch (error) {
      toast.error("Failed to delete team");
    }
  };

  const handleAddMember = async (employeeId: string) => {
    if (!selectedTeam) return;
    
    try {
      await addTeamMember.mutateAsync({
        teamId: selectedTeam.id,
        employeeId,
      });
      toast.success("Member added successfully");
    } catch (error) {
      toast.error("Failed to add member");
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      await removeTeamMember.mutateAsync(memberId);
      toast.success("Member removed successfully");
    } catch (error) {
      toast.error("Failed to remove member");
    }
  };

  const handleHoursChange = (memberId: string, hours: number) => {
    setMemberHours(prev => ({ ...prev, [memberId]: hours }));
    // TODO: Update in database when API is ready
  };

  const getLeadName = (leadId: string | null) => {
    if (!leadId) return "-";
    const lead = employees?.find((e) => e.id === leadId);
    return lead ? `${lead.first_name} ${lead.last_name}` : "-";
  };

  const availableEmployees = employees?.filter(
    (emp) => emp.status === "active" && !teamMembers?.some((m) => m.employee_id === emp.id)
  );

  // Calculate team stats
  const getTeamStats = (teamId: string) => {
    const members = teamMembers?.filter(m => m.team_id === teamId) || [];
    const totalAllocated = members.reduce((sum, m) => sum + (m.estimated_hours || 0), 0);
    const totalUtilized = members.reduce((sum, m) => sum + (m.utilized_hours || 0), 0);
    return { totalAllocated, totalUtilized, memberCount: members.length };
  };

  // Stats will be calculated from actual team members data
  const stats = {
    total: teams?.length || 0,
    totalMembers: 0, // Will be updated when we fetch all team members
  };

  return (
    <DepartmentPage
      title="Manage Teams"
      description="Create and manage organization teams with hour allocation"
      icon={Layers}
      department="ops"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Teams</p>
                  <p className="text-2xl font-bold">{stats.total}</p>
                </div>
                <Layers className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Members</p>
                  <p className="text-2xl font-bold">{stats.totalMembers}</p>
                </div>
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Team Size</p>
                  <p className="text-2xl font-bold">
                    {stats.total > 0 ? (stats.totalMembers / stats.total).toFixed(1) : 0}
                  </p>
                </div>
                <Clock className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Teams Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">All Teams</CardTitle>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="h-4 w-4 mr-2" />
              Add Team
            </Button>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search teams..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading teams...
              </div>
            ) : filteredTeams?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No teams found
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Team Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Team Lead</TableHead>
                      <TableHead>Members</TableHead>
                      <TableHead>Allocated Hours</TableHead>
                      <TableHead>Utilized Hours</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTeams?.map((team) => {
                      const teamStats = getTeamStats(team.id);
                      const utilizationPercent = teamStats.totalAllocated > 0 
                        ? Math.round((teamStats.totalUtilized / teamStats.totalAllocated) * 100) 
                        : 0;
                      return (
                        <TableRow key={team.id}>
                          <TableCell className="font-medium">{team.name}</TableCell>
                          <TableCell className="max-w-[200px] truncate">
                            {team.description || "-"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {getLeadName(team.lead_id)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">{teamStats.memberCount}</Badge>
                          </TableCell>
                          <TableCell>{teamStats.totalAllocated}h</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span>{teamStats.totalUtilized}h</span>
                              {teamStats.totalAllocated > 0 && (
                                <Progress value={utilizationPercent} className="w-16 h-2" />
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {format(new Date(team.created_at), "MMM d, yyyy")}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <TooltipProvider>
                                <Tooltip><TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedTeam(team);
                                  setMembersDialogOpen(true);
                                }}
                              >
                                <Users className="h-4 w-4" />
                              </Button>
                                </TooltipTrigger><TooltipContent>Members</TooltipContent></Tooltip>
                                <Tooltip><TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenDialog(team)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                                </TooltipTrigger><TooltipContent>Edit</TooltipContent></Tooltip>
                                <Tooltip><TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-destructive hover:bg-destructive/10"
                                onClick={() => {
                                  setSelectedTeam(team);
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                                </TooltipTrigger><TooltipContent>Delete</TooltipContent></Tooltip>
                              </TooltipProvider>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{selectedTeam ? "Edit Team" : "Add New Team"}</DialogTitle>
            <DialogDescription>
              {selectedTeam
                ? "Update the team information."
                : "Enter the details for the new team."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Team Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Team name"
              />
            </div>

            <div className="space-y-2">
              <Label>Description <span className="text-destructive">*</span></Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Team description..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Team Lead <span className="text-destructive">*</span></Label>
              <Select
                value={formData.team_lead_id || "none"}
                onValueChange={(value) => setFormData({ ...formData, team_lead_id: value === "none" ? "" : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select team lead" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Lead Assigned</SelectItem>
              {employees?.filter(emp => 
                    emp.status === "active" && ["project_manager", "engagement_manager", "team_lead"].includes(emp.employee_role || "")
                  ).map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} - {emp.designation || emp.department}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              {selectedTeam ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Team Members Dialog with Hour Allocation */}
      <Dialog open={membersDialogOpen} onOpenChange={setMembersDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Team Members - {selectedTeam?.name}</DialogTitle>
            <DialogDescription>
              Manage team members and allocate estimated hours.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Add Member */}
            <div className="flex gap-2">
              <Select onValueChange={handleAddMember}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Add team member..." />
                </SelectTrigger>
                <SelectContent>
                  {availableEmployees?.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} ({emp.designation || emp.department})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="icon" disabled>
                <UserPlus className="h-4 w-4" />
              </Button>
            </div>

            {/* Members List with Hour Allocation */}
            <div className="border rounded-lg divide-y max-h-[400px] overflow-auto">
              {membersLoading ? (
                <div className="p-4 text-center text-muted-foreground">
                  Loading members...
                </div>
              ) : teamMembers?.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">
                  No members in this team
                </div>
              ) : (
                teamMembers?.map((member) => {
                  const estimatedHours = memberHours[member.id] ?? member.estimated_hours ?? 0;
                  const utilizedHours = member.utilized_hours ?? 0;
                  const utilizationPercent = estimatedHours > 0 
                    ? Math.round((utilizedHours / estimatedHours) * 100) 
                    : 0;
                  
                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-4 gap-4"
                    >
                      <div className="flex-1">
                        <p className="font-medium">
                          {member.employees?.first_name} {member.employees?.last_name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {member.employees?.designation || member.employees?.department}
                        </p>
                      </div>
                      
                      {/* Hour Allocation */}
                      <div className="flex items-center gap-4">
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Estimated Hours</Label>
                          <Input
                            type="number"
                            min={0}
                            step={0.5}
                            value={estimatedHours}
                            onChange={(e) => handleHoursChange(member.id, parseFloat(e.target.value) || 0)}
                            className="w-20 h-8"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs text-muted-foreground">Utilized</Label>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium w-12">{utilizedHours}h</span>
                            <Progress value={utilizationPercent} className="w-16 h-2" />
                          </div>
                        </div>
                      </div>
                      
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10"
                        onClick={() => handleRemoveMember(member.id)}
                      >
                        <UserMinus className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Team Summary */}
            {teamMembers && teamMembers.length > 0 && (
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex justify-between text-sm">
                  <span>Total Allocated:</span>
                  <span className="font-medium">
                    {teamMembers.reduce((sum, m) => sum + (memberHours[m.id] ?? m.estimated_hours ?? 0), 0)}h
                  </span>
                </div>
                <div className="flex justify-between text-sm mt-1">
                  <span>Total Utilized:</span>
                  <span className="font-medium">
                    {teamMembers.reduce((sum, m) => sum + (m.utilized_hours ?? 0), 0)}h
                  </span>
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button onClick={() => setMembersDialogOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Team</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedTeam?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DepartmentPage>
  );
}
