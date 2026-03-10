import { useState } from "react";
import { Users, Plus, Loader2, Trash2, Edit, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useTeams } from "@/hooks/useTeams";
import { useEmployees } from "@/hooks/useEmployees";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { CleanTable, AvatarCell } from "@/components/ui/clean-table";
import { Badge } from "@/components/ui/badge";

const DEPARTMENTS = ["ops", "hr", "accounts", "finance"] as const;

export default function HRManageTeams() {
  const { toast } = useToast();
  const { teams, isLoading, createTeam, updateTeam, deleteTeam } = useTeams();
  const { employees } = useEmployees();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    department: "",
    lead_id: "",
  });

  const resetForm = () => {
    setFormData({ name: "", description: "", department: "", lead_id: "" });
    setEditingId(null);
  };

  const handleOpenDialog = (team?: typeof teams[0]) => {
    if (team) {
      setEditingId(team.id);
      setFormData({
        name: team.name,
        description: team.description || "",
        department: team.department || "",
        lead_id: team.lead_id || "",
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast({ title: "Validation Error", description: "Team name is required", variant: "destructive" });
      return;
    }
    if (!formData.department) {
      toast({ title: "Validation Error", description: "Department is required", variant: "destructive" });
      return;
    }

    try {
      const data = {
        name: formData.name,
        description: formData.description || null,
        department: formData.department || null,
        lead_id: formData.lead_id || null,
      };

      if (editingId) {
        await updateTeam.mutateAsync({ id: editingId, ...data });
        toast({ title: "Team Updated" });
      } else {
        await createTeam.mutateAsync(data);
        toast({ title: "Team Created" });
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTeam.mutateAsync(id);
      toast({ title: "Team Deleted" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const getLeadName = (leadId: string | null) => {
    if (!leadId) return null;
    const lead = employees?.find((e) => e.id === leadId);
    return lead ? `${lead.first_name} ${lead.last_name}` : null;
  };

  const columns = [
    {
      key: "name" as const,
      header: "Team",
      render: (team: typeof teams[0]) => (
        <div>
          <p className="font-medium">{team.name}</p>
          {team.description && (
            <p className="text-sm text-muted-foreground line-clamp-1">{team.description}</p>
          )}
        </div>
      ),
    },
    {
      key: "department" as const,
      header: "Department",
      render: (team: typeof teams[0]) => (
        team.department ? (
          <Badge variant="secondary" className="capitalize">{team.department}</Badge>
        ) : (
          <span className="text-muted-foreground">-</span>
        )
      ),
    },
    {
      key: "lead_id" as const,
      header: "Team Lead",
      render: (team: typeof teams[0]) => {
        const leadName = getLeadName(team.lead_id);
        return leadName ? (
          <AvatarCell name={leadName} />
        ) : (
          <span className="text-muted-foreground">No lead assigned</span>
        );
      },
    },
    {
      key: "created_at" as const,
      header: "Created",
      render: (team: typeof teams[0]) => (
        <span className="text-muted-foreground">
          {new Date(team.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "id" as const,
      header: "",
      render: (team: typeof teams[0]) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(team)}>
            <Edit className="h-4 w-4" />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Team</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete "{team.name}"? This will also remove all team members.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleDelete(team.id)}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Manage Teams</h1>
          <p className="text-muted-foreground">Create and manage organizational teams</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="h-4 w-4 mr-2" />
              Create Team
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Team" : "Create Team"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Team Name <span className="text-destructive">*</span></Label>
                <Input
                  placeholder="Enter team name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  placeholder="Team description..."
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Department <span className="text-destructive">*</span></Label>
                <Select
                  value={formData.department}
                  onValueChange={(v) => setFormData({ ...formData, department: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((dept) => (
                      <SelectItem key={dept} value={dept} className="capitalize">
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Team Lead</Label>
                <Select
                  value={formData.lead_id}
                  onValueChange={(v) => setFormData({ ...formData, lead_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select team lead" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees?.filter(emp => 
                      !formData.department || emp.department === formData.department
                    ).map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleSubmit}
                disabled={createTeam.isPending || updateTeam.isPending}
                className="w-full"
              >
                {(createTeam.isPending || updateTeam.isPending) && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {editingId ? "Update" : "Create"} Team
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <CleanStatCard label="Total Teams" value={teams.length} icon={<Layers className="h-5 w-5" />} />
        <CleanStatCard
          label="With Leads"
          value={teams.filter((t) => t.lead_id).length}
          color="success"
          icon={<Users className="h-5 w-5" />}
        />
        <CleanStatCard
          label="Departments"
          value={new Set(teams.map((t) => t.department).filter(Boolean)).size}
          color="primary"
          icon={<Layers className="h-5 w-5" />}
        />
      </div>

      {/* Table */}
      <CleanTable data={teams} columns={columns} searchable={true} searchKey="name" />
    </div>
  );
}
