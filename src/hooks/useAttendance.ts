import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useEmailNotifications } from "./useEmailNotifications";
import type { Database } from "@/integrations/supabase/types";

type AttendanceStatus = Database["public"]["Enums"]["attendance_status"];

function getBrowserMetadata() {
  if (typeof navigator === "undefined") {
    return { browserName: "Unknown", browserVersion: "Unknown" };
  }

  const userAgent = navigator.userAgent;
  const matchers = [
    { name: "Edge", regex: /Edg\/([\d.]+)/ },
    { name: "Chrome", regex: /Chrome\/([\d.]+)/ },
    { name: "Firefox", regex: /Firefox\/([\d.]+)/ },
    { name: "Safari", regex: /Version\/([\d.]+).*Safari/ },
  ];

  for (const matcher of matchers) {
    const match = userAgent.match(matcher.regex);
    if (match) {
      return { browserName: matcher.name, browserVersion: match[1].split(".")[0] || match[1] };
    }
  }

  return { browserName: "Browser", browserVersion: "Unknown" };
}

export function useAttendance(date?: string) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();
  const { sendCheckInNotification, sendCheckOutNotification } = useEmailNotifications();
  const today = date || new Date().toISOString().split("T")[0];

  const query = useQuery({
    queryKey: ["attendance", organization?.id, today],
    queryFn: async () => {
      if (!organization?.id) return [];
      const { data, error } = await supabase
        .from("attendance")
        .select(`
          *,
          employees (
            id,
            first_name,
            last_name,
            department,
            designation
          )
        `)
        .eq("organization_id", organization.id)
        .eq("date", today);
      if (error) throw error;
      return data;
    },
    enabled: !!organization?.id,
  });

  // Real-time subscription
  useEffect(() => {
    if (!organization?.id) return;
    const channel = supabase
      .channel("attendance-changes")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "attendance",
        filter: `organization_id=eq.${organization.id}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ["attendance", organization.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [organization?.id, queryClient]);

  // Check-in mutation (round-aware)
  const checkIn = useMutation({
    mutationFn: async (employeeId: string) => {
      if (!organization?.id) throw new Error("No organization");

      // Fetch all rounds for this employee today
      const { data: existingRounds } = await supabase
        .from("attendance")
        .select("id, status, round")
        .eq("employee_id", employeeId)
        .eq("date", today)
        .order("round", { ascending: true });

      const rounds = existingRounds || [];

      // Check if already checked in
      const openRound = rounds.find(r => r.status === "checked_in" || r.status === "on_break");
      if (openRound) {
        throw new Error("Employee is already checked in.");
      }

      // Get employee details for email
      const { data: employeeData } = await supabase
        .from("employees")
        .select("first_name, last_name, email")
        .eq("id", employeeId)
        .single();

      const maxRound = rounds.length > 0 ? Math.max(...rounds.map(r => (r as any).round ?? 1)) : 0;
      const newRound = maxRound + 1;
      const checkInTime = new Date().toISOString();
      const browserMetadata = getBrowserMetadata();

      const { data, error } = await supabase
        .from("attendance")
        .insert({
          employee_id: employeeId,
          organization_id: organization.id,
          date: today,
          status: "checked_in" as AttendanceStatus,
          check_in: checkInTime,
          round: newRound,
        })
        .select();
      if (error) throw error;

      // Send check-in email notification
      if (employeeData?.email) {
        sendCheckInNotification({
          employeeId,
          employeeName: `${employeeData.first_name} ${employeeData.last_name}`,
          employeeEmail: employeeData.email,
          checkInTime: new Date(checkInTime).toLocaleTimeString(),
          date: today,
          browserName: browserMetadata.browserName,
          browserVersion: browserMetadata.browserVersion,
        }).catch(console.error);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
    },
  });

  // Check-out mutation (round-aware: finds the open round)
  const checkOut = useMutation({
    mutationFn: async (employeeId: string) => {
      if (!organization?.id) throw new Error("No organization");

      // Check daily report
      const { data: todayReport } = await supabase
        .from("daily_reports")
        .select("id")
        .eq("employee_id", employeeId)
        .eq("report_date", today)
        .eq("status", "submitted")
        .maybeSingle();

      if (!todayReport) {
        throw new Error("Please submit your daily report before checking out.");
      }

      // Find the open round
      const { data: openRounds } = await supabase
        .from("attendance")
        .select("id, check_in, break_duration, round")
        .eq("employee_id", employeeId)
        .eq("date", today)
        .in("status", ["checked_in", "on_break"]);

      const openRound = openRounds?.[0];
      if (!openRound) {
        throw new Error("No open check-in found.");
      }

      // Get employee details for email
      const { data: employeeData } = await supabase
        .from("employees")
        .select("first_name, last_name, email")
        .eq("id", employeeId)
        .single();

      const checkOutTime = new Date().toISOString();
      const browserMetadata = getBrowserMetadata();
      const { data, error } = await supabase
        .from("attendance")
        .update({
          status: "checked_out" as AttendanceStatus,
          check_out: checkOutTime,
        })
        .eq("id", openRound.id)
        .select();
      
      if (error) throw error;

      // Calculate hours worked
      const checkInDate = new Date(openRound.check_in || checkOutTime);
      const checkOutDate = new Date(checkOutTime);
      const diffMs = checkOutDate.getTime() - checkInDate.getTime();
      const totalMinutes = Math.floor(diffMs / 60000);
      const totalHours = (totalMinutes / 60).toFixed(2);
      const breakMinutes = openRound.break_duration || 0;
      const netMinutes = totalMinutes - breakMinutes;
      const netHours = (netMinutes / 60).toFixed(2);

      // Send check-out email notification (employee only, server resolves recipients)
      if (employeeData?.email) {
        sendCheckOutNotification({
          employeeId,
          employeeName: `${employeeData.first_name} ${employeeData.last_name}`,
          employeeEmail: employeeData.email,
          checkInTime: checkInDate.toLocaleTimeString(),
          checkOutTime: checkOutDate.toLocaleTimeString(),
          date: today,
          totalHours: `${totalHours}h`,
          breakMinutes,
          netHours: `${netHours}h`,
          browserName: browserMetadata.browserName,
          browserVersion: browserMetadata.browserVersion,
        }).catch(console.error);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
    },
  });

  // Update status mutation (round-aware)
  const updateStatus = useMutation({
    mutationFn: async ({ employeeId, status }: { employeeId: string; status: AttendanceStatus }) => {
      if (!organization?.id) throw new Error("No organization");

      // Find the open round first, or latest round
      const { data: existingRounds } = await supabase
        .from("attendance")
        .select("id, status, round")
        .eq("employee_id", employeeId)
        .eq("date", today)
        .order("round", { ascending: false });

      const rounds = existingRounds || [];
      const openRound = rounds.find(r => r.status === "checked_in" || r.status === "on_break");
      const targetRound = openRound || rounds[0];

      if (targetRound) {
        const { data, error } = await supabase
          .from("attendance")
          .update({ status })
          .eq("id", targetRound.id)
          .select();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from("attendance")
          .insert({
            employee_id: employeeId,
            organization_id: organization.id,
            date: today,
            status,
            round: 1,
          })
          .select();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
    },
  });

  // Compute attendance stats
  const stats = {
    checkedIn: query.data?.filter((a) => a.status === "checked_in").length || 0,
    onBreak: query.data?.filter((a) => a.status === "on_break").length || 0,
    late: query.data?.filter((a) => a.status === "late").length || 0,
    early: query.data?.filter((a) => a.status === "early").length || 0,
    informedLeave: query.data?.filter((a) => a.status === "informed_leave").length || 0,
    wfh: query.data?.filter((a) => a.status === "wfh").length || 0,
    halfDay: query.data?.filter((a) => a.status === "half_day").length || 0,
    notArrived: query.data?.filter((a) => a.status === "not_arrived").length || 0,
    checkedOut: query.data?.filter((a) => a.status === "checked_out").length || 0,
    idle: query.data?.filter((a) => a.status === "idle").length || 0,
    absent: query.data?.filter((a) => a.status === "absent").length || 0,
    total: query.data?.length || 0,
  };

  return {
    attendance: query.data || [],
    stats,
    isLoading: query.isLoading,
    error: query.error,
    checkIn,
    checkOut,
    updateStatus,
  };
}