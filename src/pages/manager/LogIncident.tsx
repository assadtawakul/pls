import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIncidents } from "@/hooks/useIncidents";
import { toast } from "sonner";
import { AlertTriangle, Send } from "lucide-react";

const severityOptions = [
  { value: "low", label: "Low", color: "text-blue-500" },
  { value: "medium", label: "Medium", color: "text-amber-500" },
  { value: "high", label: "High", color: "text-orange-500" },
  { value: "critical", label: "Critical", color: "text-red-500" },
];

export default function ManagerLogIncident() {
  const { createIncident } = useIncidents();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState<string>("");

  const handleSubmit = async () => {
    if (!title.trim() || !severity) {
      toast.error("Please fill in the required fields");
      return;
    }

    try {
      await createIncident.mutateAsync({
        title: title.trim(),
        description: description.trim() || null,
        severity: severity as any,
      });
      
      setTitle("");
      setDescription("");
      setSeverity("");
      toast.success("Incident logged successfully and sent to Director");
    } catch (error) {
      toast.error("Failed to log incident");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Log Incident</h1>
        <p className="text-muted-foreground">
          Report incidents to the Director for review
        </p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <CardTitle className="text-lg">Report Incident</CardTitle>
          </div>
          <CardDescription>
            Log an incident that needs Director attention. The incident will appear in the Director's Incidents tab.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Incident Title *</label>
            <Input
              placeholder="Brief title describing the incident"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Severity *</label>
            <Select value={severity} onValueChange={setSeverity}>
              <SelectTrigger>
                <SelectValue placeholder="Select severity level" />
              </SelectTrigger>
              <SelectContent>
                {severityOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <span className={option.color}>{option.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea
              placeholder="Provide detailed information about the incident..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
            />
          </div>

          <Button 
            onClick={handleSubmit} 
            disabled={createIncident.isPending}
            className="w-full gap-2"
          >
            <Send className="h-4 w-4" />
            Submit Incident
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
