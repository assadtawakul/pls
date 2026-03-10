import { useState, useCallback } from "react";
import { Plus, Search, MoreHorizontal, Pencil, Trash2, Loader2, Globe, Clock as ClockIcon } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useClients } from "@/hooks/useClients";
import { useCompanies } from "@/hooks/useCompanies";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { ClientTrendChart } from "@/components/clients/ClientTrendChart";
import { QuarterlyComparison } from "@/components/clients/QuarterlyComparison";
import { MonthlySummaryCards } from "@/components/clients/MonthlySummaryCards";
import { ClientFormFields, type ClientFormData } from "@/components/clients/ClientFormFields";

interface CompanyFormData {
  name: string;
  industry: string;
  status: string;
}
type ClientStatus = Database["public"]["Enums"]["client_status"];

const initialFormData: ClientFormData = {
  name: "",
  email: "",
  phone: "",
  type: "individual",
  country: "",
  city: "",
  address1: "",
  address2: "",
  zip_code: "",
  timezone: "",
  company_id: "",
  industry: "",
  status: "active",
  description: "",
};

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "America/Chicago",
  "Europe/London",
  "Europe/Paris",
  "Asia/Tokyo",
  "Asia/Shanghai",
  "Asia/Dubai",
  "Asia/Karachi",
  "Australia/Sydney",
];

function getStatusVariant(status: string): "default" | "secondary" | "outline" {
  switch (status) {
    case "active":
      return "default";
    case "prospect":
      return "secondary";
    case "inactive":
      return "outline";
    default:
      return "outline";
  }
}

