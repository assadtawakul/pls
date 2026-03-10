import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, KeyRound, Copy, Check, Trash2, AlertTriangle } from "lucide-react";
import { useDeviceApiKeys } from "@/hooks/useDeviceApiKeys";
import { format } from "date-fns";

export default function DeviceApiKeys() {
  const { keys, isLoading, generateKey, toggleActive, deleteKey } = useDeviceApiKeys();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deviceName, setDeviceName] = useState("");
  const [deviceIdentifier, setDeviceIdentifier] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!deviceName.trim()) return;
    try {
      const key = await generateKey.mutateAsync({
        deviceName: deviceName.trim(),
        deviceIdentifier: deviceIdentifier.trim(),
      });
      setGeneratedKey(key);
    } catch {
      // Error handled by hook
    }
  };

  const handleCopy = async () => {
    if (!generatedKey) return;
    await navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const closeCreateDialog = () => {
    setIsCreateOpen(false);
    setDeviceName("");
    setDeviceIdentifier("");
    setGeneratedKey(null);
    setCopied(false);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Device API Keys</h1>
          <p className="text-muted-foreground">Manage API keys for Device Utility attendance sync</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={(open) => { if (!open) closeCreateDialog(); else setIsCreateOpen(true); }}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-2" /> Generate New Key</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{generatedKey ? "API Key Generated" : "Generate API Key"}</DialogTitle>
              <DialogDescription>
                {generatedKey
                  ? "Copy this key now. It will not be shown again."
                  : "Create a new API key for a device to push attendance data."}
              </DialogDescription>
            </DialogHeader>

            {generatedKey ? (
              <div className="space-y-4 py-4">
                <div className="flex items-center gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  <p className="text-sm text-amber-700 dark:text-amber-400">
                    This key will not be shown again. Copy it now and store it securely.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Input value={generatedKey} readOnly className="font-mono text-sm" />
                  <Button variant="outline" size="icon" onClick={handleCopy}>
                    {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="device_name">Device Name *</Label>
                  <Input
                    id="device_name"
                    placeholder="e.g., Main Entrance Scanner"
                    value={deviceName}
                    onChange={(e) => setDeviceName(e.target.value)}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="device_identifier">Device Identifier</Label>
                  <Input
                    id="device_identifier"
                    placeholder="e.g., SCANNER-01 (maps to deviceId in requests)"
                    value={deviceIdentifier}
                    onChange={(e) => setDeviceIdentifier(e.target.value)}
                  />
                </div>
              </div>
            )}

            <DialogFooter>
              {generatedKey ? (
                <Button onClick={closeCreateDialog}>Done</Button>
              ) : (
                <>
                  <Button variant="outline" onClick={closeCreateDialog}>Cancel</Button>
                  <Button onClick={handleCreate} disabled={generateKey.isPending || !deviceName.trim()}>
                    {generateKey.isPending ? "Generating..." : "Generate Key"}
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            API Keys
          </CardTitle>
          <CardDescription>Keys used by Device Utility to push attendance data via the sync API</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : !keys?.length ? (
            <div className="text-center py-12 text-muted-foreground">
              <KeyRound className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p>No API keys generated yet</p>
              <p className="text-sm">Generate your first key to enable Device Utility sync</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Key Prefix</TableHead>
                  <TableHead>Device Name</TableHead>
                  <TableHead>Device ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Used</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {keys.map((key) => (
                  <TableRow key={key.id}>
                    <TableCell className="font-mono text-sm">{key.key_prefix}...</TableCell>
                    <TableCell className="font-medium">{key.device_name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{key.device_identifier || "—"}</TableCell>
                    <TableCell>
                      {key.is_active ? (
                        <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/20">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Revoked</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {key.last_used_at ? format(new Date(key.last_used_at), "MMM d, h:mm a") : "Never"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(key.created_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Switch
                          checked={key.is_active}
                          onCheckedChange={(checked) => toggleActive.mutate({ id: key.id, is_active: checked })}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteId(key.id)}
                          className="text-destructive hover:text-destructive"
                        >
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

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete API Key?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this API key. Any device using this key will no longer be able to sync attendance data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { if (deleteId) { deleteKey.mutate(deleteId); setDeleteId(null); } }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
