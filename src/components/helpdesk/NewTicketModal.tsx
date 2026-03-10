import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Loader2 } from "lucide-react";
import type { HelpdeskCategory } from "@/hooks/useHelpdesk";

interface NewTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    category_id?: string;
    subject: string;
    description: string;
    priority: string;
    target_department: string;
  }) => void;
  categories: HelpdeskCategory[];
  isSubmitting?: boolean;
}

const DEPARTMENTS = [
  { value: "ops", label: "Operations" },
  { value: "hr", label: "Human Resources" },
  { value: "accounts", label: "Accounts" },
  { value: "finance", label: "Finance" },
  { value: "admin", label: "Administration" },
];

export function NewTicketModal({
  isOpen,
  onClose,
  onSubmit,
  categories,
  isSubmitting = false,
}: NewTicketModalProps) {
  const [formData, setFormData] = useState({
    target_department: "",
    category_id: "",
    subject: "",
    description: "",
    priority: "medium",
  });

  const isFormValid = formData.target_department && formData.subject.trim().length >= 5 && formData.description.trim().length >= 10;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;
    onSubmit({
      category_id: formData.category_id || undefined,
      subject: formData.subject.trim(),
      description: formData.description.trim(),
      priority: formData.priority,
      target_department: formData.target_department,
    });
  };

  const resetForm = () => {
    setFormData({
      target_department: "",
      category_id: "",
      subject: "",
      description: "",
      priority: "medium",
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Submit New Ticket</DialogTitle>
          <DialogDescription>
            Describe your issue and we'll get back to you as soon as possible.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="department">Department *</Label>
              <Select
                value={formData.target_department}
                onValueChange={(value) => setFormData({ ...formData, target_department: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department to handle your request" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((dept) => (
                    <SelectItem key={dept.value} value={dept.value}>
                      {dept.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Choose the department best suited to handle your request</p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="category">Category (Optional)</Label>
              <Select
                value={formData.category_id}
                onValueChange={(value) => setFormData({ ...formData, category_id: value === "none" ? "" : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a category (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Category</SelectItem>
                  {categories.filter(c => c.is_active).map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => setFormData({ ...formData, priority: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                placeholder="Brief summary of your issue (min 5 characters)"
                required
                minLength={5}
              />
              {formData.subject.length > 0 && formData.subject.trim().length < 5 && (
                <p className="text-xs text-destructive">Subject must be at least 5 characters</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Provide detailed information about your issue... (min 10 characters)"
                rows={5}
                required
                minLength={10}
              />
              {formData.description.length > 0 && formData.description.trim().length < 10 && (
                <p className="text-xs text-destructive">Description must be at least 10 characters</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !isFormValid}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Ticket
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
