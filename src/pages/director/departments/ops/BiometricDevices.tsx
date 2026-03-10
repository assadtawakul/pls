import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Wifi, WifiOff, AlertCircle, RefreshCw, Trash2, Edit, TestTube, Server } from "lucide-react";
import { useBiometricDevices, BiometricDevice } from "@/hooks/useBiometricDevices";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { format } from "date-fns";

export default function BiometricDevices() {
  const { organization } = useUserOrganization();
  const { devices, isLoading, createDevice, updateDevice, deleteDevice, testConnection, syncDevice } = useBiometricDevices();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<BiometricDevice | null>(null);
  const [formData, setFormData] = useState<{
    device_name: string;
    device_brand: string;
    ip_address: string;
    port: number;
    serial_number: string;
    connection_mode: "direct_lan" | "middleware";
    is_active: boolean;
  }>({
    device_name: "",
    device_brand: "ZKTeco",
    ip_address: "",
    port: 4370,
    serial_number: "",
    connection_mode: "direct_lan",
    is_active: true,
  });

  const resetForm = () => {
    setFormData({
      device_name: "",
      device_brand: "ZKTeco",
      ip_address: "",
      port: 4370,
      serial_number: "",
      connection_mode: "direct_lan",
      is_active: true,
    });
    setEditingDevice(null);
  };

  const handleSubmit = async () => {
    if (!organization?.id) return;

    if (editingDevice) {
      await updateDevice.mutateAsync({
        id: editingDevice.id,
        ...formData,
      });
    } else {
      await createDevice.mutateAsync({
        ...formData,
        organization_id: organization.id,
      });
    }
    setIsAddDialogOpen(false);
    resetForm();
  };

  const handleEdit = (device: BiometricDevice) => {
    setEditingDevice(device);
    setFormData({
      device_name: device.device_name,
      device_brand: device.device_brand,
      ip_address: device.ip_address,
      port: device.port,
      serial_number: device.serial_number || "",
      connection_mode: device.connection_mode,
      is_active: device.is_active,
    });
    setIsAddDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this device?")) {
      await deleteDevice.mutateAsync(id);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "connected":
        return <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/20"><Wifi className="h-3 w-3 mr-1" /> Connected</Badge>;
      case "disconnected":
        return <Badge variant="secondary"><WifiOff className="h-3 w-3 mr-1" /> Disconnected</Badge>;
      case "error":
        return <Badge variant="destructive"><AlertCircle className="h-3 w-3 mr-1" /> Error</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Biometric Devices</h1>
          <p className="text-muted-foreground">Manage ZKTeco and other biometric attendance devices</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={(open) => { setIsAddDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Add Device</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingDevice ? "Edit Device" : "Add Biometric Device"}</DialogTitle>
              <DialogDescription>Configure a biometric attendance device connection</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="device_name">Device Name</Label>
                <Input
                  id="device_name"
                  placeholder="e.g., Main Entrance ZKTeco"
                  value={formData.device_name}
                  onChange={(e) => setFormData({ ...formData, device_name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="device_brand">Device Brand</Label>
                  <Select value={formData.device_brand} onValueChange={(v) => setFormData({ ...formData, device_brand: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ZKTeco">ZKTeco</SelectItem>
                      <SelectItem value="Suprema">Suprema</SelectItem>
                      <SelectItem value="Hikvision">Hikvision</SelectItem>
                      <SelectItem value="Generic">Generic TCP/IP</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="connection_mode">Connection Mode</Label>
                  <Select value={formData.connection_mode} onValueChange={(v: "direct_lan" | "middleware") => setFormData({ ...formData, connection_mode: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="direct_lan">Direct LAN</SelectItem>
                      <SelectItem value="middleware">Middleware</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="ip_address">IP Address</Label>
                  <Input
                    id="ip_address"
                    placeholder="192.168.1.100"
                    value={formData.ip_address}
                    onChange={(e) => setFormData({ ...formData, ip_address: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="port">Port</Label>
                  <Input
                    id="port"
                    type="number"
                    placeholder="4370"
                    value={formData.port}
                    onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) || 4370 })}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="serial_number">Serial Number (Optional)</Label>
                <Input
                  id="serial_number"
                  placeholder="Device serial number"
                  value={formData.serial_number}
                  onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setIsAddDialogOpen(false); resetForm(); }}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createDevice.isPending || updateDevice.isPending}>
                {editingDevice ? "Update" : "Add"} Device
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5" />
            Registered Devices
          </CardTitle>
          <CardDescription>All biometric devices connected to your organization</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading devices...</div>
          ) : !devices?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <Server className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>No biometric devices configured yet</p>
              <p className="text-sm">Add your first ZKTeco device to start syncing attendance</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Device Name</TableHead>
                  <TableHead>Brand</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Port</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Connected</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {devices.map((device) => (
                  <TableRow key={device.id}>
                    <TableCell className="font-medium">{device.device_name}</TableCell>
                    <TableCell>{device.device_brand}</TableCell>
                    <TableCell className="font-mono text-sm">{device.ip_address}</TableCell>
                    <TableCell>{device.port}</TableCell>
                    <TableCell>{getStatusBadge(device.status)}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {device.last_connected_at ? format(new Date(device.last_connected_at), "MMM d, h:mm a") : "Never"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => testConnection.mutate(device.id)}
                          disabled={testConnection.isPending}
                          title="Test Connection"
                        >
                          <TestTube className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => syncDevice.mutate({ deviceId: device.id })}
                          disabled={syncDevice.isPending}
                          title="Sync Now"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(device)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(device.id)} className="text-destructive hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
