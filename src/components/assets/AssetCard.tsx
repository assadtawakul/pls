import { Laptop, Monitor, Smartphone, HardDrive, MoreVertical, Wrench } from "lucide-react";
import { BrandLogo } from "@/components/assets/BrandLogo";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Asset } from "@/hooks/useAssets";
import { cn } from "@/lib/utils";

interface AssetCardProps {
  asset: Asset;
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

const getStatusStyles = (status: string) => {
  switch (status) {
    case "available":
      return { bg: "bg-green-50 dark:bg-green-950/30", text: "text-green-600", label: "Available" };
    case "checked_out":
      return { bg: "bg-blue-50 dark:bg-blue-950/30", text: "text-blue-600", label: "Checked Out" };
    case "maintenance":
      return { bg: "bg-amber-50 dark:bg-amber-950/30", text: "text-amber-600", label: "Maintenance" };
    case "retired":
      return { bg: "bg-gray-50 dark:bg-gray-950/30", text: "text-gray-600", label: "Retired" };
    default:
      return { bg: "bg-muted", text: "text-muted-foreground", label: status };
  }
};

export function AssetCard({
  asset,
  onView,
  onCheckout,
  onCheckin,
  onService,
  onDelete,
}: AssetCardProps) {
  const Icon = getAssetIcon(asset.group_name);
  const status = getStatusStyles(asset.status);

  return (
    <Card
      className="cursor-pointer transition-all hover:shadow-md hover:scale-[1.01]"
      onClick={() => onView(asset)}
    >
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className={cn("p-3 rounded-lg relative", status.bg)}>
            <Icon className={cn("h-6 w-6", status.text)} />
            {asset.brand && (
              <div className="absolute -bottom-1 -right-1">
                <BrandLogo brand={asset.brand} size={14} />
              </div>
            )}
          </div>
          <div onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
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
          </div>
        </div>

        <div className="mt-3">
          <p className="font-medium line-clamp-1">{asset.name}</p>
          <p className="text-xs text-muted-foreground font-mono">{asset.asset_number}</p>
          {asset.asset_type && (
            <p className="text-xs text-muted-foreground mt-0.5">{asset.asset_type}</p>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between">
          <Badge className={cn("text-xs", status.bg, status.text, "border-0")}>
            {status.label}
          </Badge>
          {asset.employee && (
            <span className="text-xs text-muted-foreground">
              {asset.employee.first_name} {asset.employee.last_name?.charAt(0)}.
            </span>
          )}
        </div>

        {asset.location && (
          <p className="text-xs text-muted-foreground mt-2">{asset.location.name}</p>
        )}
      </CardContent>
    </Card>
  );
}
