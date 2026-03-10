import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { AlertTriangle, Clock, FileText, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getPanelBasePath } from "@/lib/utils";

interface MissedCheckout {
  id: string;
  date: string;
  check_in: string;
}

export function MissedActionBanner() {
  const location = useLocation();
  const submitReportBasePath = `${getPanelBasePath(location.pathname)}/submit-report`;
  const { employee } = useCurrentEmployee();
  const { organization } = useUserOrganization();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const todayStr = new Date().toISOString().split("T")[0];

  const [expandedCheckout, setExpandedCheckout] = useState<string | null>(null);
  const [checkoutTimes, setCheckoutTimes] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // Query missed checkouts (check_in exists, check_out missing, past dates)
  const { data: missedCheckouts = [] } = useQuery({
    queryKey: ["missed-checkouts-banner", employee?.id],
    queryFn: async () => {
      if (!employee?.id) return [];
      const { data, error } = await supabase
        .from("attendance")
        .select("id, date, check_in, check_out")
        .eq("employee_id", employee.id)
        .not("check_in", "is", null)
        .lt("date", todayStr)
        .order("date", { ascending: false })
        .limit(200);
      if (error) throw error;
      // Group by date, only flag dates where NO round has a checkout
      const byDate = new Map<string, { id: string; date: string; check_in: string; hasCheckout: boolean }>();
      for (const row of data || []) {
        const existing = byDate.get(row.date);
        if (!existing) {
          byDate.set(row.date, { id: row.id, date: row.date, check_in: row.check_in!, hasCheckout: !!row.check_out });
        } else {
          if (row.check_out) existing.hasCheckout = true;
          // Keep earliest check_in
          if (row.check_in && row.check_in < existing.check_in) existing.check_in = row.check_in;
        }
      }
      return Array.from(byDate.values())
        .filter(d => !d.hasCheckout)
        .map(d => ({ id: d.id, date: d.date, check_in: d.check_in })) as MissedCheckout[];
    },
    enabled: !!employee?.id,
  });

  // Query missed reports (attendance exists but no daily_report for that date)
  const { data: missedReports = [] } = useQuery({
    queryKey: ["missed-reports-banner", employee?.id],
    queryFn: async () => {
      if (!employee?.id || !organization?.id) return [];

      // Get all past attendance dates
      const { data: attendanceDates, error: attError } = await supabase
        .from("attendance")
        .select("date")
        .eq("employee_id", employee.id)
        .not("check_in", "is", null)
        .lt("date", todayStr)
        .order("date", { ascending: false })
        .limit(30);

      if (attError || !attendanceDates?.length) return [];

      // Get all daily reports for those dates
      const dates = [...new Set(attendanceDates.map((a) => a.date))];
      const { data: reports, error: repError } = await supabase
        .from("daily_reports")
        .select("report_date")
        .eq("employee_id", employee.id)
        .in("report_date", dates);

      if (repError) return [];

      const reportedDates = new Set((reports || []).map((r) => r.report_date));
      return dates.filter((d) => !reportedDates.has(d));
    },
    enabled: !!employee?.id && !!organization?.id,
  });

  const handleSubmitCheckout = async (record: MissedCheckout) => {
    const time = checkoutTimes[record.id] || "18:00";
    const checkoutDate = new Date(`${record.date}T${time}:00`);
    const checkInDate = new Date(record.check_in);

    if (isNaN(checkoutDate.getTime()) || isNaN(checkInDate.getTime()) || checkoutDate <= checkInDate) {
      toast({
        title: "Invalid Time",
        description: `Checkout time must be after check-in (${!isNaN(checkInDate.getTime()) ? format(checkInDate, "h:mm a") : "unknown"})`,
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from("attendance")
        .update({ check_out: checkoutDate.toISOString(), status: "checked_out" })
        .eq("id", record.id);
      if (error) throw error;

      // Persist forgot_checkout tag so it remains even after resolution
      if (organization?.id && employee?.id) {
        const { error: tagError } = await supabase
          .from("employee_daily_tags")
          .upsert(
            {
              organization_id: organization.id,
              employee_id: employee.id,
              tag_type: "forgot_checkout",
              tag_date: record.date,
              notes: "Auto-tagged: missed checkout resolved by employee",
            },
            { onConflict: "employee_id,tag_date,tag_type" }
          );
        if (tagError) console.error("Failed to persist forgot_checkout tag:", tagError);
      }

      toast({ title: "Updated", description: `Checkout for ${format(new Date(record.date), "MMM d")} saved.` });
      queryClient.invalidateQueries({ queryKey: ["missed-checkouts-banner"] });
      queryClient.invalidateQueries({ queryKey: ["missed-checkouts"] });
      queryClient.invalidateQueries({ queryKey: ["employee-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
      queryClient.invalidateQueries({ queryKey: ["employee-own-tags"] });
      queryClient.invalidateQueries({ queryKey: ["home-tag-stored"] });
      queryClient.invalidateQueries({ queryKey: ["adherence-stored-tags"] });
      setExpandedCheckout(null);
    } catch {
      toast({ title: "Error", description: "Failed to update checkout time.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (missedCheckouts.length === 0 && missedReports.length === 0) return null;

  return (
    <div className="space-y-2 px-6 pt-4">
      {/* Missed Checkout Banners */}
      {missedCheckouts.map((record) => {
        const dateObj = new Date(record.date + "T00:00:00");
        const checkInObj = new Date(record.check_in);
        const isValidDate = !isNaN(dateObj.getTime());
        const isValidCheckIn = !isNaN(checkInObj.getTime());
        return (
        <div
          key={`checkout-${record.id}`}
          className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                <strong>Missed checkout</strong> on {isValidDate ? format(dateObj, "EEEE, MMM d") : record.date} (checked in at{" "}
                {isValidCheckIn ? format(checkInObj, "h:mm a") : "unknown"})
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() =>
                setExpandedCheckout(expandedCheckout === record.id ? null : record.id)
              }
            >
              <Clock className="h-3 w-3 mr-1" />
              {expandedCheckout === record.id ? "Cancel" : "Fix Now"}
            </Button>
          </div>

          {expandedCheckout === record.id && (
            <div className="flex items-end gap-3 mt-3 pt-3 border-t border-destructive/20">
              <div className="space-y-1">
                <Label className="text-xs">Checkout Time</Label>
                <Input
                  type="time"
                  value={checkoutTimes[record.id] || "18:00"}
                  onChange={(e) =>
                    setCheckoutTimes((prev) => ({ ...prev, [record.id]: e.target.value }))
                  }
                  className="w-36"
                />
              </div>
              <Button
                size="sm"
                onClick={() => handleSubmitCheckout(record)}
                disabled={submitting}
              >
                {submitting ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : null}
                Save
              </Button>
            </div>
          )}
        </div>
        );
      })}

      {/* Missed Report Banners */}
      {missedReports.map((date) => {
        const reportDateObj = new Date(date + "T00:00:00");
        const isValidReportDate = !isNaN(reportDateObj.getTime());
        return (
        <div
          key={`report-${date}`}
          className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg"
        >
          <div className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
            <FileText className="h-4 w-4 shrink-0" />
            <span>
              <strong>Missing daily report</strong> for{" "}
              {isValidReportDate ? format(reportDateObj, "EEEE, MMM d") : date}
            </span>
          </div>
          <Button variant="outline" size="sm" className="shrink-0" asChild>
            <Link to={`${submitReportBasePath}?date=${date}`}>Submit Report</Link>
          </Button>
        </div>
        );
      })}
    </div>
  );
}
