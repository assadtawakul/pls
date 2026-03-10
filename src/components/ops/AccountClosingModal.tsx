import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Loader2, AlertCircle } from "lucide-react";
import { useAccountClosingChecklist } from "@/hooks/useAccountClosingChecklist";
import { useAccountClosing } from "@/hooks/useAccountClosing";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface AccountClosingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: {
    id: string;
    first_name: string;
    last_name: string;
    exit_date?: string | null;
  } | null;
  onSuccess?: () => void;
}

export function AccountClosingModal({
  open,
  onOpenChange,
  employee,
  onSuccess,
}: AccountClosingModalProps) {
  const { items, isLoading: checklistLoading, createItem, seedDefaultItems } = useAccountClosingChecklist();
  const { getClosingForEmployee, approveClosing } = useAccountClosing();
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [newItemName, setNewItemName] = useState("");
  const [isAddingItem, setIsAddingItem] = useState(false);

  // Seed default items on mount if none exist
  useEffect(() => {
    if (open && items.length === 0 && !checklistLoading) {
      seedDefaultItems.mutate();
    }
  }, [open, items.length, checklistLoading]);

  // Load existing checklist state if employee has a closing record
  useEffect(() => {
    if (employee && open) {
      const existing = getClosingForEmployee(employee.id);
      if (existing && existing.checklist) {
        const checked: Record<string, boolean> = {};
        existing.checklist.forEach((item) => {
          checked[item.item_id] = item.checked;
        });
        setCheckedItems(checked);
      } else {
        setCheckedItems({});
      }
    }
  }, [employee, open]);

  const handleToggleItem = (itemId: string, checked: boolean) => {
    setCheckedItems((prev) => ({ ...prev, [itemId]: checked }));
  };

  const handleAddItem = async () => {
    if (!newItemName.trim()) return;
    setIsAddingItem(true);
    try {
      await createItem.mutateAsync(newItemName.trim());
      setNewItemName("");
    } finally {
      setIsAddingItem(false);
    }
  };

  const allItemsChecked = items.length > 0 && items.every((item) => checkedItems[item.id]);

  const handleApprove = async () => {
    if (!employee) return;

    const checklist = items.map((item) => ({
      item_id: item.id,
      name: item.name,
      checked: !!checkedItems[item.id],
    }));

    await approveClosing.mutateAsync({
      employeeId: employee.id,
      checklist,
    });

    onOpenChange(false);
    onSuccess?.();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Account Closing Checklist</DialogTitle>
          <DialogDescription>
            Complete all items before approving account closure for{" "}
            <strong>{employee?.first_name} {employee?.last_name}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {checklistLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : items.length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No checklist items configured. Add items below to continue.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <Checkbox
                    id={item.id}
                    checked={!!checkedItems[item.id]}
                    onCheckedChange={(checked) => handleToggleItem(item.id, !!checked)}
                  />
                  <Label htmlFor={item.id} className="cursor-pointer flex-1">
                    {item.name}
                  </Label>
                </div>
              ))}
            </div>
          )}

        {/* Add new item */}
          <div className="pt-4 border-t">
            <Label className="text-sm text-muted-foreground">Add new checklist item</Label>
            <div className="flex gap-2 mt-2">
              <select
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                className="flex h-10 w-full rounded-lg border-0 bg-muted/40 px-3 py-2 text-sm ring-1 ring-border/50 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              >
                <option value="">Select item to add...</option>
                {[
                  "Slack account closed",
                  "GitHub access revoked",
                  "Email forwarding set",
                  "Equipment returned",
                  "Jira access revoked",
                  "VPN access revoked",
                  "Badge/key card returned",
                  "Google Workspace deactivated",
                  "Bitbucket access revoked",
                  "Exit interview completed",
                  "Final payroll processed",
                  "Company assets collected",
                ].filter(item => !items.some(i => i.name === item)).map(item => (
                  <option key={item} value={item}>{item}</option>
                ))}
                <option value="__other__">Other (custom)</option>
              </select>
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  if (newItemName === "__other__") {
                    const custom = prompt("Enter custom checklist item:");
                    if (custom?.trim()) {
                      setNewItemName(custom.trim());
                      handleAddItem();
                    }
                    setNewItemName("");
                  } else {
                    handleAddItem();
                  }
                }}
                disabled={!newItemName || newItemName === "__other__" || isAddingItem}
              >
                {isAddingItem ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleApprove}
            disabled={!allItemsChecked || approveClosing.isPending}
          >
            {approveClosing.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : null}
            Approve Closing
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
