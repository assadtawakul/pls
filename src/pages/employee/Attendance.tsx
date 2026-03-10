import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Clock, LogIn, LogOut, Coffee, Loader2, AlertTriangle, CheckCircle2, Wifi } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useEmployeeAttendance } from "@/hooks/useEmployeeAttendance";
import { StatusBadge } from "@/components/ui/clean-table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDailyReports } from "@/hooks/useDailyReports";
import { getPanelBasePath } from "@/lib/utils";

const STATUS_VARIANTS: Record<string, "success" | "warning" | "destructive" | "info" | "muted"> = {
  checked_in: "success",
  on_break: "warning",
  late: "destructive",
  idle: "info",
  checked_out: "muted",
  absent: "destructive",
};

const getStatusLabel = (status: string, source: string) => {
  if (status === "checked_in" || status === "on_break") {
    if (source === "remote_office") return "Checked in Remotely (Office)";
    if (source === "remote_home") return "Checked in Remotely (Home)";
  }
  const labels: Record<string, string> = {
    checked_in: "Checked In",
    on_break: "On Break",
    late: "Late",
    idle: "Idle",
    checked_out: "Checked Out",
    absent: "Not Checked In",
  };
  return labels[status] || status;
};

export default function EmployeeAttendance() {
  const location = useLocation();
  const submitReportPath = `${getPanelBasePath(location.pathname)}/submit-report`;
  const { toast } = useToast();
  const {
    employee,
    attendance,
    isLoading,
    checkIn,
    checkOut,
    startBreak,
    endBreak,
    totalHours,
    breakTime,
    netHours,
    status,
    isOnBreak,
    checkInTime,
    canCheckIn,
    isWeekend,
    isPublicHoliday,
    isWfh,
    showRemoteCheckin,
    attendanceSource,
  } = useEmployeeAttendance();

  const { todayReport } = useDailyReports();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showCheckoutWarning, setShowCheckoutWarning] = useState(false);
  const [showRecheckinWarning, setShowRecheckinWarning] = useState(false);
  const [checkoutWarnings, setCheckoutWarnings] = useState<string[]>([]);
  const [remoteCheckinTime, setRemoteCheckinTime] = useState("");
  const [pendingCheckinSource, setPendingCheckinSource] = useState<"remote_office" | "remote_home" | undefined>();

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleCheckIn = async (source?: "remote_office" | "remote_home") => {
    if (status === "checked_out") {
      setPendingCheckinSource(source);
      setShowRecheckinWarning(true);
      return;
    }
    await performCheckIn(source);
  };

  const performCheckIn = async (source?: "remote_office" | "remote_home") => {
    try {
      const params: { source?: "remote_office" | "remote_home"; customTime?: string } = {};
      if (source) params.source = source;
      if (source === "remote_office" && remoteCheckinTime) {
        // Build ISO from today + the selected time
        const [h, m] = remoteCheckinTime.split(":").map(Number);
        const dt = new Date();
        dt.setHours(h, m, 0, 0);
        params.customTime = dt.toISOString();
      }
      await checkIn.mutateAsync(params);
      const label = source === "remote_office" ? " remotely (Office)" : source === "remote_home" ? " remotely (Home)" : "";
      toast({
        title: "Checked In",
        description: `You've checked in${label} at ${new Date().toLocaleTimeString()}`,
      });
      setRemoteCheckinTime("");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "Failed to check in. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCheckOut = async () => {
    if (!todayReport) {
      toast({
        title: "Daily Report Required",
        description: "You must submit your daily report before checking out.",
        variant: "destructive",
      });
      return;
    }

    const warnings: string[] = [];
    const netHoursNum = parseFloat(netHours) || 0;
    if (netHoursNum < 8) {
      warnings.push(`You have only worked ${netHoursNum.toFixed(1)} hours (less than 8 hours).`);
    }
    if (isOnBreak) {
      warnings.push("You are currently on break. Checking out will end your break.");
    }

    if (warnings.length > 0) {
      setCheckoutWarnings(warnings);
      setShowCheckoutWarning(true);
      return;
    }

    await performCheckOut();
  };

  const performCheckOut = async () => {
    try {
      await checkOut.mutateAsync();
      toast({
        title: "Checked Out",
        description: `You've checked out at ${new Date().toLocaleTimeString()}`,
      });
    } catch (error: any) {
      toast({
        title: "Cannot Check Out",
        description: error?.message || "Failed to check out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleBreakToggle = async () => {
    try {
      if (status === "on_break") {
        await endBreak.mutateAsync();
        toast({ title: "Break Ended", description: "Your break has ended. Welcome back!" });
      } else {
        await startBreak.mutateAsync();
        toast({ title: "Break Started", description: "Enjoy your break!" });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to update break status. Please try again.", variant: "destructive" });
    }
  };

  const isProcessing = checkIn.isPending || checkOut.isPending || startBreak.isPending || endBreak.isPending;
  const isRemote = attendanceSource === "remote_office" || attendanceSource === "remote_home";
  const statusLabel = getStatusLabel(status, attendanceSource);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Check-in / Check-out</h1>
          <p className="text-muted-foreground">Record your daily attendance</p>
        </div>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">
              Your employee profile is not set up yet. Please contact your administrator.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={`space-y-6 min-h-screen p-6 -m-6 transition-colors duration-500 ${isOnBreak ? 'bg-amber-50/50 dark:bg-amber-950/20' : ''}`}>
      {/* Checkout Confirmation Dialog */}
      <AlertDialog open={showCheckoutWarning} onOpenChange={setShowCheckoutWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Checkout Warning
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>Please review the following before checking out:</p>
              <ul className="list-disc pl-5 space-y-1">
                {checkoutWarnings.map((w, i) => (
                  <li key={i} className="text-amber-700 dark:text-amber-400">{w}</li>
                ))}
              </ul>
              <p className="pt-2">Are you sure you want to check out?</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setShowCheckoutWarning(false); performCheckOut(); }}>
              Check Out Anyway
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Re-checkin Confirmation Dialog */}
      <AlertDialog open={showRecheckinWarning} onOpenChange={setShowRecheckinWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Check In Again?</AlertDialogTitle>
            <AlertDialogDescription>
              You have already checked out today. Are you sure you want to check in again? This will start a new work session.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setShowRecheckinWarning(false); performCheckIn(pendingCheckinSource); }}>
              Yes, Check In Again
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div>
        <h1 className="text-2xl font-bold text-foreground">Check-in / Check-out</h1>
        <p className="text-muted-foreground">Record your daily attendance</p>
        {isOnBreak && (
          <p className="text-amber-600 dark:text-amber-400 text-sm font-medium mt-1">☕ You're currently on break</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Current Status Card */}
        <Card className={`overflow-hidden ${
          status === "checked_in" ? "border-emerald-500/40" :
          status === "on_break" ? "border-amber-500/40" :
          status === "checked_out" ? "border-muted-foreground/20" :
          "border-border"
        }`}>
          {/* Status accent bar */}
          <div className={`h-1.5 w-full ${
            status === "checked_in" ? "bg-emerald-500" :
            status === "on_break" ? "bg-amber-500" :
            status === "late" ? "bg-destructive" :
            status === "checked_out" ? "bg-muted-foreground/40" :
            "bg-muted"
          }`} />
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="h-5 w-5" />
                  Current Status
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Your attendance status for today
                </p>
              </div>
              <StatusBadge
                status={statusLabel}
                variant={STATUS_VARIANTS[status] || "muted"}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Check-in time - PROMINENT */}
            {checkInTime && (
              <div className={`p-5 rounded-xl text-center ${
                status === "checked_in" ? "bg-emerald-500/10 border border-emerald-500/20" :
                status === "on_break" ? "bg-amber-500/10 border border-amber-500/20" :
                "bg-primary/5 border border-primary/10"
              }`}>
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-1">
                  {isRemote ? "Checked in remotely at" : "Checked in at"}
                </p>
                <p className={`text-4xl font-bold ${
                  status === "checked_in" ? "text-emerald-600 dark:text-emerald-400" :
                  status === "on_break" ? "text-amber-600 dark:text-amber-400" :
                  "text-primary"
                }`}>
                  {checkInTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
                {isRemote && (
                  <div className="flex items-center justify-center gap-1 mt-2">
                    <Wifi className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {attendanceSource === "remote_office" ? "Office" : "Home"}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Current Time */}
            <div className="text-center py-2 bg-muted/30 rounded-lg">
              <p className="text-lg font-medium text-muted-foreground">
                {currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </p>
              <p className="text-xs text-muted-foreground">
                {currentTime.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {status === "absent" && (
                <>
                  {!canCheckIn && (
                    <div className="p-4 bg-amber-100 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700 rounded-lg text-center">
                      <p className="text-amber-700 dark:text-amber-300 font-medium">
                        {isWeekend ? "It's a weekend day" : isPublicHoliday ? "Today is a public holiday" : "Check-in not available"}
                      </p>
                      <p className="text-sm text-amber-600 dark:text-amber-400 mt-1">
                        To work today, please submit a "Work on Holiday" request for approval.
                      </p>
                    </div>
                  )}

                  {/* WFH Check-in */}
                  {isWfh && canCheckIn && (
                    <Button
                      onClick={() => handleCheckIn("remote_home")}
                      disabled={isProcessing}
                      className="w-full h-14 text-lg bg-blue-600 hover:bg-blue-700 text-white"
                      size="lg"
                    >
                      {isProcessing ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <Wifi className="h-5 w-5 mr-2" />}
                      Check In (WFH)
                    </Button>
                  )}

                  {/* Remote Check-in for Office (30+ min past start) */}
                  {!isWfh && showRemoteCheckin && canCheckIn && (
                    <div className="space-y-3 p-4 bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded-lg">
                      <div className="flex items-center gap-2 text-orange-700 dark:text-orange-400">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-sm font-medium">Missed device check-in? Use remote check-in</span>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm text-muted-foreground">Your desired check-in time</Label>
                        <Input
                          type="time"
                          value={remoteCheckinTime}
                          onChange={(e) => setRemoteCheckinTime(e.target.value)}
                          className="w-full"
                        />
                      </div>
                      <Button
                        onClick={() => handleCheckIn("remote_office")}
                        disabled={isProcessing || !remoteCheckinTime}
                        className="w-full h-12 bg-orange-600 hover:bg-orange-700 text-white"
                        size="lg"
                      >
                        {isProcessing ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <Wifi className="h-5 w-5 mr-2" />}
                        Remote Check-in (Office)
                      </Button>
                    </div>
                  )}

                  {/* Normal device check-in message (not WFH, within 30 min) */}
                  {!isWfh && !showRemoteCheckin && canCheckIn && (
                    <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg text-center">
                      <p className="text-blue-700 dark:text-blue-300 font-medium">Please use the biometric device to check in</p>
                      <p className="text-sm text-blue-600 dark:text-blue-400 mt-1">
                        Remote check-in will be available 30 minutes after your office start time
                      </p>
                    </div>
                  )}
                </>
              )}

              {(status === "checked_in" || status === "on_break" || status === "late" || status === "idle") && (
                <>
                  <Button
                    onClick={handleBreakToggle}
                    disabled={isProcessing}
                    variant="outline"
                    className={`w-full h-12 ${status === "on_break" ? "border-amber-500 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30" : ""}`}
                    size="lg"
                  >
                    {isProcessing ? (
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    ) : (
                      <Coffee className="h-5 w-5 mr-2" />
                    )}
                    {status === "on_break" ? "End Break" : "Start Break"}
                  </Button>

                  {!todayReport && (
                    <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive space-y-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span className="font-medium">You must submit your daily report before checking out.</span>
                      </div>
                      <Button variant="outline" size="sm" className="w-full" asChild>
                        <Link to={submitReportPath}>Go to Submit Report</Link>
                      </Button>
                    </div>
                  )}

                  <Button
                    onClick={handleCheckOut}
                    disabled={isProcessing || !todayReport}
                    variant="destructive"
                    className="w-full h-12"
                    size="lg"
                  >
                    {isProcessing ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <LogOut className="h-5 w-5 mr-2" />}
                    {isRemote ? "Check Out Remotely" : "Check Out"}
                  </Button>
                </>
              )}

              {status === "checked_out" && (
                <div className="grid grid-cols-1 gap-3">
                  <div className="text-center py-4 bg-emerald-500/5 border border-emerald-500/10 rounded-lg">
                    <CheckCircle2 className="h-8 w-8 mx-auto mb-2 text-emerald-500" />
                    <p className="text-emerald-700 dark:text-emerald-400 font-medium">Workday Completed</p>
                    {attendance?.check_out && (
                      <p className="text-sm text-muted-foreground mt-1">
                        Checked out at {new Date(attendance.check_out).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    )}
                  </div>
                  <Button 
                    onClick={() => handleCheckIn(isWfh ? "remote_home" : undefined)} 
                    disabled={isProcessing || !canCheckIn}
                    variant="outline"
                    className="w-full h-12" 
                    size="lg"
                  >
                    {isProcessing ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <LogIn className="h-5 w-5 mr-2" />}
                    Check In Again
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Today's Summary Card */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Today's Summary</CardTitle>
            <p className="text-sm text-muted-foreground">
              {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Total Hours</span>
                  <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{totalHours}</span>
                </div>
              </div>
              <div className={`p-4 rounded-lg ${isOnBreak ? 'bg-amber-100 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700' : 'bg-amber-500/5 border border-amber-500/10'}`}>
                <div className="flex justify-between items-center">
                  <span className={`text-sm font-medium ${isOnBreak ? 'text-amber-700 dark:text-amber-300' : 'text-amber-600 dark:text-amber-400'}`}>Break Time</span>
                  <span className={`text-2xl font-bold ${isOnBreak ? 'text-amber-600 dark:text-amber-400' : 'text-amber-600 dark:text-amber-400'}`}>
                    {breakTime}
                  </span>
                </div>
              </div>
              <div className="p-4 bg-primary/5 border border-primary/10 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-primary">Net Working Hours</span>
                  <span className="text-2xl font-bold text-primary">{netHours}</span>
                </div>
              </div>
            </div>

            {/* Employee Info */}
            <div className="mt-6 pt-6 border-t border-border">
              <p className="text-sm text-muted-foreground mb-2">Logged in as</p>
              <p className="font-semibold text-foreground">
                {employee.first_name} {employee.last_name}
              </p>
              <p className="text-sm text-muted-foreground">{employee.employee_code}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
