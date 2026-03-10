import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Package, Plus, Upload, Minus, AlertTriangle } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAssets } from "@/hooks/useAssets";
import { useAssetLocations } from "@/hooks/useAssetLocations";
import { useAssetInventory } from "@/hooks/useAssetInventory";
import { useAssetServices } from "@/hooks/useAssetServices";
import { AssetKPICards } from "@/components/assets/AssetKPICards";
import { QuickActionsPanel } from "@/components/assets/QuickActionsPanel";
import { AssetValueChart } from "@/components/assets/AssetValueChart";
import { TopAssetsChart } from "@/components/assets/TopAssetsChart";
import { AssetFilters } from "@/components/assets/AssetFilters";
import { AssetTable } from "@/components/assets/AssetTable";
import { AssetCard } from "@/components/assets/AssetCard";
import { AddAssetModal } from "@/components/assets/AddAssetModal";
import { AddInventoryModal } from "@/components/assets/AddInventoryModal";
import { AddLocationModal } from "@/components/assets/AddLocationModal";
import { CheckoutModal } from "@/components/assets/CheckoutModal";
import { CheckinModal } from "@/components/assets/CheckinModal";
import { ServiceModal } from "@/components/assets/ServiceModal";
import { Asset } from "@/hooks/useAssets";
import { toast } from "sonner";

