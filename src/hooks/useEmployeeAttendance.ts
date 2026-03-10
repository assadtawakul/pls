import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import { useAuth } from "@/contexts/AuthContext";
import { usePublicHolidays } from "./usePublicHolidays";
import type { Database } from "@/integrations/supabase/types";

type AttendanceStatus = Database["public"]["Enums"]["attendance_status"];

export function useEmployeeAttendance() {
  const { user } = useAuth();
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const dayOfWeek = today.getDay();
  
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  
  const { holidays } = usePublicHolidays();
  
  const isPublicHoliday = useMemo(() => {
    return holidays.some(h => h.date === todayStr);
  }, [holidays, todayStr]);

  // Get the employee record for the current user
  const employeeQuery = useQuery({
    queryKey: ["employee-self", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await supabase
        .from("employees")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const employeeId = employeeQuery.data?.id;

  // Get employee professional info (office_start_time)
  const profInfoQuery = useQuery({
    queryKey: ["employee-prof-info-attendance", employeeId],
    queryFn: async () => {
      if (!employeeId) return null;
      const { data } = await supabase
        .from("employee_professional_info")
        .select("office_start_time")
        .eq("employee_id", employeeId)
        .maybeSingle();
      return data;
    },
    enabled: !!employeeId,
  });

  const officeStartTime = profInfoQuery.data?.office_start_time || "09:00";
  
  // Get approved holiday work requests
  const holidayRequestQuery = useQuery({
    queryKey: ["holiday-work-requests", employeeId, todayStr],
    queryFn: async () => {
      if (!employeeId || !organization?.id) return [];
      const { data, error } = await supabase
        .from("requests")
        .select("*")
        .eq("requested_by", employeeId)
        .eq("organization_id", organization.id)
        .eq("status", "approved")
        .eq("type", "work_on_holiday")
        .lte("start_date", todayStr)
        .or(`end_date.gte.${todayStr},end_date.is.null`);
      if (error) throw error;
      return data || [];
    },
    enabled: !!employeeId && !!organization?.id,
  });

  // Check if employee has approved WFH request for today
  const wfhRequestQuery = useQuery({
    queryKey: ["wfh-requests-today", employeeId, todayStr],
    queryFn: async () => {
      if (!employeeId || !organization?.id) return [];
      const { data, error } = await supabase
        .from("requests")
        .select("*")
        .eq("requested_by", employeeId)
        .eq("organization_id", organization.id)
        .eq("status", "approved")
        .eq("type", "wfh")
        .lte("start_date", todayStr)
        .or(`end_date.gte.${todayStr},end_date.is.null`);
      if (error) throw error;
      return data || [];
    },
    enabled: !!employeeId && !!organization?.id,
  });
  
  const hasApprovedHolidayRequest = useMemo(() => {
    const requests = holidayRequestQuery.data || [];
    return requests.some(r => {
      const startDate = r.start_date;
      const endDate = r.end_date || r.start_date;
      return startDate && startDate <= todayStr && endDate && endDate >= todayStr;
    });
  }, [holidayRequestQuery.data, todayStr]);

  const isWfh = useMemo(() => {
    const requests = wfhRequestQuery.data || [];
    return requests.some(r => {
      const startDate = r.start_date;
      const endDate = r.end_date || r.start_date;
      return startDate && startDate <= todayStr && endDate && endDate >= todayStr;
    });
  }, [wfhRequestQuery.data, todayStr]);
  
  const canCheckIn = (!isWeekend && !isPublicHoliday) || hasApprovedHolidayRequest;

  // Compute whether 30+ min past office start (for remote check-in option)
  const showRemoteCheckin = useMemo(() => {
    if (isWfh) return false; // WFH employees always have check-in available
    const [startHour, startMin] = officeStartTime.split(":").map(Number);
    const thresholdMinutes = (startHour * 60 + startMin) + 30;
    const nowMinutes = today.getHours() * 60 + today.getMinutes();
    return nowMinutes >= thresholdMinutes;
  }, [officeStartTime, isWfh, today]);

  // Get ALL attendance records for today (multiple rounds)
  const attendanceQuery = useQuery({
    queryKey: ["employee-attendance", employeeId, todayStr],
    queryFn: async () => {
      if (!employeeId || !organization?.id) return [];
      const { data, error } = await supabase
        .from("attendance")
        .select("*")
        .eq("employee_id", employeeId)
        .eq("date", todayStr)
        .order("round", { ascending: true });
      if (error) throw error;
      return data || [];
    },
    enabled: !!employeeId && !!organization?.id,
  });

  // Derive the current round (open one, or latest closed one)
  const allRounds = attendanceQuery.data || [];
  const currentRound = useMemo(() => {
    const openRound = allRounds.find(r => r.status === "checked_in" || r.status === "on_break");
    if (openRound) return openRound;
    return allRounds.length > 0 ? allRounds[allRounds.length - 1] : null;
  }, [allRounds]);

  // Real-time subscription
  useEffect(() => {
    if (!employeeId) return;
    const channel = supabase
      .channel("employee-attendance-changes")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "attendance",
        filter: `employee_id=eq.${employeeId}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ["employee-attendance", employeeId] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [employeeId, queryClient]);

  // Check-in mutation with source support
  const checkIn = useMutation({
    mutationFn: async (params?: { source?: "remote_office" | "remote_home" | "device" | "manual"; customTime?: string }) => {
      if (!employeeId) throw new Error("Missing employee");
      if (!organization?.id) throw new Error("Missing organization");

      const openRound = allRounds.find(r => r.status === "checked_in" || r.status === "on_break");
      if (openRound) {
        throw new Error("You are already checked in.");
      }

      const maxRound = allRounds.length > 0 ? Math.max(...allRounds.map(r => (r as any).round ?? 1)) : 0;
      const newRound = maxRound + 1;
      const source = params?.source || "manual";
      const checkInTime = params?.customTime || new Date().toISOString();

      const { data, error } = await supabase
        .from("attendance")
        .insert([{
          employee_id: employeeId,
          organization_id: organization.id,
          date: todayStr,
          status: "checked_in" as AttendanceStatus,
          check_in: checkInTime,
          break_duration: 0,
          round: newRound,
          source,
        }])
        .select();
      if (error) throw error;

      // If remote_office, upsert forgot_checkin tag
      if (source === "remote_office") {
        await supabase
          .from("employee_daily_tags")
          .upsert({
            organization_id: organization.id,
            employee_id: employeeId,
            tag_type: "forgot_checkin",
            tag_date: todayStr,
            notes: "Remote check-in from office",
          }, { onConflict: "employee_id,tag_date,tag_type" });
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
    },
  });

  // Check-out mutation (updates the open round)
  const checkOut = useMutation({
    mutationFn: async () => {
      if (!employeeId) throw new Error("Missing employee");
      if (!organization?.id) throw new Error("Missing organization");

      const { data: todayReport } = await supabase
        .from("daily_reports")
        .select("id")
        .eq("employee_id", employeeId)
        .eq("report_date", todayStr)
        .eq("status", "submitted")
        .maybeSingle();

      if (!todayReport) {
        throw new Error("Please submit your daily report before checking out.");
      }

      const openRound = allRounds.find(r => r.status === "checked_in" || r.status === "on_break");
      if (!openRound) {
        throw new Error("No open check-in found.");
      }

      const { data, error } = await supabase
        .from("attendance")
        .update({
          status: "checked_out" as AttendanceStatus,
          check_out: new Date().toISOString(),
        })
        .eq("id", openRound.id)
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-attendance"] });
    },
  });

  // Start break mutation
  const startBreak = useMutation({
    mutationFn: async () => {
      if (!employeeId) throw new Error("Missing employee");
      const openRound = allRounds.find(r => r.status === "checked_in");
      if (!openRound) throw new Error("No open check-in found.");

      const notesData = openRound.notes ? JSON.parse(openRound.notes) : {};
      notesData.break_start = new Date().toISOString();

      const { data, error } = await supabase
        .from("attendance")
        .update({
          status: "on_break" as AttendanceStatus,
          notes: JSON.stringify(notesData),
        })
        .eq("id", openRound.id)
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-attendance"] });
    },
  });

  // End break mutation
  const endBreak = useMutation({
    mutationFn: async () => {
      if (!employeeId) throw new Error("Missing employee");
      const openRound = allRounds.find(r => r.status === "on_break");
      if (!openRound) throw new Error("No active break found.");

      const notesData = openRound.notes ? JSON.parse(openRound.notes) : {};
      const breakStartTime = notesData.break_start ? new Date(notesData.break_start) : null;
      const breakDuration = breakStartTime
        ? Math.floor((new Date().getTime() - breakStartTime.getTime()) / 60000)
        : 0;
      const totalBreakDuration = (openRound.break_duration || 0) + breakDuration;
      delete notesData.break_start;

      const { data, error } = await supabase
        .from("attendance")
        .update({
          status: "checked_in" as AttendanceStatus,
          break_duration: totalBreakDuration,
          notes: Object.keys(notesData).length > 0 ? JSON.stringify(notesData) : null,
        })
        .eq("id", openRound.id)
        .select();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-attendance"] });
    },
  });

  // Update break duration mutation (manual break editing)
  const updateBreakDuration = useMutation({
    mutationFn: async (newBreakMinutes: number) => {
      if (!employeeId) throw new Error("Missing employee");
      const openRound = allRounds.find(r => r.status === "checked_in" || r.status === "on_break");
      if (!openRound) throw new Error("No open check-in found to edit break time.");

      const { data, error } = await supabase
        .from("attendance")
        .update({ break_duration: newBreakMinutes })
        .eq("id", openRound.id)
        .select();
      if (error) throw error;

      if (organization?.id) {
        await supabase
          .from("employee_daily_tags")
          .upsert({
            organization_id: organization.id,
            employee_id: employeeId,
            tag_type: "manual_break",
            tag_date: todayStr,
            notes: `Break edited to ${newBreakMinutes}m`,
          }, { onConflict: "employee_id,tag_date,tag_type" });
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-attendance"] });
      queryClient.invalidateQueries({ queryKey: ["employee-daily-tags"] });
    },
  });

  // Calculate working hours aggregated across ALL rounds for the day
  const calculateHours = () => {
    if (allRounds.length === 0) {
      return { totalHours: 0, breakMinutes: 0, netHours: 0, ongoingBreakMinutes: 0 };
    }

    let totalMinutes = 0;
    let totalBreakMinutes = 0;
    let ongoingBreakMinutes = 0;

    for (const round of allRounds) {
      if (!round.check_in) continue;

      const checkInTime = new Date(round.check_in);
      const checkOutTime = round.check_out ? new Date(round.check_out) : new Date();
      const roundMinutes = Math.floor((checkOutTime.getTime() - checkInTime.getTime()) / 60000);
      totalMinutes += roundMinutes;

      let storedBreak = round.break_duration || 0;
      let roundOngoingBreak = 0;
      if (round.status === "on_break" && round.notes) {
        try {
          const notesData = JSON.parse(round.notes);
          if (notesData.break_start) {
            roundOngoingBreak = Math.floor((new Date().getTime() - new Date(notesData.break_start).getTime()) / 60000);
          }
        } catch { /* ignore */ }
      }

      totalBreakMinutes += storedBreak + roundOngoingBreak;
      ongoingBreakMinutes += roundOngoingBreak;
    }

    const netMinutes = Math.max(0, totalMinutes - totalBreakMinutes);

    return {
      totalHours: totalMinutes / 60,
      breakMinutes: totalBreakMinutes,
      netHours: netMinutes / 60,
      ongoingBreakMinutes,
    };
  };

  const formatTime = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const hours = calculateHours();
  const isOnBreak = currentRound?.status === "on_break";
  const attendanceSource = currentRound?.source || "manual";

  return {
    employee: employeeQuery.data,
    attendance: currentRound,
    allRounds,
    isLoading: employeeQuery.isLoading || attendanceQuery.isLoading,
    error: employeeQuery.error || attendanceQuery.error,
    checkIn,
    checkOut,
    startBreak,
    endBreak,
    updateBreakDuration,
    totalHours: formatTime(hours.totalHours),
    breakTime: `${hours.breakMinutes}m`,
    breakMinutes: hours.breakMinutes,
    netHours: formatTime(hours.netHours),
    status: currentRound?.status || "absent",
    isOnBreak,
    checkInTime: currentRound?.check_in ? new Date(currentRound.check_in) : null,
    checkOutTime: currentRound?.check_out ? new Date(currentRound.check_out) : null,
    isWeekend,
    isPublicHoliday,
    hasApprovedHolidayRequest,
    canCheckIn,
    isWfh,
    showRemoteCheckin,
    attendanceSource,
  };
}
