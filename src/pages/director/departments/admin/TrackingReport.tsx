import { useState } from "react";
import { MapPin, Users, Clock, Activity, Calendar as CalendarIcon } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { useEmployees } from "@/hooks/useEmployees";
import { useAttendance } from "@/hooks/useAttendance";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export default function AdminTrackingReport() {
  const { employees, isLoading: employeesLoading } = useEmployees();
  const { attendance, isLoading: attendanceLoading } = useAttendance();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const isLoading = employeesLoading || attendanceLoading;

  const dateString = format(selectedDate, "yyyy-MM-dd");
  const dayAttendance = attendance?.filter(a => a.date === dateString) || [];

  // Build tracking data
  const trackingData = employees?.map(emp => {
    const att = dayAttendance.find(a => a.employee_id === emp.id);
    const isCheckedIn = att?.check_in && !att?.check_out;
    const isCheckedOut = att?.check_in && att?.check_out;
    
    // Calculate hours worked
    let hoursWorked = 0;
    if (att?.check_in && att?.check_out) {
      const checkIn = new Date(att.check_in);
      const checkOut = new Date(att.check_out);
      hoursWorked = (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
    } else if (att?.check_in) {
      const checkIn = new Date(att.check_in);
      const now = new Date();
      // Only calculate ongoing hours if selected date is today
      if (dateString === format(now, "yyyy-MM-dd")) {
        hoursWorked = (now.getTime() - checkIn.getTime()) / (1000 * 60 * 60);
      }
    }

    return {
      ...emp,
      attendance: att,
      status: isCheckedIn ? "in_office" : isCheckedOut ? "checked_out" : "not_checked_in",
      hoursWorked: hoursWorked.toFixed(1),
      checkIn: att?.check_in,
      checkOut: att?.check_out,
    };
  }).sort((a, b) => {
    // Sort: in_office first, then checked_out, then not_checked_in
    const order = { in_office: 0, checked_out: 1, not_checked_in: 2 };
    return order[a.status] - order[b.status];
  }) || [];

  const inOfficeCount = trackingData.filter(e => e.status === "in_office").length;
  const checkedOutCount = trackingData.filter(e => e.status === "checked_out").length;
  const notCheckedInCount = trackingData.filter(e => e.status === "not_checked_in").length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "in_office":
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">In Office</Badge>;
      case "checked_out":
        return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">Checked Out</Badge>;
      case "not_checked_in":
        return <Badge className="bg-gray-500/10 text-gray-600 border-gray-500/20">Not Checked In</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      setSelectedDate(date);
      setIsCalendarOpen(false);
    }
  };

  return (
    <DepartmentPage
      title="Employees' Tracking Report"
      description="Real-time employee location and status tracking"
      icon={MapPin}
      department="admin"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Employees</p>
                  <p className="text-2xl font-bold">{employees?.length || 0}</p>
                </div>
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">In Office</p>
                  <p className="text-2xl font-bold text-green-600">{inOfficeCount}</p>
                </div>
                <Activity className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Checked Out</p>
                  <p className="text-2xl font-bold text-blue-600">{checkedOutCount}</p>
                </div>
                <Clock className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Not Checked In</p>
                  <p className="text-2xl font-bold text-gray-600">{notCheckedInCount}</p>
                </div>
                <MapPin className="h-8 w-8 text-gray-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Date Picker */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "h-9 justify-start text-left font-normal",
                      !selectedDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-popover" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={handleDateSelect}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </CardContent>
        </Card>

        {/* Tracking Table */}
        <Card>
          <CardHeader>
            <CardTitle>Employee Tracking - {format(selectedDate, "PPP")}</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map(i => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Check In</TableHead>
                    <TableHead>Check Out</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trackingData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No tracking data available
                      </TableCell>
                    </TableRow>
                  ) : (
                    trackingData.slice(0, 25).map((employee) => (
                      <TableRow key={employee.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={employee.avatar_url || ""} />
                                <AvatarFallback>
                                  {employee.first_name[0]}{employee.last_name[0]}
                                </AvatarFallback>
                              </Avatar>
                              {employee.status === "in_office" && (
                                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-white" />
                              )}
                            </div>
                            <div>
                              <p className="font-medium">{employee.first_name} {employee.last_name}</p>
                              <p className="text-sm text-muted-foreground">{employee.employee_code}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="capitalize">{employee.department}</TableCell>
                        <TableCell>
                          {employee.checkIn 
                            ? format(new Date(employee.checkIn), "hh:mm a") 
                            : "-"}
                        </TableCell>
                        <TableCell>
                          {employee.checkOut 
                            ? format(new Date(employee.checkOut), "hh:mm a") 
                            : "-"}
                        </TableCell>
                        <TableCell>
                          {employee.status !== "not_checked_in" 
                            ? `${employee.hoursWorked}h` 
                            : "-"}
                        </TableCell>
                        <TableCell>{getStatusBadge(employee.status)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DepartmentPage>
  );
}
