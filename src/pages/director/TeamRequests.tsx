import { MessageSquare } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DirectorTeamRequests() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Team Requests</h1>
        <p className="text-muted-foreground">Review and manage team requests</p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Pending Requests
          </CardTitle>
          <CardDescription>View and process team member requests</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Team requests features coming soon...</p>
        </CardContent>
      </Card>
    </div>
  );
}
