import { CalendarDays, Loader2, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { usePublicHolidays } from "@/hooks/usePublicHolidays";
import { CleanStatCard } from "@/components/ui/clean-stat-card";
import { CleanTable } from "@/components/ui/clean-table";
import { format, isPast, isFuture, isToday } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";

export default function DirectorPublicHoliday() {
  const { holidays, isLoading } = usePublicHolidays();

  const columns = [
    {
      key: "name" as const,
      header: "Holiday",
      render: (holiday: typeof holidays[0]) => (
        <div className="flex items-center gap-2">
          <span className="font-medium">{holiday.name}</span>
          {holiday.is_recurring && (
            <RefreshCw className="h-3 w-3 text-muted-foreground" />
          )}
        </div>
      ),
    },
    {
      key: "date" as const,
      header: "Date",
      render: (holiday: typeof holidays[0]) => {
        const date = new Date(holiday.date);
        const isPastDate = isPast(date) && !isToday(date);
        const isTodayDate = isToday(date);
        return (
          <div className="flex items-center gap-2">
            <span className={isPastDate ? "text-muted-foreground" : ""}>
              {format(date, "MMMM d, yyyy")}
            </span>
            {isTodayDate && <Badge variant="default">Today</Badge>}
            {isPastDate && <Badge variant="outline">Past</Badge>}
          </div>
        );
      },
    },
    {
      key: "description" as const,
      header: "Description",
      render: (holiday: typeof holidays[0]) => (
        <span className="text-muted-foreground">{holiday.description || "-"}</span>
      ),
    },
    {
      key: "is_recurring" as const,
      header: "Type",
      render: (holiday: typeof holidays[0]) => (
        <Badge variant={holiday.is_recurring ? "secondary" : "outline"}>
          {holiday.is_recurring ? "Annual" : "One-time"}
        </Badge>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const upcomingCount = holidays.filter((h) => isFuture(new Date(h.date)) || isToday(new Date(h.date))).length;
  const recurringCount = holidays.filter((h) => h.is_recurring).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Public Holidays</h1>
        <p className="text-muted-foreground">View public holidays for your organization</p>
      </div>

      {/* Info banner */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="py-3">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Note:</span> Public holidays are managed by the HR department. Contact HR to add or modify holidays.
          </p>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <CleanStatCard label="Total Holidays" value={holidays.length} icon={<CalendarDays className="h-5 w-5" />} />
        <CleanStatCard label="Upcoming" value={upcomingCount} color="success" icon={<CalendarDays className="h-5 w-5" />} />
        <CleanStatCard label="Annual" value={recurringCount} color="primary" icon={<RefreshCw className="h-5 w-5" />} />
      </div>

      {/* Table */}
      <CleanTable data={holidays} columns={columns} searchable={true} searchKey="name" />
    </div>
  );
}
