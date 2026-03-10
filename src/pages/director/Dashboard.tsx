import { StatusOverview } from "@/components/director/dashboard/StatusOverview";
import { EngagementOverview } from "@/components/director/dashboard/EngagementOverview";
import { ProjectsOverview } from "@/components/director/dashboard/ProjectsOverview";
import { ActivityFeedWidget } from "@/components/director/dashboard/ActivityFeedWidget";
import { AdherenceMetrics } from "@/components/director/dashboard/AdherenceMetrics";
import { DashboardStatsRow } from "@/components/director/dashboard/DashboardStatsRow";

export default function DirectorDashboard() {
  return (
    <div className="space-y-6">
      {/* Header with gradient accent */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-primary/3 to-transparent rounded-2xl -z-10" />
        <div className="py-2">
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Real-time overview of your organization
          </p>
        </div>
      </div>

      {/* Stats Row - LemonSqueezy style with dividers */}
      <DashboardStatsRow />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Today's Status Overview with Date/Department Filters */}
        <StatusOverview />

        {/* Adherence Metrics */}
        <AdherenceMetrics />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Projects Overview */}
        <ProjectsOverview />

        {/* Activity Feed */}
        <ActivityFeedWidget />
      </div>

      {/* Employee Engagement Table with Department Filter */}
      <EngagementOverview />
    </div>
  );
}
