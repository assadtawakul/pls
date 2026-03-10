import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAssetLocations } from "@/hooks/useAssetLocations";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AssetTypeSelect } from "@/components/assets/AssetTypeSelect";
import { BrandLogo } from "@/components/assets/BrandLogo";
import { getCategoryForAssetType } from "@/lib/asset-types";

interface AddAssetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: AssetFormData) => void;
  isLoading?: boolean;
}

export interface AssetFormData {
  name: string;
  description?: string;
  product_model?: string;
  serial_number?: string;
  group_name?: string;
  subgroup?: string;
  asset_type?: string;
  brand?: string;
  status: string;
  condition?: string;
  location_id?: string;
  purchase_date?: string;
  purchase_price?: number;
  ram?: string;
  storage?: string;
  install_os?: string;
}

// assetGroups removed - now using AssetTypeSelect

const conditions = ["excellent", "good", "fair", "poor"];

export function AddAssetModal({ open, onOpenChange, onSubmit, isLoading }: AddAssetModalProps) {
  const { locations } = useAssetLocations();
  const [formData, setFormData] = useState<AssetFormData>({
    name: "",
    status: "available",
    condition: "good",
  });

  // Reset form when modal opens
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      setFormData({ name: "", status: "available", condition: "good" });
    }
    onOpenChange(isOpen);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleChange = (field: keyof AssetFormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Add New Asset</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[60vh] pr-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Asset Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="e.g., MacBook Pro 16-inch"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product_model">Product Model</Label>
                <Input
                  id="product_model"
                  value={formData.product_model || ""}
                  onChange={(e) => handleChange("product_model", e.target.value)}
                  placeholder="e.g., A2141"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="serial_number">Serial Number</Label>
                <Input
                  id="serial_number"
                  value={formData.serial_number || ""}
                  onChange={(e) => handleChange("serial_number", e.target.value)}
                  placeholder="e.g., C02XL3YHJG5H"
                />
              </div>
              <div className="space-y-2">
                <Label>Asset Type</Label>
                <AssetTypeSelect
                  value={formData.asset_type || ""}
                  onValueChange={(value) => {
                    const category = getCategoryForAssetType(value);
                    setFormData((prev) => ({
                      ...prev,
                      asset_type: value,
                      group_name: category || prev.group_name,
                    }));
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="brand">Brand</Label>
                <div className="flex items-center gap-2">
                  <BrandLogo brand={formData.brand} size={24} />
                  <Input
                    id="brand"
                    value={formData.brand || ""}
                    onChange={(e) => handleChange("brand", e.target.value)}
                    placeholder="e.g., Apple, Dell, Sony"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="condition">Condition</Label>
                <Select
                  value={formData.condition || "good"}
                  onValueChange={(value) => handleChange("condition", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select condition" />
                  </SelectTrigger>
                  <SelectContent>
                    {conditions.map((condition) => (
                      <SelectItem key={condition} value={condition}>
                        {condition.charAt(0).toUpperCase() + condition.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="location_id">Location</Label>
                <Select
                  value={formData.location_id || "none"}
                  onValueChange={(value) => handleChange("location_id", value === "none" ? "" : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Location</SelectItem>
                    {locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        {location.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="purchase_date">Purchase Date</Label>
                <Input
                  id="purchase_date"
                  type="date"
                  value={formData.purchase_date || ""}
                  onChange={(e) => handleChange("purchase_date", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="purchase_price">Purchase Price ($)</Label>
                <Input
                  id="purchase_price"
                  type="number"
                  value={formData.purchase_price || ""}
                  onChange={(e) => handleChange("purchase_price", parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="install_os">OS / Software</Label>
                <Input
                  id="install_os"
                  value={formData.install_os || ""}
                  onChange={(e) => handleChange("install_os", e.target.value)}
                  placeholder="e.g., macOS Sonoma"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="ram">RAM</Label>
                <Input
                  id="ram"
                  value={formData.ram || ""}
                  onChange={(e) => handleChange("ram", e.target.value)}
                  placeholder="e.g., 16GB"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="storage">Storage</Label>
                <Input
                  id="storage"
                  value={formData.storage || ""}
                  onChange={(e) => handleChange("storage", e.target.value)}
                  placeholder="e.g., 512GB SSD"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description || ""}
                onChange={(e) => handleChange("description", e.target.value)}
                placeholder="Additional notes about this asset..."
                rows={3}
              />
            </div>
          </form>
        </ScrollArea>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!formData.name || isLoading}>
            {isLoading ? "Creating..." : "Create Asset"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
