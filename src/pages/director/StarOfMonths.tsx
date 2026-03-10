import { Star } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function DirectorStarOfMonths() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Star of Months</h1>
        <p className="text-muted-foreground">Recognize outstanding team members</p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            Monthly Recognition
          </CardTitle>
          <CardDescription>Nominate and celebrate star performers</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Star of the month features coming soon...</p>
        </CardContent>
      </Card>
    </div>
  );
}
