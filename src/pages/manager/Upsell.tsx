import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useClients } from "@/hooks/useClients";
import { useProjects } from "@/hooks/useProjects";
import { useUpsells } from "@/hooks/useUpsells";
import { toast } from "sonner";
import { format } from "date-fns";
import { TrendingUp, Send, History } from "lucide-react";

const engagementTypes = [
  { value: "fixed_scope_extension", label: "Fixed Scope Extension" },
  { value: "additional_hours", label: "Additional Hours" },
  { value: "change_request", label: "Change Request" },
  { value: "support_maintenance", label: "Support / Maintenance" },
  { value: "adhoc_work", label: "Ad-hoc Work" },
];

export default function ManagerUpsell() {
  const { clients } = useClients();
  const { projects } = useProjects();
  const { upsells, createUpsell, isLoading } = useUpsells();

  const [selectedClient, setSelectedClient] = useState<string>("");
  const [selectedProject, setSelectedProject] = useState<string>("");
  const [engagementType, setEngagementType] = useState<string>("");
  const [estimatedHours, setEstimatedHours] = useState<string>("");
  const [comments, setComments] = useState("");

  // Filter projects by selected client
  const filteredProjects = projects.filter(p => p.client_id === selectedClient);

  const handleSubmitUpsell = async () => {
    if (!selectedClient || !selectedProject || !engagementType || !estimatedHours) {
      toast.error("Please fill in all required fields");
      return;
    }

    const hours = parseInt(estimatedHours);
    if (isNaN(hours) || hours <= 0) {
      toast.error("Estimated hours must be greater than 0");
      return;
    }

    try {
      await createUpsell.mutateAsync({
        client_id: selectedClient,
        project_id: selectedProject,
        engagement_type: engagementType,
        estimated_hours: hours,
        comments: comments.trim() || null,
      });
      
      // Reset form
      setSelectedClient("");
      setSelectedProject("");
      setEngagementType("");
      setEstimatedHours("");
      setComments("");
      toast.success("Upsell submitted successfully");
    } catch (error) {
      toast.error("Failed to submit upsell");
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      approved: "default",
      rejected: "destructive",
    };
    return <Badge variant={variants[status] || "outline"}>{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Upsell</h1>
        <p className="text-muted-foreground">
          Submit and track upsell opportunities
        </p>
      </div>

      <Tabs defaultValue="upsell" className="space-y-6">
        <TabsList>
          <TabsTrigger value="upsell" className="gap-2">
            <TrendingUp className="h-4 w-4" />
            Upsell
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            Upsell History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upsell">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Submit Upsell</CardTitle>
              <CardDescription>
                Create a new upsell entry for a client project
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Client *</label>
                  <Select value={selectedClient} onValueChange={(v) => {
                    setSelectedClient(v);
                    setSelectedProject("");
                  }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Project *</label>
                  <Select 
                    value={selectedProject} 
                    onValueChange={setSelectedProject}
                    disabled={!selectedClient}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select project" />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredProjects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Engagement Type *</label>
                  <Select value={engagementType} onValueChange={setEngagementType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select engagement type" />
                    </SelectTrigger>
                    <SelectContent>
                      {engagementTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Enter Estimated Hours *</label>
                  <Input
                    type="number"
                    placeholder="e.g., 40"
                    value={estimatedHours}
                    onChange={(e) => setEstimatedHours(e.target.value)}
                    min="1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Comments</label>
                <Textarea
                  placeholder="Describe the upsell reason, scope details, or client request context..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={4}
                />
              </div>

              <Button 
                onClick={handleSubmitUpsell} 
                disabled={createUpsell.isPending}
                className="w-full gap-2"
              >
                <Send className="h-4 w-4" />
                Submit Upsell
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Upsell History</CardTitle>
              <CardDescription>
                View all submitted upsell entries
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading upsells...
                </div>
              ) : upsells.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No upsells submitted yet
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Client</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Hours</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {upsells.map((upsell: any) => (
                      <TableRow key={upsell.id}>
                        <TableCell className="font-medium">
                          {upsell.client?.name || "—"}
                        </TableCell>
                        <TableCell>{upsell.project?.name || "—"}</TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {engagementTypes.find(t => t.value === upsell.engagement_type)?.label || upsell.engagement_type}
                          </Badge>
                        </TableCell>
                        <TableCell>{upsell.estimated_hours} hrs</TableCell>
                        <TableCell>{getStatusBadge(upsell.status)}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {format(new Date(upsell.created_at), "MMM d, yyyy")}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
