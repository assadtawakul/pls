import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, Clock, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
interface MissedRecord {
  id: string;
  date: string;
  check_in: string;
  checkoutTime: string;
}

export function MissedCheckoutModal() {
  const { employee } = useCurrentEmployee();
  const { organization } = useUserOrganization();
  const { toast } = useToast();
  const orgId = organization?.id;
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [records, setRecords] = useState<MissedRecord[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const todayStr = new Date().toISOString().split("T")[0];

  const { data: missedCheckouts } = useQuery({
    queryKey: ["missed-checkouts", employee?.id],
    queryFn: async () => {
      if (!employee?.id) return [];

      const { data, error } = await supabase
        .from("attendance")
        .select("id, date, check_in, check_out, status")
        .eq("employee_id", employee.id)
        .not("check_in", "is", null)
        .lt("date", todayStr)
        .order("date", { ascending: false })
        .limit(200);

      if (error) throw error;
      // Group by date — only flag dates where NO round has a checkout
      const byDate = new Map<string, { id: string; date: string; check_in: string; hasCheckout: boolean; status: string | null }>();
      for (const row of data || []) {
        const existing = byDate.get(row.date);
        if (!existing) {
          byDate.set(row.date, { id: row.id, date: row.date, check_in: row.check_in!, hasCheckout: !!row.check_out, status: row.status });
        } else {
          if (row.check_out) existing.hasCheckout = true;
          if (row.check_in && row.check_in < existing.check_in) existing.check_in = row.check_in;
        }
      }
      return Array.from(byDate.values())
        .filter(d => !d.hasCheckout)
        .map(d => ({ id: d.id, date: d.date, check_in: d.check_in, check_out: null, status: d.status }));
    },
    enabled: !!employee?.id,
  });

  useEffect(() => {
    if (missedCheckouts && missedCheckouts.length > 0) {
      setRecords(
        missedCheckouts.map((r) => ({
          id: r.id,
          date: r.date,
          check_in: r.check_in!,
          checkoutTime: "18:00",
        }))
      );
      setOpen(true);
    }
  }, [missedCheckouts]);

  const handleTimeChange = (id: string, time: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, checkoutTime: time } : r))
    );
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      for (const record of records) {
        const checkoutDate = new Date(`${record.date}T${record.checkoutTime}:00`);
        const checkInDate = new Date(record.check_in);

        if (checkoutDate <= checkInDate) {
          toast({
            title: "Invalid Time",
            description: `Checkout time for ${format(new Date(record.date), "MMM d")} must be after check-in (${format(checkInDate, "h:mm a")})`,
            variant: "destructive",
          });
          setSubmitting(false);
          return;
        }

        const { error } = await supabase
          .from("attendance")
          .update({
            check_out: checkoutDate.toISOString(),
            status: "checked_out",
          })
          .eq("id", record.id);

        if (error) throw error;
      }

      // Persist forgot_checkout tags so they remain even after resolution
      if (orgId && employee?.id) {
        const tagInserts = records.map((record) => ({
          organization_id: orgId,
          employee_id: employee.id,
          tag_type: "forgot_checkout" as const,
          tag_date: record.date,
          notes: "Auto-tagged: missed checkout resolved by employee",
        }));
        const { error: tagError } = await supabase
          .from("employee_daily_tags")
          .upsert(tagInserts, { onConflict: "employee_id,tag_date,tag_type" });
        if (tagError) console.error("Failed to persist forgot_checkout tags:", tagError);
      }

      toast({ title: "Updated", description: "Missed checkouts have been resolved." });
      queryClient.invalidateQueries({ queryKey: ["missed-checkouts"] });
      queryClient.invalidateQueries({ queryKey: ["employee-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
      queryClient.invalidateQueries({ queryKey: ["employee-own-tags"] });
      queryClient.invalidateQueries({ queryKey: ["home-tag-stored"] });
      queryClient.invalidateQueries({ queryKey: ["adherence-stored-tags"] });
      setOpen(false);
    } catch (error) {
      toast({ title: "Error", description: "Failed to update checkout times.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (!records.length) return null;

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-destructive" />
            Missed Checkout
          </DialogTitle>
          <DialogDescription>
            You forgot to check out on the following day(s). Please provide your checkout times.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 max-h-[400px] overflow-y-auto">
          {records.map((record) => {
            const checkInDate = new Date(record.check_in);
            return (
              <div key={record.id} className="p-3 rounded-lg border bg-muted/30 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sm">
                    {format(new Date(record.date), "EEEE, MMM d, yyyy")}
                  </p>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    In: {format(checkInDate, "h:mm a")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-xs whitespace-nowrap">Checkout Time</Label>
                  <Input
                    type="time"
                    value={record.checkoutTime}
                    onChange={(e) => handleTimeChange(record.id, e.target.value)}
                    className="w-auto"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <DialogFooter>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
            Update Checkout Times
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
