import { useState } from "react";
import { Cake, Gift, Calendar, Users } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useEmployees } from "@/hooks/useEmployees";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { format, parseISO, setMonth, setYear } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const months = [
  { value: "0", label: "January" },
  { value: "1", label: "February" },
  { value: "2", label: "March" },
  { value: "3", label: "April" },
  { value: "4", label: "May" },
  { value: "5", label: "June" },
  { value: "6", label: "July" },
  { value: "7", label: "August" },
  { value: "8", label: "September" },
  { value: "9", label: "October" },
  { value: "10", label: "November" },
  { value: "11", label: "December" },
];

export default function AdminBirthdayReport() {
  const { employees, isLoading: employeesLoading } = useEmployees();
  const { organization } = useUserOrganization();
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<string>(String(now.getMonth()));

  // Fetch personal info for birthdays
  const { data: personalInfo, isLoading: infoLoading } = useQuery({
    queryKey: ["employee-personal-info-birthdays", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];
      
      const employeeIds = employees?.map(e => e.id) || [];
      if (employeeIds.length === 0) return [];

      const { data, error } = await supabase
        .from("employee_personal_info")
        .select("employee_id, date_of_birth")
        .in("employee_id", employeeIds);
      
      if (error) throw error;
      return data;
    },
    enabled: !!organization?.id && !!employees?.length,
  });

  const isLoading = employeesLoading || infoLoading;

  const currentMonth = parseInt(selectedMonth);
  const currentYear = now.getFullYear();

  // Combine employee data with birthdays
  const employeesWithBirthdays = employees?.map(emp => {
    const info = personalInfo?.find(p => p.employee_id === emp.id);
    return {
      ...emp,
      dateOfBirth: info?.date_of_birth,
    };
  }).filter(e => e.dateOfBirth) || [];

  // Selected month's birthdays
  const monthBirthdays = employeesWithBirthdays.filter(emp => {
    if (!emp.dateOfBirth) return false;
    const dob = parseISO(emp.dateOfBirth);
    return dob.getMonth() === currentMonth;
  }).sort((a, b) => {
    const dayA = parseISO(a.dateOfBirth!).getDate();
    const dayB = parseISO(b.dateOfBirth!).getDate();
    return dayA - dayB;
  });

  // Today's birthdays (only if viewing current month)
  const todayBirthdays = currentMonth === now.getMonth() 
    ? employeesWithBirthdays.filter(emp => {
        if (!emp.dateOfBirth) return false;
        const dob = parseISO(emp.dateOfBirth);
        return dob.getMonth() === now.getMonth() && dob.getDate() === now.getDate();
      })
    : [];

  // Upcoming birthdays in selected month
  const upcomingBirthdays = monthBirthdays.filter(emp => {
    if (!emp.dateOfBirth) return false;
    const dob = parseISO(emp.dateOfBirth);
    if (currentMonth === now.getMonth()) {
      return dob.getDate() > now.getDate();
    }
    return true; // All birthdays are "upcoming" for future months
  });

  return (
    <DepartmentPage
      title="Birthday Report"
      description="Monthly birthday celebrations and reminders"
      icon={Cake}
      department="admin"
    >
      <div className="space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Today's Birthdays</p>
                  <p className="text-2xl font-bold text-pink-600">{todayBirthdays.length}</p>
                </div>
                <Gift className="h-8 w-8 text-pink-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{months[currentMonth].label}</p>
                  <p className="text-2xl font-bold text-purple-600">{monthBirthdays.length}</p>
                </div>
                <Cake className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Upcoming</p>
                  <p className="text-2xl font-bold text-blue-600">{upcomingBirthdays.length}</p>
                </div>
                <Calendar className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">With DOB Data</p>
                  <p className="text-2xl font-bold">{employeesWithBirthdays.length}</p>
                </div>
                <Users className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Month Filter */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-[180px] h-9 bg-background">
                  <SelectValue placeholder="Select month" />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {months.map(month => (
                    <SelectItem key={month.value} value={month.value}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Today's Birthdays */}
        {todayBirthdays.length > 0 && (
          <Card className="border-pink-200 bg-pink-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-pink-500" />
                Today's Birthdays! 🎉
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {todayBirthdays.map((employee) => (
                  <div key={employee.id} className="flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={employee.avatar_url || ""} />
                      <AvatarFallback className="bg-pink-100 text-pink-600">
                        {employee.first_name[0]}{employee.last_name[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{employee.first_name} {employee.last_name}</p>
                      <p className="text-sm text-muted-foreground capitalize">{employee.department}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Selected Month's Birthdays */}
        <Card>
          <CardHeader>
            <CardTitle>{months[currentMonth].label} {currentYear} Birthdays</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map(i => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : monthBirthdays.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No birthdays in {months[currentMonth].label}
              </div>
            ) : (
              <div className="space-y-3">
                {monthBirthdays.map((employee) => {
                  const dob = parseISO(employee.dateOfBirth!);
                  const isToday = currentMonth === now.getMonth() && dob.getDate() === now.getDate();
                  const isPast = currentMonth === now.getMonth() && dob.getDate() < now.getDate();
                  
                  return (
                    <div 
                      key={employee.id} 
                      className={`flex items-center justify-between p-3 rounded-lg ${
                        isToday ? "bg-pink-50 border border-pink-200" : "bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={employee.avatar_url || ""} />
                          <AvatarFallback>
                            {employee.first_name[0]}{employee.last_name[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{employee.first_name} {employee.last_name}</p>
                          <p className="text-sm text-muted-foreground capitalize">
                            {employee.department} • {employee.designation || "Professional"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          {format(dob, "MMMM d")}
                        </span>
                        {isToday && (
                          <Badge className="bg-pink-500/10 text-pink-600 border-pink-500/20">
                            Today! 🎂
                          </Badge>
                        )}
                        {isPast && !isToday && (
                          <Badge variant="outline" className="text-muted-foreground">
                            Celebrated
                          </Badge>
                        )}
                        {!isPast && !isToday && (
                          <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">
                            Upcoming
                          </Badge>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DepartmentPage>
  );
}
