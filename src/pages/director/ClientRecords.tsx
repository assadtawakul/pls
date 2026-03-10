import { FileText } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DirectorClientRecords() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Client Records</h1>
        <p className="text-muted-foreground">Manage and view client records</p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Records Management
          </CardTitle>
          <CardDescription>Access and manage all client records</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Client records features coming soon...</p>
        </CardContent>
      </Card>
    </div>
  );
}
