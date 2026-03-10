import { useState } from "react";
import {
  Clock,
  User,
  Calendar,
  Filter,
  LogIn,
  LogOut,
  Coffee,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

// Mock data
const activityData = [
  {
    id: "1",
    type: "check_in",
    description: "John Smith checked in",
    employee: "John Smith",
    department: "Ops",
    timestamp: "2024-01-15T09:00:00Z",
  },
  {
    id: "2",
    type: "break_start",
    description: "Sarah Johnson started break",
    employee: "Sarah Johnson",
    department: "HR",
    timestamp: "2024-01-15T10:30:00Z",
  },
  {
    id: "3",
    type: "incident",
    description: "New incident reported: System Downtime",
    employee: "Mike Chen",
    department: "Ops",
    timestamp: "2024-01-15T10:45:00Z",
  },
  {
    id: "4",
    type: "check_out",
    description: "Emily Davis checked out early",
    employee: "Emily Davis",
    department: "Finance",
    timestamp: "2024-01-15T15:00:00Z",
  },
  {
    id: "5",
    type: "leave_request",
    description: "Alex Wilson requested leave for Jan 20-22",
    employee: "Alex Wilson",
    department: "Accounts",
    timestamp: "2024-01-15T11:20:00Z",
  },
  {
    id: "6",
    type: "check_in",
    description: "David Brown checked in late",
    employee: "David Brown",
    department: "Ops",
    timestamp: "2024-01-15T09:45:00Z",
  },
  {
    id: "7",
    type: "break_end",
    description: "Sarah Johnson ended break",
    employee: "Sarah Johnson",
    department: "HR",
    timestamp: "2024-01-15T11:00:00Z",
  },
  {
    id: "8",
    type: "check_in",
    description: "Lisa Anderson checked in",
    employee: "Lisa Anderson",
    department: "Finance",
    timestamp: "2024-01-15T08:55:00Z",
  },
];

function getActivityIcon(type: string) {
  switch (type) {
    case "check_in":
      return <LogIn className="h-4 w-4 text-primary" />;
    case "check_out":
      return <LogOut className="h-4 w-4 text-muted-foreground" />;
    case "break_start":
    case "break_end":
      return <Coffee className="h-4 w-4 text-warning" />;
    case "incident":
      return <AlertCircle className="h-4 w-4 text-destructive" />;
    case "leave_request":
      return <FileText className="h-4 w-4 text-info" />;
    default:
      return <Clock className="h-4 w-4 text-muted-foreground" />;
  }
}

function getActivityBadgeVariant(type: string): "default" | "secondary" | "destructive" | "outline" {
  switch (type) {
    case "check_in":
      return "default";
    case "check_out":
      return "outline";
    case "break_start":
    case "break_end":
      return "secondary";
    case "incident":
      return "destructive";
    case "leave_request":
      return "secondary";
    default:
      return "outline";
  }
}

function formatTime(timestamp: string) {
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(timestamp: string) {
  return new Date(timestamp).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function DirectorActivityFeed() {
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");

  const filteredActivities = activityData
    .filter((activity) => {
      const matchesType = typeFilter === "all" || activity.type === typeFilter;
      const matchesDepartment =
        departmentFilter === "all" || activity.department === departmentFilter;
      return matchesType && matchesDepartment;
    })
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

  const activityTypes = [...new Set(activityData.map((a) => a.type))];
  const departments = [...new Set(activityData.map((a) => a.department))];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Activity Feed</h1>
        <p className="text-muted-foreground">
          Chronological stream of organizational activities
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Activity Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {activityTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-[160px]"
            />
            {(typeFilter !== "all" || departmentFilter !== "all" || dateFilter) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setTypeFilter("all");
                  setDepartmentFilter("all");
                  setDateFilter("");
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Activity Feed */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Recent Activity</CardTitle>
            <Badge variant="outline">{filteredActivities.length} items</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-4">
              {filteredActivities.map((activity, index) => (
                <div
                  key={activity.id}
                  className="flex gap-4 p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-shrink-0 mt-1">
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                      {getActivityIcon(activity.type)}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-foreground">
                          {activity.description}
                        </p>
                        <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                          <User className="h-3 w-3" />
                          <span>{activity.employee}</span>
                          <span className="text-muted-foreground/50">•</span>
                          <span>{activity.department}</span>
                        </div>
                      </div>
                      <Badge variant={getActivityBadgeVariant(activity.type)}>
                        {activity.type.replace("_", " ")}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>{formatDate(activity.timestamp)}</span>
                      <Clock className="h-3 w-3 ml-2" />
                      <span>{formatTime(activity.timestamp)}</span>
                    </div>
                  </div>
                </div>
              ))}

              {filteredActivities.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No activities found matching your filters.</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
