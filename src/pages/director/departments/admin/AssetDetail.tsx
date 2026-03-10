import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  ArrowLeft, 
  Edit2, 
  Save, 
  X, 
  Package, 
  Calendar, 
  User, 
  MapPin,
  Wrench,
  Clock,
  History,
  AlertCircle,
  CheckCircle,
  LogIn,
  LogOut
} from "lucide-react";
import { format } from "date-fns";
import { useAssets } from "@/hooks/useAssets";
import { BrandLogo } from "@/components/assets/BrandLogo";
import { useAssetServices } from "@/hooks/useAssetServices";
import { useAssetReservations } from "@/hooks/useAssetReservations";
import { useAssetEvents } from "@/hooks/useAssetEvents";
import { useAssetLocations } from "@/hooks/useAssetLocations";
import { useEmployees } from "@/hooks/useEmployees";
import { CheckoutModal } from "@/components/assets/CheckoutModal";
import { CheckinModal } from "@/components/assets/CheckinModal";
import { ServiceModal } from "@/components/assets/ServiceModal";
import { toast } from "sonner";

const statusColors: Record<string, string> = {
  available: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  checked_out: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  maintenance: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  retired: "bg-slate-500/10 text-slate-600 border-slate-500/20",
  reserved: "bg-purple-500/10 text-purple-600 border-purple-500/20",
};

const conditionColors: Record<string, string> = {
  excellent: "bg-emerald-500/10 text-emerald-600",
  good: "bg-blue-500/10 text-blue-600",
  fair: "bg-amber-500/10 text-amber-600",
  poor: "bg-red-500/10 text-red-600",
};