export default function AdminAssets() {
  const navigate = useNavigate();
  const { assets, stats, isLoading, createAsset, deleteAsset, checkoutAsset, checkinAsset } = useAssets();
  const { locations } = useAssetLocations();
  const { createLocation } = useAssetLocations();
  const { inventory, lowStockItems, isLoading: inventoryLoading, createInventoryItem, adjustQuantity, deleteInventoryItem } = useAssetInventory();
  const { createService } = useAssetServices();

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [view, setView] = useState<"table" | "card">("table");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("assets");

  // Modals
  const [showAddAsset, setShowAddAsset] = useState(false);
  const [showAddInventory, setShowAddInventory] = useState(false);
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showCheckin, setShowCheckin] = useState(false);
  const [showService, setShowService] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

  // Filtered assets
  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const matchesSearch =
        search === "" ||
        asset.name.toLowerCase().includes(search.toLowerCase()) ||
        asset.asset_number.toLowerCase().includes(search.toLowerCase()) ||
        asset.serial_number?.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "all" || asset.status === statusFilter;
      const matchesLocation = locationFilter === "all" || asset.location_id === locationFilter;
      return matchesSearch && matchesStatus && matchesLocation;
    });
  }, [assets, search, statusFilter, locationFilter]);

  // Chart data
  const valueChartData = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(today);
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toLocaleDateString("en-US", { weekday: "short" }),
        value: stats.totalValue * (0.9 + Math.random() * 0.2),
      };
    });
  }, [stats.totalValue]);

  const topAssetsData = useMemo(() => {
    const grouped = assets.reduce((acc, asset) => {
      const name = asset.group_name || "Other";
      acc[name] = (acc[name] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    return Object.entries(grouped)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [assets]);

  // Handlers
  const handleAddAsset = async (data: any) => {
    await createAsset.mutateAsync(data);
    setShowAddAsset(false);
  };

  const handleAddInventory = async (data: any) => {
    await createInventoryItem.mutateAsync(data);
    setShowAddInventory(false);
  };

  const handleAddLocation = async (data: any) => {
    await createLocation.mutateAsync(data);
    setShowAddLocation(false);
  };

  const handleCheckout = async (data: any) => {
    await checkoutAsset.mutateAsync(data);
    setShowCheckout(false);
    setSelectedAsset(null);
  };

  const handleCheckin = async (data: any) => {
    await checkinAsset.mutateAsync({ assetId: data.assetId, condition: data.condition });
    setShowCheckin(false);
    setSelectedAsset(null);
  };

  const handleService = async (data: any) => {
    await createService.mutateAsync(data);
    setShowService(false);
    setSelectedAsset(null);
  };

  const handleDelete = async (asset: Asset) => {
    if (confirm(`Delete asset "${asset.name}"?`)) {
      await deleteAsset.mutateAsync(asset.id);
    }
  };

  const openCheckout = (asset: Asset) => {
    setSelectedAsset(asset);
    setShowCheckout(true);
  };

  const openCheckin = (asset: Asset) => {
    setSelectedAsset(asset);
    setShowCheckin(true);
  };

  const openService = (asset: Asset) => {
    setSelectedAsset(asset);
    setShowService(true);
  };

  const handleView = (asset: Asset) => {
    navigate(`/director/admin/assets/${asset.id}`);
  };

  const getLocationName = (locationId: string | null) => {
    if (!locationId) return "-";
    const loc = locations.find(l => l.id === locationId);
    return loc?.name || "-";
  };

  return (
    <DepartmentPage
      title="Assets & Inventory"
      description="Manage company assets, equipment, and inventory"
      icon={Package}
      department="admin"
    >
      <div className="space-y-6">
        {/* KPI Cards */}
        <AssetKPICards
          checkedOut={stats.checkedOut}
          maintenance={stats.maintenance}
          reservationsToday={stats.reservationsToday}
          totalValue={stats.totalValue}
          onCardClick={(filter) => filter !== "all" && setStatusFilter(filter === "reservations" ? "all" : filter)}
        />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Charts */}
          <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
            <AssetValueChart data={valueChartData} />
            <TopAssetsChart data={topAssetsData} />
          </div>

          {/* Quick Actions */}
          <div className="lg:col-span-1">
            <QuickActionsPanel
              onAddAsset={() => setShowAddAsset(true)}
              onAddInventory={() => setShowAddInventory(true)}
              onAddLocation={() => setShowAddLocation(true)}
            />
          </div>
        </div>

        {/* Assets/Inventory Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <TabsList>
                  <TabsTrigger value="assets">Assets ({assets.length})</TabsTrigger>
                  <TabsTrigger value="inventory">Inventory ({inventory.length})</TabsTrigger>
                </TabsList>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Upload className="h-4 w-4 mr-2" />
                    Import
                  </Button>
                  {activeTab === "assets" ? (
                    <Button size="sm" onClick={() => setShowAddAsset(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Asset
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => setShowAddInventory(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Item
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <TabsContent value="assets" className="mt-0">
                <div className="space-y-4">
                  <AssetFilters
                    search={search}
                    onSearchChange={setSearch}
                    status={statusFilter}
                    onStatusChange={setStatusFilter}
                    location={locationFilter}
                    onLocationChange={setLocationFilter}
                    view={view}
                    onViewChange={setView}
                  />

                  {isLoading ? (
                    <div className="space-y-2">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Skeleton key={i} className="h-14 w-full" />
                      ))}
                    </div>
                  ) : view === "table" ? (
                    <AssetTable
                      assets={filteredAssets}
                      selectedIds={selectedIds}
                      onSelectChange={setSelectedIds}
                      onView={handleView}
                      onCheckout={openCheckout}
                      onCheckin={openCheckin}
                      onService={openService}
                      onDelete={handleDelete}
                    />
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {filteredAssets.map((asset) => (
                        <AssetCard
                          key={asset.id}
                          asset={asset}
                          onView={handleView}
                          onCheckout={openCheckout}
                          onCheckin={openCheckin}
                          onService={openService}
                          onDelete={handleDelete}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="inventory" className="mt-0">
                {lowStockItems.length > 0 && (
                  <div className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    <span className="text-sm text-destructive font-medium">
                      {lowStockItems.length} item{lowStockItems.length > 1 ? "s" : ""} below minimum stock level
                    </span>
                  </div>
                )}

                {inventoryLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-14 w-full" />
                    ))}
                  </div>
                ) : inventory.length === 0 ? (
                  <div className="text-center py-12">
                    <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                    <p className="text-muted-foreground">No inventory items yet</p>
                    <Button className="mt-3" size="sm" onClick={() => setShowAddInventory(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add First Item
                    </Button>
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>SKU</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead className="text-center">Quantity</TableHead>
                          <TableHead className="text-center">Min Qty</TableHead>
                          <TableHead className="text-right">Unit Cost</TableHead>
                          <TableHead>Location</TableHead>
                          <TableHead className="text-center">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {inventory.map((item) => {
                          const isLowStock = item.min_quantity != null && item.quantity <= item.min_quantity;
                          return (
                            <TableRow key={item.id}>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-2">
                                  {item.name}
                                  {isLowStock && (
                                    <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                                      Low
                                    </Badge>
                                  )}
                                </div>
                                {item.description && (
                                  <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[200px]">{item.description}</p>
                                )}
                              </TableCell>
                              <TableCell className="text-muted-foreground text-sm">{item.sku || "-"}</TableCell>
                              <TableCell className="text-sm">{item.category || "-"}</TableCell>
                              <TableCell className="text-center">
                                <span className={`font-semibold ${isLowStock ? "text-destructive" : ""}`}>
                                  {item.quantity}
                                </span>
                              </TableCell>
                              <TableCell className="text-center text-muted-foreground text-sm">
                                {item.min_quantity ?? "-"}
                              </TableCell>
                              <TableCell className="text-right text-sm">
                                {item.unit_cost != null ? `$${item.unit_cost.toFixed(2)}` : "-"}
                              </TableCell>
                              <TableCell className="text-sm">{getLocationName(item.location_id)}</TableCell>
                              <TableCell>
                                <div className="flex items-center justify-center gap-1">
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => adjustQuantity.mutate({ id: item.id, adjustment: -1 })}
                                    disabled={item.quantity <= 0 || adjustQuantity.isPending}
                                  >
                                    <Minus className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => adjustQuantity.mutate({ id: item.id, adjustment: 1 })}
                                    disabled={adjustQuantity.isPending}
                                  >
                                    <Plus className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-destructive hover:text-destructive"
                                    onClick={() => {
                                      if (confirm(`Delete "${item.name}"?`)) {
                                        deleteInventoryItem.mutate(item.id);
                                      }
                                    }}
                                  >
                                    ×
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </TabsContent>
            </CardContent>
          </Card>
        </Tabs>
      </div>

      {/* Modals */}
      <AddAssetModal
        open={showAddAsset}
        onOpenChange={setShowAddAsset}
        onSubmit={handleAddAsset}
        isLoading={createAsset.isPending}
      />
      <AddInventoryModal
        open={showAddInventory}
        onOpenChange={setShowAddInventory}
        onSubmit={handleAddInventory}
        isLoading={createInventoryItem.isPending}
      />
      <AddLocationModal
        open={showAddLocation}
        onOpenChange={setShowAddLocation}
        onSubmit={handleAddLocation}
        isLoading={createLocation.isPending}
      />
      <CheckoutModal
        open={showCheckout}
        onOpenChange={setShowCheckout}
        asset={selectedAsset}
        onSubmit={handleCheckout}
        isLoading={checkoutAsset.isPending}
      />
      <CheckinModal
        open={showCheckin}
        onOpenChange={setShowCheckin}
        asset={selectedAsset}
        onSubmit={handleCheckin}
        isLoading={checkinAsset.isPending}
      />
      <ServiceModal
        open={showService}
        onOpenChange={setShowService}
        asset={selectedAsset}
        onSubmit={handleService}
        isLoading={createService.isPending}
      />
    </DepartmentPage>
  );
}
