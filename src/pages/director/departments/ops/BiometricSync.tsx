import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RefreshCw, Settings2, Clock, CheckCircle, XCircle, AlertTriangle, Calendar, Activity } from "lucide-react";
import { useBiometricDevices, useBiometricSyncSettings, useBiometricSyncLogs } from "@/hooks/useBiometricDevices";
import { format, subDays } from "date-fns";

export default function BiometricSync() {
  const { devices, syncAll } = useBiometricDevices();
  const { settings, updateSettings } = useBiometricSyncSettings();
  const { logs, isLoading: logsLoading } = useBiometricSyncLogs();
  
  const [syncDateRange, setSyncDateRange] = useState({
    startDate: format(subDays(new Date(), 7), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
  });

  const handleSyncAll = () => {
    syncAll.mutate({
      startDate: syncDateRange.startDate,
      endDate: syncDateRange.endDate,
    });
  };

  const handleUpdateSettings = (updates: Partial<typeof settings>) => {
    updateSettings.mutate(updates as any);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "success":
        return <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/20"><CheckCircle className="h-3 w-3 mr-1" /> Success</Badge>;
      case "partial":
        return <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/20"><AlertTriangle className="h-3 w-3 mr-1" /> Partial</Badge>;
      case "failed":
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" /> Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const activeDevices = devices?.filter(d => d.is_active && d.status === "connected").length || 0;
  const totalDevices = devices?.length || 0;

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Biometric Sync</h1>
          <p className="text-muted-foreground">Configure automatic attendance synchronization from ZKTeco devices</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Devices</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeDevices} / {totalDevices}</div>
            <p className="text-xs text-muted-foreground">Connected and ready to sync</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Auto Sync</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{settings?.auto_sync_enabled ? "Enabled" : "Disabled"}</div>
            <p className="text-xs text-muted-foreground">
              {settings?.sync_frequency_minutes ? `Every ${settings.sync_frequency_minutes} minutes` : "Not configured"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Last Sync</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {settings?.last_sync_at ? format(new Date(settings.last_sync_at), "h:mm a") : "Never"}
            </div>
            <p className="text-xs text-muted-foreground">
              {settings?.last_sync_at ? format(new Date(settings.last_sync_at), "MMM d, yyyy") : "No sync performed yet"}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Sync Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings2 className="h-5 w-5" />
              Sync Settings
            </CardTitle>
            <CardDescription>Configure automatic synchronization schedule</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Auto Sync</Label>
                <p className="text-sm text-muted-foreground">Automatically sync attendance at regular intervals</p>
              </div>
              <Switch
                checked={settings?.auto_sync_enabled || false}
                onCheckedChange={(checked) => handleUpdateSettings({ auto_sync_enabled: checked })}
              />
            </div>
            <div className="space-y-2">
              <Label>Sync Frequency</Label>
              <Select
                value={String(settings?.sync_frequency_minutes || 30)}
                onValueChange={(v) => handleUpdateSettings({ sync_frequency_minutes: parseInt(v) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">Every 5 minutes</SelectItem>
                  <SelectItem value="10">Every 10 minutes</SelectItem>
                  <SelectItem value="15">Every 15 minutes</SelectItem>
                  <SelectItem value="30">Every 30 minutes</SelectItem>
                  <SelectItem value="60">Every hour</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Manual Sync */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              Manual Sync
            </CardTitle>
            <CardDescription>Manually fetch attendance logs from all devices</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={syncDateRange.startDate}
                  onChange={(e) => setSyncDateRange({ ...syncDateRange, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={syncDateRange.endDate}
                  onChange={(e) => setSyncDateRange({ ...syncDateRange, endDate: e.target.value })}
                />
              </div>
            </div>
            <Button className="w-full" onClick={handleSyncAll} disabled={syncAll.isPending || activeDevices === 0}>
              <RefreshCw className={`h-4 w-4 mr-2 ${syncAll.isPending ? "animate-spin" : ""}`} />
              {syncAll.isPending ? "Syncing..." : "Sync All Devices"}
            </Button>
            {activeDevices === 0 && (
              <p className="text-sm text-amber-600 text-center">No active devices available for sync</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sync Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Sync History
          </CardTitle>
          <CardDescription>Recent synchronization attempts and their results</CardDescription>
        </CardHeader>
        <CardContent>
          {logsLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading logs...</div>
          ) : !logs?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>No sync history yet</p>
              <p className="text-sm">Sync logs will appear here after running a sync</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Device</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Date Range</TableHead>
                  <TableHead>Records</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead>Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => {
                  const duration = log.sync_ended_at
                    ? Math.round((new Date(log.sync_ended_at).getTime() - new Date(log.sync_started_at).getTime()) / 1000)
                    : null;
                  return (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium">{log.device_name || "All Devices"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">{log.sync_type}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {log.date_range_start && log.date_range_end
                          ? `${format(new Date(log.date_range_start), "MMM d")} - ${format(new Date(log.date_range_end), "MMM d")}`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <span className="text-emerald-600">{log.records_processed}</span>
                        {log.records_failed > 0 && (
                          <span className="text-destructive"> / {log.records_failed} failed</span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(log.status)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(log.sync_started_at), "MMM d, h:mm a")}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {duration !== null ? `${duration}s` : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
