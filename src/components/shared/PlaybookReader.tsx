import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TipTapEditor } from "@/components/hr/TipTapEditor";
import { usePlaybooks, Playbook } from "@/hooks/usePlaybooks";
import {
  Plus, Edit, Trash2, Eye, Loader2, ArrowLeft,
  BookOpen, Users, ShieldCheck, Briefcase, Gift, Scale, FileText,
} from "lucide-react";
import { format } from "date-fns";

const CATEGORIES = [
  { value: "general", label: "General Policies", icon: BookOpen, color: "from-blue-500/15 to-blue-500/5", iconBg: "bg-blue-500/15 text-blue-600" },
  { value: "hr", label: "HR Policies", icon: Users, color: "from-green-500/15 to-green-500/5", iconBg: "bg-green-500/15 text-green-600" },
  { value: "security", label: "Security & Compliance", icon: ShieldCheck, color: "from-red-500/15 to-red-500/5", iconBg: "bg-red-500/15 text-red-600" },
  { value: "operations", label: "Operations", icon: Briefcase, color: "from-orange-500/15 to-orange-500/5", iconBg: "bg-orange-500/15 text-orange-600" },
  { value: "benefits", label: "Benefits & Perks", icon: Gift, color: "from-purple-500/15 to-purple-500/5", iconBg: "bg-purple-500/15 text-purple-600" },
  { value: "conduct", label: "Code of Conduct", icon: Scale, color: "from-amber-500/15 to-amber-500/5", iconBg: "bg-amber-500/15 text-amber-600" },
];

interface PlaybookReaderProps {
  canEdit: boolean;
}

