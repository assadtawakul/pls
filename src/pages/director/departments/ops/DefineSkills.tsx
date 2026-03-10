import { useState } from "react";
import { Star, Plus, Edit, Trash2, Search } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import DepartmentPage from "../DepartmentPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { useSkills } from "@/hooks/useSkills";
import { toast } from "sonner";

interface SkillForm {
  name: string;
  category: string;
  sub_category: string;
  description: string;
}

const SUB_CATEGORIES: Record<string, string[]> = {
  Languages: ["Frontend", "Backend", "Mobile", "Scripting", "Systems"],
  Technical: ["Web", "Cloud", "Security", "Data", "AI/ML"],
};

const CATEGORIES = [
  "Technical",
  "Frontend",
  "Backend",
  "Database",
  "DevOps",
  "Mobile",
  "QA",
  "Soft Skills",
  "Leadership",
  "Domain Knowledge",
  "Tools & Platforms",
  "Languages",
  "Other",
];

export default function OpsDefineSkills() {
  const { skills, isLoading, createSkill, updateSkill, deleteSkill } = useSkills();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<(typeof skills)[0] | null>(null);
  const [deletingSkill, setDeletingSkill] = useState<(typeof skills)[0] | null>(null);
  
  const [formData, setFormData] = useState<SkillForm>({
    name: "",
    category: "",
    sub_category: "",
    description: "",
  });

  const filteredSkills = skills.filter(skill =>
    skill.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    skill.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const resetForm = () => {
    setFormData({ name: "", category: "", sub_category: "", description: "" });
  };

  const handleAdd = async () => {
    if (!formData.name.trim()) {
      toast.error("Skill name is required");
      return;
    }
    if (!formData.category) {
      toast.error("Category is required");
      return;
    }

    try {
      await createSkill.mutateAsync({
        name: formData.name,
        category: formData.category,
        description: formData.description || undefined,
      });
      toast.success("Skill added successfully");
      setIsAddOpen(false);
      resetForm();
    } catch {
      toast.error("Failed to add skill");
    }
  };

  const handleEdit = async () => {
    if (!editingSkill || !formData.name.trim()) {
      toast.error("Skill name is required");
      return;
    }

    try {
      await updateSkill.mutateAsync({
        id: editingSkill.id,
        name: formData.name,
        category: formData.category || undefined,
        description: formData.description || undefined,
      });
      toast.success("Skill updated successfully");
      setEditingSkill(null);
      resetForm();
    } catch {
      toast.error("Failed to update skill");
    }
  };

  const handleDelete = async () => {
    if (!deletingSkill) return;

    try {
      await deleteSkill.mutateAsync(deletingSkill.id);
      toast.success("Skill deleted successfully");
      setDeletingSkill(null);
    } catch {
      toast.error("Failed to delete skill");
    }
  };

  const openEdit = (skill: typeof skills[0]) => {
    setEditingSkill(skill);
    setFormData({
      name: skill.name,
      category: skill.category || "",
      sub_category: "",
      description: skill.description || "",
    });
  };

  const getCategoryColor = (category: string | null) => {
    const colors: Record<string, string> = {
      Technical: "bg-blue-500/10 text-blue-600 border-blue-500/20",
      "Soft Skills": "bg-green-500/10 text-green-600 border-green-500/20",
      Leadership: "bg-purple-500/10 text-purple-600 border-purple-500/20",
      "Domain Knowledge": "bg-orange-500/10 text-orange-600 border-orange-500/20",
      "Tools & Platforms": "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
      Languages: "bg-pink-500/10 text-pink-600 border-pink-500/20",
      Frontend: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
      Backend: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
      Database: "bg-amber-500/10 text-amber-600 border-amber-500/20",
      DevOps: "bg-teal-500/10 text-teal-600 border-teal-500/20",
      Mobile: "bg-rose-500/10 text-rose-600 border-rose-500/20",
      QA: "bg-violet-500/10 text-violet-600 border-violet-500/20",
    };
    return colors[category || ""] || "bg-muted text-muted-foreground";
  };

  return (
    <DepartmentPage
      title="Define Skills"
      description="Create and manage skill categories for employees"
      icon={Star}
      department="ops"
    >
      <div className="space-y-4">
        {/* Header */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col sm:flex-row gap-4 justify-between">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search skills..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button onClick={() => { resetForm(); setIsAddOpen(true); }}>
                <Plus className="h-4 w-4 mr-2" />
                Add Skill
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Skills Table */}
        <Card>
          <CardHeader>
            <CardTitle>Skills ({filteredSkills.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading skills...</div>
            ) : filteredSkills.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchQuery ? "No skills found matching your search" : "No skills defined yet. Add your first skill!"}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Skill Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="w-[100px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSkills.map((skill) => (
                    <TableRow key={skill.id}>
                      <TableCell className="font-medium">{skill.name}</TableCell>
                      <TableCell>
                        {skill.category ? (
                          <Badge variant="outline" className={getCategoryColor(skill.category)}>
                            {skill.category}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-[300px] truncate">
                        {skill.description || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <TooltipProvider>
                            <Tooltip><TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={() => openEdit(skill)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                            </TooltipTrigger><TooltipContent>Edit</TooltipContent></Tooltip>
                            <Tooltip><TooltipTrigger asChild>
                          <Button variant="ghost" size="icon" onClick={() => setDeletingSkill(skill)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                            </TooltipTrigger><TooltipContent>Delete</TooltipContent></Tooltip>
                          </TooltipProvider>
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

      {/* Add Skill Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Skill</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="skill-name">Skill Name *</Label>
              <Input
                id="skill-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., React, Project Management"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="skill-category">Category *</Label>
              <select
                id="skill-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value, sub_category: "" })}
                className="w-full h-10 px-3 rounded-md border border-input bg-background"
              >
                <option value="">Select category</option>
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            {SUB_CATEGORIES[formData.category] && (
              <div className="space-y-2">
                <Label htmlFor="skill-sub-category">Sub-category</Label>
                <select
                  id="skill-sub-category"
                  value={formData.sub_category}
                  onChange={(e) => setFormData({ ...formData, sub_category: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                >
                  <option value="">Select sub-category</option>
                  {SUB_CATEGORIES[formData.category].map(sub => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="skill-description">Description</Label>
              <Textarea
                id="skill-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of the skill..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={createSkill.isPending}>
              {createSkill.isPending ? "Adding..." : "Add Skill"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Skill Dialog */}
      <Dialog open={!!editingSkill} onOpenChange={() => setEditingSkill(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Skill</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-skill-name">Skill Name *</Label>
              <Input
                id="edit-skill-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-skill-category">Category</Label>
              <select
                id="edit-skill-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value, sub_category: "" })}
                className="w-full h-10 px-3 rounded-md border border-input bg-background"
              >
                <option value="">Select category</option>
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            {SUB_CATEGORIES[formData.category] && (
              <div className="space-y-2">
                <Label htmlFor="edit-skill-sub-category">Sub-category</Label>
                <select
                  id="edit-skill-sub-category"
                  value={formData.sub_category}
                  onChange={(e) => setFormData({ ...formData, sub_category: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background"
                >
                  <option value="">Select sub-category</option>
                  {SUB_CATEGORIES[formData.category].map(sub => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="edit-skill-description">Description</Label>
              <Textarea
                id="edit-skill-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSkill(null)}>Cancel</Button>
            <Button onClick={handleEdit} disabled={updateSkill.isPending}>
              {updateSkill.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingSkill} onOpenChange={() => setDeletingSkill(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Skill</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingSkill?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DepartmentPage>
  );
}
