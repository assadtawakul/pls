import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { Activity, ChevronDown, ChevronRight, RefreshCw } from "lucide-react";
import { useDeviceSyncLogs, DeviceSyncLog } from "@/hooks/useDeviceSyncLogs";
import { format } from "date-fns";

function StatusBadge({ log }: { log: DeviceSyncLog }) {
  if (log.entries_skipped === 0 && log.entries_processed > 0) {
    return <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/20">Success</Badge>;
  }
  if (log.entries_processed > 0 && log.entries_skipped > 0) {
    return <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/20">Partial</Badge>;
  }
  if (log.entries_processed === 0 && log.entries_received > 0) {
    return <Badge variant="destructive">All Skipped</Badge>;
  }
  return <Badge variant="outline">Empty</Badge>;
}

function LogDetailRow({ log }: { log: DeviceSyncLog }) {
  const [open, setOpen] = useState(false);
  const results = log.response_payload?.results as any[] | undefined;

  return (
    <>
      <TableRow className="cursor-pointer hover:bg-muted/50" onClick={() => setOpen(!open)}>
        <TableCell className="w-[180px]">
          <div className="flex items-center gap-1">
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            <span className="text-sm text-muted-foreground">
              {format(new Date(log.created_at), "MMM d, h:mm:ss a")}
            </span>
          </div>
        </TableCell>
        <TableCell className="w-[120px] font-mono text-sm">{log.device_identifier || "—"}</TableCell>
        <TableCell className="w-[90px] text-center">{log.entries_received}</TableCell>
        <TableCell className="w-[90px] text-center font-medium text-emerald-600">{log.entries_processed}</TableCell>
        <TableCell className="w-[90px] text-center font-medium text-amber-600">{log.entries_skipped}</TableCell>
        <TableCell className="w-[100px]"><StatusBadge log={log} /></TableCell>
        <TableCell className="text-muted-foreground text-sm">{log.ip_address || "—"}</TableCell>
      </TableRow>
      {open && (
        results && results.length > 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="bg-muted/30 p-0">
              <div className="p-4 max-h-64 overflow-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-1 px-2 font-medium">User ID</th>
                      <th className="text-left py-1 px-2 font-medium">Timestamp</th>
                      <th className="text-left py-1 px-2 font-medium">Type</th>
                      <th className="text-left py-1 px-2 font-medium">Status</th>
                      <th className="text-left py-1 px-2 font-medium">Action</th>
                      <th className="text-left py-1 px-2 font-medium">Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r: any, i: number) => (
                      <tr key={i} className="border-b border-border/30">
                        <td className="py-1 px-2 font-mono">{r.userId}</td>
                        <td className="py-1 px-2">{r.timestamp}</td>
                        <td className="py-1 px-2">{r.type === 1 ? "Check-in" : r.type === 2 ? "Check-out" : r.type}</td>
                        <td className="py-1 px-2">
                          <Badge variant={r.status === "success" ? "default" : "secondary"} className="text-[10px] px-1.5 py-0">
                            {r.status}
                          </Badge>
                        </td>
                        <td className="py-1 px-2 font-mono text-muted-foreground">{r.action}</td>
                        <td className="py-1 px-2 text-muted-foreground">{r.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </TableCell>
          </TableRow>
        ) : (
          <TableRow>
            <TableCell colSpan={7} className="bg-muted/30 text-center text-sm text-muted-foreground py-4">
              No detailed results available
            </TableCell>
          </TableRow>
        )
      )}
    </>
  );
}

export default function DeviceSyncLogs() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(false);
  const { logs, isLoading, refetch } = useDeviceSyncLogs(dateFrom || undefined, dateTo || undefined);

  // Auto-refresh every 10 seconds
  useState(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => refetch(), 10000);
    return () => clearInterval(interval);
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Device Sync Logs</h1>
          <p className="text-muted-foreground">View all inbound attendance sync requests from Device Utility</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Label htmlFor="auto-refresh" className="text-sm">Auto-refresh</Label>
            <Switch id="auto-refresh" checked={autoRefresh} onCheckedChange={setAutoRefresh} />
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" /> Refresh
          </Button>
        </div>
      </div>

      <div className="flex items-end gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="date-from" className="text-xs">From</Label>
          <Input id="date-from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-40" />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="date-to" className="text-xs">To</Label>
          <Input id="date-to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-40" />
        </div>
        {(dateFrom || dateTo) && (
          <Button variant="ghost" size="sm" onClick={() => { setDateFrom(""); setDateTo(""); }}>
            Clear
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Sync Requests
          </CardTitle>
          <CardDescription>Click a row to expand and see per-entry results</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : !logs?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <Activity className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>No sync logs yet</p>
              <p className="text-sm">Logs will appear here when Device Utility sends attendance data</p>
            </div>
          ) : (
            <Table className="table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">Timestamp</TableHead>
                  <TableHead className="w-[120px]">Device ID</TableHead>
                  <TableHead className="w-[90px] text-center">Received</TableHead>
                  <TableHead className="w-[90px] text-center">Processed</TableHead>
                  <TableHead className="w-[90px] text-center">Skipped</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                  <TableHead>IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <LogDetailRow key={log.id} log={log} />
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