export function PlaybookReader({ canEdit }: PlaybookReaderProps) {
  const { playbooks, isLoading, createPlaybook, updatePlaybook, deletePlaybook } = usePlaybooks();
  const [view, setView] = useState<"categories" | "articles" | "reader">("categories");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedPlaybook, setSelectedPlaybook] = useState<Playbook | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category: "general",
    is_published: false,
  });

  const getCategoryMeta = (value: string) => CATEGORIES.find((c) => c.value === value);
  const getCategoryLabel = (value: string) => getCategoryMeta(value)?.label || value;

  // Filter: non-HR only sees published
  const visiblePlaybooks = canEdit ? playbooks : playbooks.filter((p) => p.is_published);

  const categoryArticles = selectedCategory
    ? visiblePlaybooks.filter((p) => p.category === selectedCategory)
    : [];

  const handleCreate = async () => {
    if (!formData.title.trim() || !formData.content || formData.content.replace(/<[^>]*>/g, "").trim().length < 10) return;
    await createPlaybook.mutateAsync({ title: formData.title, content: formData.content, category: formData.category });
    setIsCreateOpen(false);
    setFormData({ title: "", content: "", category: selectedCategory || "general", is_published: false });
  };

  const handleEdit = async () => {
    if (!selectedPlaybook) return;
    await updatePlaybook.mutateAsync({
      id: selectedPlaybook.id,
      title: formData.title,
      content: formData.content,
      category: formData.category,
      is_published: formData.is_published,
    });
    setIsEditOpen(false);
    // Refresh selected playbook data
    setSelectedPlaybook({ ...selectedPlaybook, ...formData });
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this policy?")) {
      await deletePlaybook.mutateAsync(id);
      if (selectedPlaybook?.id === id) {
        setSelectedPlaybook(null);
        setView("articles");
      }
    }
  };

  const openEditDialog = (playbook: Playbook) => {
    setFormData({ title: playbook.title, content: playbook.content, category: playbook.category, is_published: playbook.is_published });
    setSelectedPlaybook(playbook);
    setIsEditOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // CATEGORY TILES VIEW
  if (view === "categories") {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Company Playbook</h1>
            <p className="text-muted-foreground">Browse company policies and guidelines</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const count = visiblePlaybooks.filter((p) => p.category === cat.value).length;
            const Icon = cat.icon;
            return (
              <Card
                key={cat.value}
                className={`cursor-pointer hover:shadow-lg transition-all duration-200 bg-gradient-to-br ${cat.color} border-border/50 hover:border-primary/30`}
                onClick={() => { setSelectedCategory(cat.value); setView("articles"); }}
              >
                <CardContent className="pt-6 pb-6">
                  <div className="flex items-start gap-4">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${cat.iconBg}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{cat.label}</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {count} {count === 1 ? "article" : "articles"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  // ARTICLE LIST VIEW
  if (view === "articles" && selectedCategory) {
    const catMeta = getCategoryMeta(selectedCategory);
    const CatIcon = catMeta?.icon || FileText;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => { setView("categories"); setSelectedCategory(null); }}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <CatIcon className="h-6 w-6 text-primary" />
                {catMeta?.label}
              </h1>
              <p className="text-muted-foreground text-sm">{categoryArticles.length} articles</p>
            </div>
          </div>
          {canEdit && (
            <Button onClick={() => { setFormData({ title: "", content: "", category: selectedCategory, is_published: false }); setIsCreateOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Policy
            </Button>
          )}
        </div>

        {categoryArticles.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground text-lg">No articles in this category</p>
              {canEdit && <p className="text-sm text-muted-foreground">Click "Add Policy" to create one</p>}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {categoryArticles.map((playbook) => (
              <Card
                key={playbook.id}
                className="cursor-pointer hover:shadow-md transition-shadow hover:border-primary/30"
                onClick={() => { setSelectedPlaybook(playbook); setView("reader"); }}
              >
                <CardContent className="flex items-center gap-4 py-4">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${catMeta?.iconBg || "bg-muted"}`}>
                    <CatIcon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{playbook.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      Updated {format(new Date(playbook.updated_at), "MMM d, yyyy")}
                    </p>
                  </div>
                  <Badge variant={playbook.is_published ? "default" : "secondary"} className="shrink-0">
                    {playbook.is_published ? "Published" : "Draft"}
                  </Badge>
                  {canEdit && (
                    <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(playbook)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(playbook.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Create Dialog */}
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Policy</DialogTitle>
              <DialogDescription>Add a new policy document to {catMeta?.label}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Title <span className="text-destructive">*</span></Label>
                  <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Policy title" />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (<SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Content <span className="text-destructive">*</span></Label>
                <TipTapEditor content={formData.content} onChange={(content) => setFormData({ ...formData, content })} placeholder="Write your policy content here..." />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                <Button onClick={handleCreate} disabled={createPlaybook.isPending || !formData.title.trim()}>
                  {createPlaybook.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Create Policy
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Policy</DialogTitle>
              <DialogDescription>Update the policy document</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (<SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={formData.is_published} onCheckedChange={(checked) => setFormData({ ...formData, is_published: checked })} />
                <Label>Published (visible to all employees)</Label>
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <TipTapEditor content={formData.content} onChange={(content) => setFormData({ ...formData, content })} placeholder="Write your policy content here..." />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                <Button onClick={handleEdit} disabled={updatePlaybook.isPending || !formData.title}>
                  {updatePlaybook.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ARTICLE READER VIEW
  if (view === "reader" && selectedPlaybook) {
    const catMeta = getCategoryMeta(selectedPlaybook.category);

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => { setView("articles"); setSelectedPlaybook(null); }}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{selectedPlaybook.title}</h1>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline">{getCategoryLabel(selectedPlaybook.category)}</Badge>
                <Badge variant={selectedPlaybook.is_published ? "default" : "secondary"}>
                  {selectedPlaybook.is_published ? "Published" : "Draft"}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Updated {format(new Date(selectedPlaybook.updated_at), "MMM d, yyyy")}
                </span>
              </div>
            </div>
          </div>
          {canEdit && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => openEditDialog(selectedPlaybook)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
              <Button variant="outline" className="text-destructive" onClick={() => handleDelete(selectedPlaybook.id)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </div>
          )}
        </div>

        <Card>
          <CardContent className="pt-6">
            <div
              className="prose prose-sm max-w-none dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: selectedPlaybook.content }}
            />
          </CardContent>
        </Card>

        {/* Edit Dialog (also available from reader) */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Policy</DialogTitle>
              <DialogDescription>Update the policy document</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (<SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={formData.is_published} onCheckedChange={(checked) => setFormData({ ...formData, is_published: checked })} />
                <Label>Published (visible to all employees)</Label>
              </div>
              <div className="space-y-2">
                <Label>Content</Label>
                <TipTapEditor content={formData.content} onChange={(content) => setFormData({ ...formData, content })} placeholder="Write your policy content here..." />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                <Button onClick={handleEdit} disabled={updatePlaybook.isPending || !formData.title}>
                  {updatePlaybook.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return null;
}