export default function DirectorClients() {
  const { clients, stats, isLoading, createClient, updateClient, deleteClient } = useClients();
  const { companies, createCompany } = useCompanies();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isCreateCompanyOpen, setIsCreateCompanyOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [formData, setFormData] = useState<ClientFormData>(initialFormData);
  const [companyFormData, setCompanyFormData] = useState<CompanyFormData>({ name: "", industry: "", status: "active" });

  const industryData = Object.entries(stats.byIndustry).map(([name, value], index) => ({
    name,
    value,
    color: CHART_COLORS[index % CHART_COLORS.length],
  }));

  const filteredClients = clients.filter(
    (client) =>
      client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (client.company?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
      (client.industry?.toLowerCase() || "").includes(searchQuery.toLowerCase())
  );

  const handleInputChange = useCallback((field: keyof ClientFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleOpenCreateCompany = useCallback(() => {
    setIsCreateCompanyOpen(true);
  }, []);

  const resetForm = () => {
    setFormData(initialFormData);
    setSelectedClient(null);
  };

  const handleAddClient = async () => {
    if (!formData.name.trim()) {
      toast.error("Client name is required");
      return;
    }

    try {
      await createClient.mutateAsync({
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        industry: formData.industry || null,
        status: formData.status,
        notes: formData.description.trim() || null,
        company: null,
        // New fields will be handled via direct DB operations when types are updated
      });
      toast.success("Client added successfully");
      setIsAddDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("Failed to add client");
    }
  };

  const handleEditClick = (clientId: string) => {
    const client = clients.find((c) => c.id === clientId);
    if (client) {
      setFormData({
        name: client.name,
        email: client.email || "",
        phone: client.phone || "",
        type: "individual",
        country: "",
        city: "",
        address1: "",
        address2: "",
        zip_code: "",
        timezone: "",
        company_id: "",
        industry: client.industry || "",
        status: client.status,
        description: client.notes || "",
      });
      setSelectedClient(clientId);
      setIsEditDialogOpen(true);
    }
  };

  const handleUpdateClient = async () => {
    if (!selectedClient || !formData.name.trim()) {
      toast.error("Client name is required");
      return;
    }

    try {
      await updateClient.mutateAsync({
        id: selectedClient,
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        industry: formData.industry || null,
        status: formData.status,
        notes: formData.description.trim() || null,
      });
      toast.success("Client updated successfully");
      setIsEditDialogOpen(false);
      resetForm();
    } catch (error) {
      toast.error("Failed to update client");
    }
  };

  const handleDeleteClick = (clientId: string) => {
    setSelectedClient(clientId);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedClient) return;

    try {
      await deleteClient.mutateAsync(selectedClient);
      toast.success("Client deleted successfully");
      setIsDeleteDialogOpen(false);
      setSelectedClient(null);
    } catch (error) {
      toast.error("Failed to delete client");
    }
  };


  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Clients</h1>
        <p className="text-muted-foreground">
          Manage your client relationships and analytics
        </p>
      </div>

      <Tabs defaultValue="analytics" className="space-y-6">
        <TabsList>
          <TabsTrigger value="analytics">Client Analytics</TabsTrigger>
          <TabsTrigger value="records">Client Records</TabsTrigger>
        </TabsList>

        <TabsContent value="analytics" className="space-y-6">
          {/* Monthly Summary Cards */}
          <MonthlySummaryCards clients={clients} />

          {/* 12-Month Trend Chart */}
          <ClientTrendChart clients={clients} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quarterly Comparison */}
            <QuarterlyComparison clients={clients} />

            {/* Clients by Industry */}
            <Card>
              <CardHeader>
                <CardTitle>Clients by Industry</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  {industryData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={industryData}
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          dataKey="value"
                          label={({ name, percent }) =>
                            `${name} ${(percent * 100).toFixed(0)}%`
                          }
                        >
                          {industryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      No client data available
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="records" className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search clients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button onClick={() => { resetForm(); setIsAddDialogOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Client
            </Button>
          </div>

          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Industry</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      {searchQuery ? "No clients match your search" : "No clients yet. Add your first client!"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredClients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell className="font-medium">{client.name}</TableCell>
                      <TableCell>{client.email || "-"}</TableCell>
                      <TableCell>{client.phone || "-"}</TableCell>
                      <TableCell>{client.industry || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(client.status)}>
                          {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditClick(client.id)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleDeleteClick(client.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Client Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New Client</DialogTitle>
            <DialogDescription>
              Enter the details of your new client.
            </DialogDescription>
          </DialogHeader>
          <ClientFormFields
            formData={formData}
            onInputChange={handleInputChange}
            companies={companies}
            onCreateCompany={handleOpenCreateCompany}
            timezones={TIMEZONES}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddClient} disabled={createClient.isPending}>
              {createClient.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Client Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Client</DialogTitle>
            <DialogDescription>
              Update the client details.
            </DialogDescription>
          </DialogHeader>
          <ClientFormFields
            formData={formData}
            onInputChange={handleInputChange}
            companies={companies}
            onCreateCompany={handleOpenCreateCompany}
            timezones={TIMEZONES}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateClient} disabled={updateClient.isPending}>
              {updateClient.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Client</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this client? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteClient.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create Company Dialog */}
      <Dialog open={isCreateCompanyOpen} onOpenChange={setIsCreateCompanyOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Company</DialogTitle>
            <DialogDescription>
              Quickly add a new company. It will be auto-selected after creation.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="company_name">Company Name *</Label>
              <Input
                id="company_name"
                placeholder="Acme Corporation"
                value={companyFormData.name}
                onChange={(e) => setCompanyFormData(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="company_industry">Industry</Label>
              <Select
                value={companyFormData.industry || "none"}
                onValueChange={(value) => setCompanyFormData(prev => ({ ...prev, industry: value === "none" ? "" : value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Select Industry</SelectItem>
                  <SelectItem value="Technology">Technology</SelectItem>
                  <SelectItem value="Finance">Finance</SelectItem>
                  <SelectItem value="Healthcare">Healthcare</SelectItem>
                  <SelectItem value="Retail">Retail</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="company_status">Status</Label>
              <Select
                value={companyFormData.status}
                onValueChange={(value) => setCompanyFormData(prev => ({ ...prev, status: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateCompanyOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (!companyFormData.name.trim()) {
                  toast.error("Company name is required");
                  return;
                }
                try {
                  const newCompany = await createCompany.mutateAsync({
                    name: companyFormData.name.trim(),
                    industry: companyFormData.industry || null,
                    status: companyFormData.status,
                  });
                  handleInputChange("company_id", newCompany.id);
                  setIsCreateCompanyOpen(false);
                  setCompanyFormData({ name: "", industry: "", status: "active" });
                  toast.success("Company created successfully");
                } catch {
                  toast.error("Failed to create company");
                }
              }}
              disabled={createCompany.isPending}
            >
              {createCompany.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Company
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
