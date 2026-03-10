import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Asset } from "@/hooks/useAssets";

interface ServiceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset: Asset | null;
  onSubmit: (data: ServiceFormData) => void;
  isLoading?: boolean;
}

export interface ServiceFormData {
  asset_id: string;
  service_type: "repair" | "maintenance" | "upgrade" | "inspection";
  description?: string;
  cost?: number;
  performed_by?: string;
  service_date: string;
  next_service_date?: string;
  notes?: string;
}

const serviceTypes = [
  { value: "maintenance", label: "Maintenance" },
  { value: "repair", label: "Repair" },
  { value: "upgrade", label: "Upgrade" },
  { value: "inspection", label: "Inspection" },
];

export function ServiceModal({ open, onOpenChange, asset, onSubmit, isLoading }: ServiceModalProps) {
  const [formData, setFormData] = useState<Omit<ServiceFormData, "asset_id">>({
    service_type: "maintenance",
    service_date: new Date().toISOString().split("T")[0],
  });

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setFormData({
        service_type: "maintenance",
        service_date: new Date().toISOString().split("T")[0],
      });
    }
    onOpenChange(isOpen);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (asset) {
      onSubmit({
        asset_id: asset.id,
        ...formData,
      });
    }
  };

  const handleChange = (field: keyof Omit<ServiceFormData, "asset_id">, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Log Service</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {asset && (
            <div className="p-3 bg-muted rounded-lg">
              <p className="font-medium">{asset.name}</p>
              <p className="text-sm text-muted-foreground">{asset.asset_number}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Service Type *</Label>
              <Select
                value={formData.service_type}
                onValueChange={(value: "repair" | "maintenance" | "upgrade" | "inspection") => 
                  handleChange("service_type", value)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {serviceTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="service_date">Service Date *</Label>
              <Input
                id="service_date"
                type="date"
                value={formData.service_date}
                onChange={(e) => handleChange("service_date", e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="performed_by">Performed By</Label>
              <Input
                id="performed_by"
                value={formData.performed_by || ""}
                onChange={(e) => handleChange("performed_by", e.target.value)}
                placeholder="Technician name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cost">Cost ($)</Label>
              <Input
                id="cost"
                type="number"
                step="0.01"
                value={formData.cost || ""}
                onChange={(e) => handleChange("cost", parseFloat(e.target.value) || 0)}
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="next_service_date">Next Service Date</Label>
            <Input
              id="next_service_date"
              type="date"
              value={formData.next_service_date || ""}
              onChange={(e) => handleChange("next_service_date", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description || ""}
              onChange={(e) => handleChange("description", e.target.value)}
              placeholder="What was done..."
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes || ""}
              onChange={(e) => handleChange("notes", e.target.value)}
              placeholder="Additional notes..."
              rows={2}
            />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? "Saving..." : "Log Service"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
