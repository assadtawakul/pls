import { useState, useMemo } from "react";
import { Star, Trophy, Sparkles, CheckCircle, Filter } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStarsOfMonth } from "@/hooks/useStarsOfMonth";
import { useStarAcknowledgments } from "@/hooks/useStarAcknowledgments";
import { Skeleton } from "@/components/ui/skeleton";
import { format, parse } from "date-fns";

export default function EmployeeStars() {
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState<string>("all");
  const [selectedYear, setSelectedYear] = useState<string>(String(currentDate.getFullYear()));
  const { stars, isLoading } = useStarsOfMonth();
  const { acknowledgedIds } = useStarAcknowledgments();

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatMonth = (monthStr: string) => {
    try {
      const date = parse(monthStr, "yyyy-MM", new Date());
      return format(date, "MMMM yyyy");
    } catch {
      return monthStr;
    }
  };

  // Get available years from stars data
  const availableYears = useMemo(() => {
    const years = new Set(stars.map(s => s.month.split("-")[0]));
    const currentYear = new Date().getFullYear();
    // Add current year and 2 previous years as default options
    [currentYear, currentYear - 1, currentYear - 2].forEach(y => years.add(String(y)));
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [stars]);

  // Filter stars based on selected month and year
  const filteredStars = useMemo(() => {
    return stars.filter(star => {
      const [starYear, starMonth] = star.month.split("-");
      const yearMatch = starYear === selectedYear;
      const monthMatch = selectedMonth === "all" || starMonth === selectedMonth;
      return yearMatch && monthMatch;
    });
  }, [stars, selectedMonth, selectedYear]);

  // Sort by month descending, get current month's star
  const sortedFilteredStars = [...filteredStars].sort((a, b) => b.month.localeCompare(a.month));
  
  // For the "This Month's Star" section, always show the most recent from all stars
  const allSortedStars = [...stars].sort((a, b) => b.month.localeCompare(a.month));
  const currentMonthStar = allSortedStars[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Stars of Month</h1>
        <p className="text-muted-foreground">Celebrate outstanding team members</p>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="All Months" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Months</SelectItem>
            {Array.from({ length: 12 }, (_, i) => {
              const monthNum = String(i + 1).padStart(2, "0");
              return (
                <SelectItem key={monthNum} value={monthNum}>
                  {format(new Date(2024, i, 1), "MMMM")}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <Select value={selectedYear} onValueChange={setSelectedYear}>
          <SelectTrigger className="w-[100px]">
            <SelectValue placeholder="Year" />
          </SelectTrigger>
          <SelectContent>
            {availableYears.map(year => (
              <SelectItem key={year} value={year}>{year}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-50 dark:from-yellow-950/20 dark:via-amber-950/20 dark:to-orange-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-500" />
              This Month's Star
            </CardTitle>
            <CardDescription>Team member recognized for exceptional performance</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center gap-4 py-4">
                <Skeleton className="h-16 w-16 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
            ) : currentMonthStar ? (
              <div className="flex flex-col sm:flex-row items-center gap-6 py-4">
                <div className="relative">
                  <div className="absolute -inset-1 bg-gradient-to-r from-yellow-400 to-amber-400 rounded-full blur-sm opacity-60" />
                  <Avatar className="relative h-20 w-20 border-4 border-white dark:border-gray-800 shadow-lg">
                    <AvatarImage src="" alt={currentMonthStar.employee_name} />
                    <AvatarFallback className="text-xl bg-gradient-to-br from-yellow-100 to-amber-100 dark:from-yellow-900 dark:to-amber-900 text-yellow-700 dark:text-yellow-300">
                      {getInitials(currentMonthStar.employee_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute -bottom-1 -right-1 bg-yellow-400 rounded-full p-1.5 shadow-lg">
                    <Star className="h-4 w-4 text-white fill-white" />
                  </div>
                </div>
                <div className="text-center sm:text-left space-y-2 flex-1">
                  <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                    <h3 className="text-xl font-semibold">{currentMonthStar.employee_name}</h3>
                    {acknowledgedIds.includes(currentMonthStar.id) && (
                      <Badge variant="outline" className="text-green-600 border-green-500">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Acknowledged
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground capitalize">
                    {currentMonthStar.department} Department
                  </p>
                  <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                    <Sparkles className="h-4 w-4 inline mr-1" />
                    {formatMonth(currentMonthStar.month)}
                  </p>
                  <p className="text-sm text-muted-foreground italic">
                    "{currentMonthStar.reason}"
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Star className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No stars announced yet</p>
                <p className="text-sm text-muted-foreground">Star performers will be featured here</p>
              </div>
            )}
          </CardContent>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {selectedMonth === "all" && selectedYear === String(currentDate.getFullYear()) 
              ? "Previous Stars" 
              : `Stars of ${selectedMonth === "all" ? "" : format(new Date(2024, Number(selectedMonth) - 1, 1), "MMMM ")}${selectedYear}`}
          </CardTitle>
          <CardDescription>
            {sortedFilteredStars.length} star{sortedFilteredStars.length !== 1 ? "s" : ""} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : sortedFilteredStars.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Star className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <p className="font-medium text-muted-foreground">No stars found for the selected period</p>
              <p className="text-sm text-muted-foreground mt-1">
                Try selecting a different month or year to view past star performers.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedFilteredStars.map((star) => (
                <div
                  key={star.id}
                  className="flex items-center gap-4 p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                >
                  <Avatar className="h-12 w-12">
                    <AvatarImage src="" alt={star.employee_name} />
                    <AvatarFallback className="bg-gradient-to-br from-yellow-100 to-amber-100 dark:from-yellow-900 dark:to-amber-900 text-yellow-700 dark:text-yellow-300">
                      {getInitials(star.employee_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium truncate">{star.employee_name}</p>
                      {acknowledgedIds.includes(star.id) && (
                        <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground capitalize">
                      {star.department} • {formatMonth(star.month)}
                    </p>
                  </div>
                  <Star className="h-5 w-5 text-yellow-500 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
