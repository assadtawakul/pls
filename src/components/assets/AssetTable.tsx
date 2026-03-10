import { MoreHorizontal, Package, Laptop, Monitor, Smartphone, HardDrive, Wrench } from "lucide-react";
import { BrandLogo } from "@/components/assets/BrandLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Asset } from "@/hooks/useAssets";

interface AssetTableProps {
  assets: Asset[];
  selectedIds: string[];
  onSelectChange: (ids: string[]) => void;
  onView: (asset: Asset) => void;
  onCheckout: (asset: Asset) => void;
  onCheckin: (asset: Asset) => void;
  onService: (asset: Asset) => void;
  onDelete: (asset: Asset) => void;
}

const getAssetIcon = (group: string | null) => {
  switch (group?.toLowerCase()) {
    case "computer equipment":
    case "laptop":
      return Laptop;
    case "monitor":
      return Monitor;
    case "mobile devices":
    case "phone":
      return Smartphone;
    default:
      return HardDrive;
  }
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case "available":
      return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Available</Badge>;
    case "checked_out":
      return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Checked Out</Badge>;
    case "maintenance":
      return <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">Maintenance</Badge>;
    case "retired":
      return <Badge className="bg-gray-500/10 text-gray-600 border-gray-500/20">Retired</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
};

const getConditionBadge = (condition: string | null) => {
  switch (condition) {
    case "excellent":
      return <Badge variant="outline" className="text-green-600">Excellent</Badge>;
    case "good":
      return <Badge variant="outline" className="text-blue-600">Good</Badge>;
    case "fair":
      return <Badge variant="outline" className="text-amber-600">Fair</Badge>;
    case "poor":
      return <Badge variant="outline" className="text-red-600">Poor</Badge>;
    default:
      return <Badge variant="outline">-</Badge>;
  }
};

export function AssetTable({
  assets,
  selectedIds,
  onSelectChange,
  onView,
  onCheckout,
  onCheckin,
  onService,
  onDelete,
}: AssetTableProps) {
  const allSelected = assets.length > 0 && selectedIds.length === assets.length;
  const someSelected = selectedIds.length > 0 && selectedIds.length < assets.length;

  const handleSelectAll = (checked: boolean) => {
    onSelectChange(checked ? assets.map((a) => a.id) : []);
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    if (checked) {
      onSelectChange([...selectedIds, id]);
    } else {
      onSelectChange(selectedIds.filter((i) => i !== id));
    }
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[40px]">
            <Checkbox
              checked={allSelected ? true : someSelected ? "indeterminate" : false}
              onCheckedChange={handleSelectAll}
            />
          </TableHead>
          <TableHead>Asset #</TableHead>
          <TableHead>Name</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Custody</TableHead>
          <TableHead>Location</TableHead>
          <TableHead>Condition</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-[50px]"></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {assets.length === 0 ? (
          <TableRow>
            <TableCell colSpan={9} className="text-center text-muted-foreground py-12">
              <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No assets found</p>
            </TableCell>
          </TableRow>
        ) : (
          assets.map((asset) => {
            const Icon = getAssetIcon(asset.group_name);
            return (
              <TableRow
                key={asset.id}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => onView(asset)}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.includes(asset.id)}
                    onCheckedChange={(checked) => handleSelectOne(asset.id, checked as boolean)}
                  />
                </TableCell>
                <TableCell className="font-mono text-sm">{asset.asset_number}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <BrandLogo brand={asset.brand} size={18} />
                    <div>
                      <p className="font-medium">{asset.name}</p>
                      {asset.serial_number && (
                        <p className="text-xs text-muted-foreground">{asset.serial_number}</p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {asset.asset_type || "-"}
                </TableCell>
                <TableCell>
                  {asset.employee ? (
                    <span>{asset.employee.first_name} {asset.employee.last_name}</span>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  {asset.location?.name || <span className="text-muted-foreground">-</span>}
                </TableCell>
                <TableCell>{getConditionBadge(asset.condition)}</TableCell>
                <TableCell>{getStatusBadge(asset.status)}</TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onView(asset)}>
                        View Details
                      </DropdownMenuItem>
                      {asset.status === "available" && (
                        <DropdownMenuItem onClick={() => onCheckout(asset)}>
                          Check Out
                        </DropdownMenuItem>
                      )}
                      {asset.status === "checked_out" && (
                        <DropdownMenuItem onClick={() => onCheckin(asset)}>
                          Check In
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => onService(asset)}>
                        <Wrench className="h-4 w-4 mr-2" />
                        Log Service
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => onDelete(asset)}
                        className="text-destructive"
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
