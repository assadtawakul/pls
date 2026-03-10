import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SearchableEmployeeSelect } from "@/components/director/reports/SearchableEmployeeSelect";
import { useEmployees } from "@/hooks/useEmployees";
import { Asset } from "@/hooks/useAssets";

interface CheckoutModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset: Asset | null;
  onSubmit: (data: CheckoutFormData) => void;
  isLoading?: boolean;
}

export interface CheckoutFormData {
  assetId: string;
  employeeId: string;
  dueDate?: string;
  notes?: string;
}

export function CheckoutModal({ open, onOpenChange, asset, onSubmit, isLoading }: CheckoutModalProps) {
  const { employees } = useEmployees();
  const [formData, setFormData] = useState<Omit<CheckoutFormData, "assetId">>({
    employeeId: "",
  });

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setFormData({ employeeId: "" });
    }
    onOpenChange(isOpen);
  };

  const employeeOptions = employees?.map(emp => ({
    id: emp.id,
    name: `${emp.first_name} ${emp.last_name}`,
    department: emp.department,
  })) || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (asset && formData.employeeId) {
      onSubmit({
        assetId: asset.id,
        ...formData,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Check Out Asset</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {asset && (
            <div className="p-3 bg-muted rounded-lg">
              <p className="font-medium">{asset.name}</p>
              <p className="text-sm text-muted-foreground">{asset.asset_number}</p>
            </div>
          )}

          <div className="space-y-2">
            <Label>Assign To *</Label>
            <SearchableEmployeeSelect
              employees={employeeOptions}
              value={formData.employeeId}
              onValueChange={(value) => setFormData(prev => ({ ...prev, employeeId: value || "" }))}
              placeholder="Select employee..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="dueDate">Expected Return Date</Label>
            <Input
              id="dueDate"
              type="date"
              value={formData.dueDate || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes || ""}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Any additional notes..."
              rows={2}
            />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!formData.employeeId || isLoading}>
            {isLoading ? "Processing..." : "Check Out"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
