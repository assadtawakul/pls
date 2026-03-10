import { Plus, Package, MapPin, Users, Boxes } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface QuickActionsPanelProps {
  onAddAsset: () => void;
  onAddInventory: () => void;
  onAddLocation: () => void;
  onAddMember?: () => void;
}

export function QuickActionsPanel({
  onAddAsset,
  onAddInventory,
  onAddLocation,
  onAddMember,
}: QuickActionsPanelProps) {
  const actions = [
    {
      label: "Add Asset",
      icon: Package,
      onClick: onAddAsset,
      variant: "default" as const,
    },
    {
      label: "Add Inventory",
      icon: Boxes,
      onClick: onAddInventory,
      variant: "outline" as const,
    },
    {
      label: "Add Location",
      icon: MapPin,
      onClick: onAddLocation,
      variant: "outline" as const,
    },
  ];

  if (onAddMember) {
    actions.push({
      label: "Add Member",
      icon: Users,
      onClick: onAddMember,
      variant: "outline" as const,
    });
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Button
              key={action.label}
              variant={action.variant}
              className="w-full justify-start gap-2"
              onClick={action.onClick}
            >
              <Plus className="h-4 w-4" />
              <Icon className="h-4 w-4" />
              {action.label}
            </Button>
          );
        })}
      </CardContent>
    </Card>
  );
}