export default function AssetDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showCheckin, setShowCheckin] = useState(false);
  const [showService, setShowService] = useState(false);
  
  const { assets, updateAsset, checkoutAsset, checkinAsset } = useAssets();
  const { services, createService } = useAssetServices(id);
  const { reservations } = useAssetReservations(id);
  const { events } = useAssetEvents(id);
  const { locations } = useAssetLocations();
  const { employees } = useEmployees();
  
  const asset = assets?.find(a => a.id === id);
  
  const [editData, setEditData] = useState({
    name: "",
    description: "",
    serial_number: "",
    product_model: "",
    ram: "",
    storage: "",
    hard_disk: "",
    wifi_mac_address: "",
    imei_1: "",
    imei_2: "",
    install_os: "",
    device_generation: "",
    known_issues: "",
  });

  if (!asset) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Asset not found</p>
            <Button variant="outline" className="mt-4" onClick={() => navigate("/director/admin/assets")}>
              Back to Assets
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const assignedEmployee = employees?.find(e => e.id === asset.assigned_to);
  const location = locations?.find(l => l.id === asset.location_id);

  const handleStartEdit = () => {
    setEditData({
      name: asset.name || "",
      description: asset.description || "",
      serial_number: asset.serial_number || "",
      product_model: asset.product_model || "",
      ram: asset.ram || "",
      storage: asset.storage || "",
      hard_disk: asset.hard_disk || "",
      wifi_mac_address: asset.wifi_mac_address || "",
      imei_1: asset.imei_1 || "",
      imei_2: asset.imei_2 || "",
      install_os: asset.install_os || "",
      device_generation: asset.device_generation || "",
      known_issues: asset.known_issues || "",
    });
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    try {
      await updateAsset.mutateAsync({ id: asset.id, ...editData });
      setIsEditing(false);
      toast.success("Asset updated successfully");
    } catch (error) {
      toast.error("Failed to update asset");
    }
  };

  const handleCheckout = async (data: { assetId: string; employeeId: string; dueDate?: string; notes?: string }) => {
    try {
      await checkoutAsset.mutateAsync({
        assetId: data.assetId,
        employeeId: data.employeeId,
        dueDate: data.dueDate,
      });
      setShowCheckout(false);
      toast.success("Asset checked out successfully");
    } catch (error) {
      toast.error("Failed to checkout asset");
    }
  };

  const handleCheckin = async (data: { assetId: string; condition: string; notes?: string }) => {
    try {
      await checkinAsset.mutateAsync({
        assetId: data.assetId,
        condition: data.condition,
      });
      setShowCheckin(false);
      toast.success("Asset checked in successfully");
    } catch (error) {
      toast.error("Failed to checkin asset");
    }
  };

  const handleAddService = async (data: any) => {
    try {
      await createService.mutateAsync({
        asset_id: asset.id,
        service_type: data.service_type,
        service_date: data.service_date,
        description: data.description,
        cost: data.cost ? parseFloat(data.cost) : null,
        performed_by: data.performed_by,
        performed_by_employee_id: null,
        next_service_date: data.next_service_date,
        notes: data.notes,
      });
      setShowService(false);
      toast.success("Service record added successfully");
    } catch (error) {
      toast.error("Failed to add service record");
    }
  };

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case "checkout": return <LogOut className="h-4 w-4 text-blue-500" />;
      case "checkin": return <LogIn className="h-4 w-4 text-emerald-500" />;
      case "service": return <Wrench className="h-4 w-4 text-amber-500" />;
      case "status_change": return <AlertCircle className="h-4 w-4 text-purple-500" />;
      default: return <History className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/director/admin/assets")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
           <div>
              <div className="flex items-center gap-3">
                <BrandLogo brand={asset.brand} size={28} />
                <h1 className="text-2xl font-bold">{asset.name}</h1>
                <Badge variant="outline" className={statusColors[asset.status]}>
                  {asset.status.replace("_", " ")}
                </Badge>
                {asset.condition && (
                  <Badge variant="secondary" className={conditionColors[asset.condition]}>
                    {asset.condition}
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground">
                {asset.asset_number} • {asset.asset_type || asset.group_name || "Uncategorized"}
                {asset.brand && ` • ${asset.brand}`}
                {asset.subgroup && ` / ${asset.subgroup}`}
              </p>
            </div>
        </div>
        <div className="flex items-center gap-2">
          {asset.status === "available" && (
            <Button onClick={() => setShowCheckout(true)}>
              <LogOut className="h-4 w-4 mr-2" />
              Check Out
            </Button>
          )}
          {asset.status === "checked_out" && (
            <Button variant="outline" onClick={() => setShowCheckin(true)}>
              <LogIn className="h-4 w-4 mr-2" />
              Check In
            </Button>
          )}
          <Button variant="outline" onClick={() => setShowService(true)}>
            <Wrench className="h-4 w-4 mr-2" />
            Log Service
          </Button>
        </div>
      </div>

      {/* Quick Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <User className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Assigned To</p>
                <p className="font-medium">
                  {assignedEmployee 
                    ? `${assignedEmployee.first_name} ${assignedEmployee.last_name}` 
                    : "Unassigned"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <MapPin className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Location</p>
                <p className="font-medium">{location?.name || "Not set"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Calendar className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Purchase Date</p>
                <p className="font-medium">
                  {asset.purchase_date ? format(new Date(asset.purchase_date), "MMM d, yyyy") : "Not set"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10">
                <Package className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Value</p>
                <p className="font-medium">
                  {asset.purchase_price ? `$${asset.purchase_price.toLocaleString()}` : "Not set"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="details" className="space-y-4">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="reservations">Reservations</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="events">Activity Log</TabsTrigger>
        </TabsList>

        {/* Details Tab */}
        <TabsContent value="details">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Asset Information</CardTitle>
              {isEditing ? (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>
                    <X className="h-4 w-4 mr-1" />
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleSaveEdit} disabled={updateAsset.isPending}>
                    <Save className="h-4 w-4 mr-1" />
                    Save
                  </Button>
                </div>
              ) : (
                <Button variant="outline" size="sm" onClick={handleStartEdit}>
                  <Edit2 className="h-4 w-4 mr-1" />
                  Edit
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Core Information */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-3">CORE INFORMATION</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Name</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.name} 
                        onChange={e => setEditData({...editData, name: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium">{asset.name}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Serial Number</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.serial_number} 
                        onChange={e => setEditData({...editData, serial_number: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium">{asset.serial_number || "-"}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Model</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.product_model} 
                        onChange={e => setEditData({...editData, product_model: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium">{asset.product_model || "-"}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Brand</Label>
                    <div className="flex items-center gap-2">
                      <BrandLogo brand={asset.brand} size={18} />
                      <p className="text-sm font-medium">{asset.brand || "-"}</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Asset Type</Label>
                    <p className="text-sm font-medium">{asset.asset_type || "-"}</p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Specifications */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-3">SPECIFICATIONS</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">RAM</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.ram} 
                        onChange={e => setEditData({...editData, ram: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium">{asset.ram || "-"}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Storage</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.storage} 
                        onChange={e => setEditData({...editData, storage: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium">{asset.storage || "-"}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Hard Disk</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.hard_disk} 
                        onChange={e => setEditData({...editData, hard_disk: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium">{asset.hard_disk || "-"}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">OS</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.install_os} 
                        onChange={e => setEditData({...editData, install_os: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium">{asset.install_os || "-"}</p>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Network & Identifiers */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-3">NETWORK & IDENTIFIERS</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">WiFi MAC Address</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.wifi_mac_address} 
                        onChange={e => setEditData({...editData, wifi_mac_address: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium font-mono">{asset.wifi_mac_address || "-"}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">IMEI 1</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.imei_1} 
                        onChange={e => setEditData({...editData, imei_1: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium font-mono">{asset.imei_1 || "-"}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">IMEI 2</Label>
                    {isEditing ? (
                      <Input 
                        value={editData.imei_2} 
                        onChange={e => setEditData({...editData, imei_2: e.target.value})}
                      />
                    ) : (
                      <p className="text-sm font-medium font-mono">{asset.imei_2 || "-"}</p>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Notes */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-3">NOTES</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Description</Label>
                    {isEditing ? (
                      <Textarea 
                        value={editData.description} 
                        onChange={e => setEditData({...editData, description: e.target.value})}
                        rows={3}
                      />
                    ) : (
                      <p className="text-sm">{asset.description || "-"}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Known Issues</Label>
                    {isEditing ? (
                      <Textarea 
                        value={editData.known_issues} 
                        onChange={e => setEditData({...editData, known_issues: e.target.value})}
                        rows={3}
                      />
                    ) : (
                      <p className="text-sm">{asset.known_issues || "-"}</p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reservations Tab */}
        <TabsContent value="reservations">
          <Card>
            <CardHeader>
              <CardTitle>Reservations</CardTitle>
            </CardHeader>
            <CardContent>
              {reservations && reservations.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reserved By</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reservations.map((reservation) => {
                      const reservedBy = employees?.find(e => e.id === reservation.reserved_by);
                      return (
                        <TableRow key={reservation.id}>
                          <TableCell>
                            {reservedBy 
                              ? `${reservedBy.first_name} ${reservedBy.last_name}` 
                              : "Unknown"}
                          </TableCell>
                          <TableCell>{format(new Date(reservation.start_date), "MMM d, yyyy")}</TableCell>
                          <TableCell>{format(new Date(reservation.end_date), "MMM d, yyyy")}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{reservation.status}</Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{reservation.notes || "-"}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Calendar className="h-12 w-12 mb-4" />
                  <p>No reservations found</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Services Tab */}
        <TabsContent value="services">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Service History</CardTitle>
              <Button size="sm" onClick={() => setShowService(true)}>
                <Wrench className="h-4 w-4 mr-2" />
                Add Service
              </Button>
            </CardHeader>
            <CardContent>
              {services && services.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Cost</TableHead>
                      <TableHead>Performed By</TableHead>
                      <TableHead>Next Service</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {services.map((service) => (
                      <TableRow key={service.id}>
                        <TableCell>
                          <Badge variant="outline">{service.service_type.replace("_", " ")}</Badge>
                        </TableCell>
                        <TableCell>{format(new Date(service.service_date), "MMM d, yyyy")}</TableCell>
                        <TableCell>{service.description || "-"}</TableCell>
                        <TableCell>{service.cost ? `$${service.cost}` : "-"}</TableCell>
                        <TableCell>{service.performed_by || "-"}</TableCell>
                        <TableCell>
                          {service.next_service_date 
                            ? format(new Date(service.next_service_date), "MMM d, yyyy") 
                            : "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Wrench className="h-12 w-12 mb-4" />
                  <p>No service records found</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Events/Activity Log Tab */}
        <TabsContent value="events">
          <Card>
            <CardHeader>
              <CardTitle>Activity Log</CardTitle>
            </CardHeader>
            <CardContent>
              {events && events.length > 0 ? (
                <div className="space-y-4">
                  {events.map((event) => {
                    const performer = employees?.find(e => e.id === event.performed_by);
                    return (
                      <div key={event.id} className="flex items-start gap-4 p-3 rounded-lg bg-muted/50">
                        <div className="mt-1">{getEventIcon(event.event_type)}</div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium capitalize">
                              {event.event_type.replace("_", " ")}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(event.created_at), "MMM d, yyyy 'at' h:mm a")}
                            </span>
                          </div>
                          {event.notes && (
                            <p className="text-sm text-muted-foreground mt-1">{event.notes}</p>
                          )}
                          {performer && (
                            <p className="text-xs text-muted-foreground mt-1">
                              by {performer.first_name} {performer.last_name}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <History className="h-12 w-12 mb-4" />
                  <p>No activity recorded</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <CheckoutModal
        open={showCheckout}
        onOpenChange={setShowCheckout}
        asset={asset}
        onSubmit={handleCheckout}
        isLoading={checkoutAsset.isPending}
      />
      
      <CheckinModal
        open={showCheckin}
        onOpenChange={setShowCheckin}
        asset={asset}
        onSubmit={handleCheckin}
        isLoading={checkinAsset.isPending}
      />
      
      <ServiceModal
        open={showService}
        onOpenChange={setShowService}
        asset={asset}
        onSubmit={handleAddService}
        isLoading={createService.isPending}
      />
    </div>
  );
}
