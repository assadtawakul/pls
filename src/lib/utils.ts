import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getPanelBasePath(pathname: string) {
  const [firstSegment] = pathname.split("/").filter(Boolean);
  return ["employee", "leader", "manager", "pmo"].includes(firstSegment)
    ? `/${firstSegment}`
    : "/employee";
}

export function getPanelLabel(pathname: string) {
  if (pathname.startsWith("/leader")) return "Leader Panel";
  if (pathname.startsWith("/manager")) return "Manager Panel";
  if (pathname.startsWith("/pmo")) return "PMO Panel";
  return "Professional Panel";
}

/**
 * Determines check-in status based on employee's office start time.
 * @param checkIn - The check-in Date
 * @param officeStartTime - e.g. "09:00", "10:00", "08:30" (24h format). Defaults to "09:00".
 * @returns "early" | "on_time" | "late"
 */
export function getCheckInStatus(
  checkIn: Date,
  officeStartTime: string = "09:00"
): "early" | "on_time" | "late" {
  const [startHour, startMin] = officeStartTime.split(":").map(Number);
  const checkInMinutes = checkIn.getHours() * 60 + checkIn.getMinutes();
  const startMinutes = startHour * 60 + startMin;

  if (checkInMinutes > startMinutes) return "late";
  if (checkInMinutes < startMinutes - 15) return "early";
  return "on_time";
}

/**
 * Determines if a check-in qualifies as an "Early Day" (30+ min before office start).
 */
export function isEarlyDay(
  checkIn: Date,
  officeStartTime: string = "09:00"
): boolean {
  const [startHour, startMin] = officeStartTime.split(":").map(Number);
  const checkInMinutes = checkIn.getHours() * 60 + checkIn.getMinutes();
  const startMinutes = startHour * 60 + startMin;
  return checkInMinutes <= startMinutes - 30;
}

/**
 * Determines if a check-in is "Late" using the rule: 
 * add 29 min 59 sec to office start time, if check-in > that → late.
 * This means check-in must be > startTime + 29:59 (effectively >= startTime + 30 min).
 */
export function isLateCheckIn(
  checkIn: Date,
  officeStartTime: string = "09:00"
): boolean {
  const [startHour, startMin] = officeStartTime.split(":").map(Number);
  const checkInSeconds = checkIn.getHours() * 3600 + checkIn.getMinutes() * 60 + checkIn.getSeconds();
  const lateThresholdSeconds = (startHour * 60 + startMin) * 60 + 29 * 60 + 59;
  return checkInSeconds > lateThresholdSeconds;
}
