import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
  Briefcase,
  Calculator,
  Landmark,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useEmployees } from "@/hooks/useEmployees";

interface DepartmentOverviewProps {
  department: "ops" | "hr" | "accounts" | "finance";
}

const departmentConfig = {
  ops: {
    label: "Operations",
    icon: Briefcase,
    color: "text-chart-1",
    bgColor: "bg-chart-1/10",
  },
  hr: {
    label: "Human Resources",
    icon: Users,
    color: "text-chart-2",
    bgColor: "bg-chart-2/10",
  },
  accounts: {
    label: "Accounts",
    icon: Calculator,
    color: "text-chart-3",
    bgColor: "bg-chart-3/10",
  },
  finance: {
    label: "Finance",
    icon: Landmark,
    color: "text-chart-4",
    bgColor: "bg-chart-4/10",
  },
};

export default function DepartmentOverview({ department }: DepartmentOverviewProps) {
  const navigate = useNavigate();
  const { employees, isLoading } = useEmployees(department);
  const config = departmentConfig[department];
  const Icon = config.icon;

  const activeEmployees = employees.filter((e) => e.status === "active").length;
  const onLeaveEmployees = employees.filter((e) => e.status === "on_leave").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`h-12 w-12 rounded-lg ${config.bgColor} flex items-center justify-center`}>
            <Icon className={`h-6 w-6 ${config.color}`} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">{config.label}</h1>
            <p className="text-muted-foreground">Department Overview</p>
          </div>
        </div>
        <Button onClick={() => navigate(`/director/${department}/team`)}>
          <Users className="h-4 w-4 mr-2" />
          Manage Team
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Employees</p>
                <p className="text-2xl font-bold">{employees.length}</p>
              </div>
              <Users className={`h-8 w-8 ${config.color} opacity-50`} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active</p>
                <p className="text-2xl font-bold text-primary">{activeEmployees}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-primary opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">On Leave</p>
                <p className="text-2xl font-bold text-warning">{onLeaveEmployees}</p>
              </div>
              <Clock className="h-8 w-8 text-warning opacity-50" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Capacity</p>
                <p className="text-2xl font-bold">
                  {employees.length > 0 ? Math.round((activeEmployees / employees.length) * 100) : 0}%
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-muted-foreground opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button
              variant="outline"
              className="h-auto flex-col py-4"
              onClick={() => navigate(`/director/${department}/team`)}
            >
              <Users className="h-6 w-6 mb-2" />
              <span>View Team</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto flex-col py-4"
              onClick={() => navigate("/director/incidents")}
            >
              <AlertTriangle className="h-6 w-6 mb-2" />
              <span>Report Incident</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto flex-col py-4"
              onClick={() => navigate("/director/activity-feed")}
            >
              <Clock className="h-6 w-6 mb-2" />
              <span>Activity Feed</span>
            </Button>
            <Button
              variant="outline"
              className="h-auto flex-col py-4"
              onClick={() => navigate("/director/email-settings")}
            >
              <CheckCircle className="h-6 w-6 mb-2" />
              <span>Email Lists</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Employee List Preview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Team Members</CardTitle>
          <Badge variant="outline">{employees.length} members</Badge>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : employees.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="text-muted-foreground">No team members yet</p>
              <Button
                variant="link"
                onClick={() => navigate(`/director/${department}/team`)}
              >
                Add your first team member
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {employees.slice(0, 5).map((employee) => (
                <div
                  key={employee.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                >
                  <div>
                    <p className="font-medium">
                      {employee.first_name} {employee.last_name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {employee.designation || "No designation"}
                    </p>
                  </div>
                  <Badge
                    variant={employee.status === "active" ? "default" : "secondary"}
                  >
                    {employee.status}
                  </Badge>
                </div>
              ))}
              {employees.length > 5 && (
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => navigate(`/director/${department}/team`)}
                >
                  View all {employees.length} members
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
