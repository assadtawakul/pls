import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Package } from "lucide-react";
import { format } from "date-fns";
import { BrandLogo } from "@/components/assets/BrandLogo";

interface MyAsset {
  id: string;
  name: string;
  asset_number: string;
  group_name: string | null;
  serial_number: string | null;
  condition: string | null;
  checkout_date: string | null;
  checkin_due_date: string | null;
  product_model: string | null;
  asset_type: string | null;
  brand: string | null;
}

const conditionColors: Record<string, string> = {
  excellent: "bg-emerald-500/10 text-emerald-600",
  good: "bg-blue-500/10 text-blue-600",
  fair: "bg-amber-500/10 text-amber-600",
  poor: "bg-red-500/10 text-red-600",
};

export default function MyAssets() {
  const { employee } = useCurrentEmployee();

  const { data: assets = [], isLoading } = useQuery({
    queryKey: ["my-assets", employee?.id],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data, error } = await supabase
        .from("assets")
        .select("id, name, asset_number, group_name, serial_number, condition, checkout_date, checkin_due_date, product_model, asset_type, brand")
        .eq("assigned_to", employee.id)
        .order("checkout_date", { ascending: false });
      if (error) throw error;
      return data as MyAsset[];
    },
    enabled: !!employee?.id,
  });

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Assets</h1>
        <p className="text-muted-foreground">Equipment and devices assigned to you</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Assigned Assets ({assets.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground text-center py-8">Loading...</p>
          ) : assets.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No assets are currently assigned to you</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Asset</TableHead>
                    <TableHead>Asset #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Serial Number</TableHead>
                    <TableHead>Model</TableHead>
                    <TableHead>Condition</TableHead>
                    <TableHead>Checkout Date</TableHead>
                    <TableHead>Due Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assets.map((asset) => (
                    <TableRow key={asset.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <BrandLogo brand={asset.brand} size={18} />
                          <span className="font-medium">{asset.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{asset.asset_number}</TableCell>
                      <TableCell className="text-sm">{asset.asset_type || "-"}</TableCell>
                      <TableCell className="font-mono text-sm">{asset.serial_number || "-"}</TableCell>
                      <TableCell className="text-sm">{asset.product_model || "-"}</TableCell>
                      <TableCell>
                        {asset.condition ? (
                          <Badge variant="secondary" className={conditionColors[asset.condition] || ""}>
                            {asset.condition}
                          </Badge>
                        ) : "-"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {asset.checkout_date ? format(new Date(asset.checkout_date), "MMM d, yyyy") : "-"}
                      </TableCell>
                      <TableCell className="text-sm">
                        {asset.checkin_due_date ? format(new Date(asset.checkin_due_date), "MMM d, yyyy") : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
