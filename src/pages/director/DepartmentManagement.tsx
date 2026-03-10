import { useState } from "react";
import { Building2, Plus, Pencil, Trash2, Users, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { CleanTable } from "@/components/ui/clean-table";
import { useDepartments, Department } from "@/hooks/useDepartments";
import { useEmployees } from "@/hooks/useEmployees";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function DepartmentManagement() {
  const { departments, isLoading, createDepartment, updateDepartment, deleteDepartment } = useDepartments();
  const { employees } = useEmployees();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    parent_department_id: "",
    head_employee_id: "",
    is_active: true,
  });

  const resetForm = () => {
    setFormData({ name: "", code: "", description: "", parent_department_id: "", head_employee_id: "", is_active: true });
    setSelectedDept(null);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.code) {
      toast.error("Name and code are required");
      return;
    }
    try {
      if (selectedDept) {
        await updateDepartment.mutateAsync({ id: selectedDept.id, ...formData });
      } else {
        await createDepartment.mutateAsync(formData);
      }
      setIsOpen(false);
      resetForm();
    } catch (error) {
      toast.error("Failed to save department");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteDepartment.mutateAsync(deleteId);
      setDeleteId(null);
    } catch (error) {
      toast.error("Failed to delete department");
    }
  };

  const openEdit = (dept: Department) => {
    setSelectedDept(dept);
    setFormData({
      name: dept.name,
      code: dept.code,
      description: dept.description || "",
      parent_department_id: dept.parent_department_id || "",
      head_employee_id: dept.head_employee_id || "",
      is_active: dept.is_active,
    });
    setIsOpen(true);
  };

  const getParentName = (parentId: string | null) => {
    if (!parentId) return "-";
    const parent = departments.find(d => d.id === parentId);
    return parent?.name || "-";
  };

  const getHeadName = (headId: string | null) => {
    if (!headId) return "-";
    const head = employees.find(e => e.id === headId);
    return head ? `${head.first_name} ${head.last_name}` : "-";
  };

  const getEmployeeCount = (deptCode: string) => {
    return employees.filter(e => e.department === deptCode).length;
  };

  const columns = [
    {
      key: "name",
      header: "Department",
      render: (row: Department) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-sm text-muted-foreground">{row.code.toUpperCase()}</p>
        </div>
      ),
    },
    {
      key: "description",
      header: "Description",
      render: (row: Department) => (
        <span className="text-muted-foreground">{row.description || "-"}</span>
      ),
    },
    {
      key: "parent",
      header: "Reports To",
      render: (row: Department) => getParentName(row.parent_department_id),
    },
    {
      key: "head",
      header: "Department Head",
      render: (row: Department) => getHeadName(row.head_employee_id),
    },
    {
      key: "employees",
      header: "Employees",
      render: (row: Department) => (
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span>{getEmployeeCount(row.code)}</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row: Department) => (
        <Badge variant={row.is_active ? "default" : "secondary"}>
          {row.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (row: Department) => (
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteId(row.id)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <Building2 className="h-8 w-8 text-primary" />
            Department Management
          </h1>
          <p className="text-muted-foreground">Create and manage organizational departments</p>
        </div>
        <Button onClick={() => { resetForm(); setIsOpen(true); }}>
          <Plus className="h-4 w-4 mr-2" />
          Add Department
        </Button>
      </div>

      <CleanTable
        data={departments}
        columns={columns}
        searchable
        searchKey="name"
        searchPlaceholder="Search departments..."
        emptyMessage="No departments found"
      />

      {/* Department Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedDept ? "Edit Department" : "Add Department"}</DialogTitle>
            <DialogDescription>
              {selectedDept ? "Update department details" : "Create a new department in your organization"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Engineering"
                />
              </div>
              <div className="space-y-2">
                <Label>Code</Label>
                <Input
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase() })}
                  placeholder="e.g., eng"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of the department"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Reports To (Parent Dept)</Label>
                <Select value={formData.parent_department_id || "none"} onValueChange={(v) => setFormData({ ...formData, parent_department_id: v === "none" ? "" : v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="None (Top-level)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (Top-level)</SelectItem>
                    {departments.filter(d => d.id !== selectedDept?.id).map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>{dept.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Department Head</Label>
                <Select value={formData.head_employee_id || "none"} onValueChange={(v) => setFormData({ ...formData, head_employee_id: v === "none" ? "" : v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select head" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(v) => setFormData({ ...formData, is_active: v })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createDepartment.isPending || updateDepartment.isPending}>
              {selectedDept ? "Save Changes" : "Create Department"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Department?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. All employees in this department will need to be reassigned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
