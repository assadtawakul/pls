import { useState } from "react";
import { KeyRound, Check, X, Clock, Search, User, Mail, Lock, Send, Plus } from "lucide-react";
import DepartmentPage from "../DepartmentPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useEmployees } from "@/hooks/useEmployees";
import { useCredentialRequests, CREDENTIAL_TYPES } from "@/hooks/useCredentialRequests";
import { useHRCredentialRequests } from "@/hooks/useHRCredentialRequests";
import { PREDEFINED_CREDENTIAL_TYPES, CredentialEntry } from "@/lib/credential-types";
import { CreateCredentialsModal } from "@/components/ops/CreateCredentialsModal";
import { toast } from "sonner";
import { format } from "date-fns";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function OpsCredentialRequest() {
  const { employees } = useEmployees();
  const { requests, pendingRequests, isLoading, approveRequest, rejectRequest } = useCredentialRequests();
  const { requests: hrRequests, isLoading: hrLoading, respondWithCredentials } = useHRCredentialRequests();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("pending");
  const [reviewingRequest, setReviewingRequest] = useState<typeof requests[0] | null>(null);
  const [reviewAction, setReviewAction] = useState<"approve" | "reject" | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");

  // Create Credentials Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // HR Request response state with multi-credential support
  const [respondingHR, setRespondingHR] = useState<typeof hrRequests[0] | null>(null);
  const [selectedCredTypes, setSelectedCredTypes] = useState<string[]>([]);
  const [credentialEntries, setCredentialEntries] = useState<CredentialEntry[]>([]);
  const [customTypeName, setCustomTypeName] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);

  const getEmployeeName = (employeeId: string) => {
    const emp = employees.find(e => e.id === employeeId);
    return emp ? `${emp.first_name} ${emp.last_name}` : "Unknown Employee";
  };

  const getEmployeeCode = (employeeId: string) => {
    const emp = employees.find(e => e.id === employeeId);
    return emp?.employee_code || "N/A";
  };

  const getCredentialLabel = (type: string) => {
    return CREDENTIAL_TYPES.find(t => t.value === type)?.label || type;
  };

  const filteredRequests = (activeTab === "pending" ? pendingRequests : requests.filter(r => r.status !== "pending"))
    .filter(req => {
      const empName = getEmployeeName(req.employee_id).toLowerCase();
      const empCode = getEmployeeCode(req.employee_id).toLowerCase();
      return empName.includes(searchQuery.toLowerCase()) || empCode.includes(searchQuery.toLowerCase());
    });

  const pendingHRRequests = hrRequests.filter(r => r.status === "pending");
  const processedHRRequests = hrRequests.filter(r => r.status !== "pending");

  const handleReview = async () => {
    if (!reviewingRequest || !reviewAction) return;

    try {
      if (reviewAction === "approve") {
        await approveRequest.mutateAsync({
          id: reviewingRequest.id,
          assigned_credentials: reviewNotes ? { notes: reviewNotes } : undefined,
        });
        toast.success("Request approved successfully");
      } else {
        await rejectRequest.mutateAsync({
          id: reviewingRequest.id,
          rejection_reason: reviewNotes || undefined,
        });
        toast.success("Request rejected");
      }
      setReviewingRequest(null);
      setReviewAction(null);
      setReviewNotes("");
    } catch {
      toast.error(`Failed to ${reviewAction} request`);
    }
  };

  // Multi-credential type handling
  const handleCredTypeToggle = (typeId: string) => {
    if (selectedCredTypes.includes(typeId)) {
      setSelectedCredTypes(prev => prev.filter(t => t !== typeId));
      setCredentialEntries(prev => prev.filter(c => c.type !== typeId));
    } else {
      setSelectedCredTypes(prev => [...prev, typeId]);
      const typeInfo = PREDEFINED_CREDENTIAL_TYPES.find(t => t.id === typeId);
      setCredentialEntries(prev => [...prev, {
        type: typeId,
        label: typeInfo?.label || typeId,
        email: "",
        password: "",
      }]);
    }
  };

  const handleAddCustomCredType = () => {
    if (!customTypeName.trim()) return;
    const customId = `custom_${Date.now()}`;
    setSelectedCredTypes(prev => [...prev, customId]);
    setCredentialEntries(prev => [...prev, {
      type: customId,
      label: customTypeName.trim(),
      email: "",
      password: "",
      isCustom: true,
    }]);
    setCustomTypeName("");
    setShowCustomInput(false);
  };

  const handleRemoveCredEntry = (type: string) => {
    setSelectedCredTypes(prev => prev.filter(t => t !== type));
    setCredentialEntries(prev => prev.filter(c => c.type !== type));
  };

  const handleCredEntryChange = (type: string, field: "email" | "password", value: string) => {
    setCredentialEntries(prev => prev.map(c => 
      c.type === type ? { ...c, [field]: value } : c
    ));
  };

  const handleHRResponse = async () => {
    if (!respondingHR) return;
    
    if (credentialEntries.length === 0) {
      toast.error("Please select at least one credential type");
      return;
    }

    const incomplete = credentialEntries.find(c => !c.email || !c.password);
    if (incomplete) {
      toast.error(`Please fill in email and password for ${incomplete.label}`);
      return;
    }

    try {
      // For now, send the first credential (will be enhanced with JSONB storage)
      const firstCred = credentialEntries[0];
      await respondWithCredentials.mutateAsync({
        id: respondingHR.id,
        provided_email: firstCred.email,
        provided_password: firstCred.password,
        notes: credentialEntries.length > 1 
          ? `Additional credentials: ${credentialEntries.slice(1).map(c => `${c.label}: ${c.email}`).join(", ")}`
          : undefined,
      });
      toast.success("Credentials sent to HR");
      resetHRResponseForm();
    } catch {
      toast.error("Failed to respond to HR request");
    }
  };

  const resetHRResponseForm = () => {
    setRespondingHR(null);
    setSelectedCredTypes([]);
    setCredentialEntries([]);
    setCustomTypeName("");
    setShowCustomInput(false);
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ReactNode }> = {
      pending: { variant: "secondary", icon: <Clock className="h-3 w-3 mr-1" /> },
      approved: { variant: "default", icon: <Check className="h-3 w-3 mr-1" /> },
      rejected: { variant: "destructive", icon: <X className="h-3 w-3 mr-1" /> },
      action_required: { variant: "default", icon: <Check className="h-3 w-3 mr-1" /> },
      completed: { variant: "default", icon: <Check className="h-3 w-3 mr-1" /> },
    };
    const config = variants[status] || variants.pending;
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        {config.icon}
        {status.replace("_", " ").charAt(0).toUpperCase() + status.replace("_", " ").slice(1)}
      </Badge>
    );
  };

  return (
    <DepartmentPage
      title="Credential Requests"
      description="Handle and process employee credential requests"
      icon={KeyRound}
      department="ops"
    >
      <div className="space-y-4">
        {/* Stats */}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-yellow-600">{pendingRequests.length}</div>
              <div className="text-sm text-muted-foreground">Pending Requests</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-green-600">
                {requests.filter(r => r.status === "approved").length}
              </div>
              <div className="text-sm text-muted-foreground">Approved</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-red-600">
                {requests.filter(r => r.status === "rejected").length}
              </div>
              <div className="text-sm text-muted-foreground">Rejected</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-blue-600">{pendingHRRequests.length}</div>
              <div className="text-sm text-muted-foreground">HR Requests</div>
            </CardContent>
          </Card>
        </div>

        {/* HR Requests */}
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row gap-4 justify-between">
                  <CardTitle>Credential Requests</CardTitle>
                  <div className="relative max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by employee..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="mb-4">
                    <TabsTrigger value="pending">
                      Pending ({pendingRequests.length})
                    </TabsTrigger>
                    <TabsTrigger value="processed">
                      Processed ({requests.filter(r => r.status !== "pending").length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="pending">
                    {isLoading ? (
                      <div className="text-center py-8 text-muted-foreground">Loading...</div>
                    ) : filteredRequests.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No pending credential requests
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredRequests.map((request) => (
                          <div
                            key={request.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-3"
                          >
                            <div className="flex items-start gap-3">
                              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                                <User className="h-5 w-5 text-muted-foreground" />
                              </div>
                              <div>
                                <div className="font-medium">{getEmployeeName(request.employee_id)}</div>
                                <div className="text-sm text-muted-foreground">
                                  {getEmployeeCode(request.employee_id)} • {format(new Date(request.created_at || new Date()), "MMM d, yyyy")}
                                </div>
                                <Badge variant="outline" className="mt-1">
                                  {getCredentialLabel(request.credential_type)}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-600 hover:text-red-700"
                                onClick={() => {
                                  setReviewingRequest(request);
                                  setReviewAction("reject");
                                }}
                              >
                                <X className="h-4 w-4 mr-1" />
                                Reject
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => {
                                  setReviewingRequest(request);
                                  setReviewAction("approve");
                                }}
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Approve
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="processed">
                    {isLoading ? (
                      <div className="text-center py-8 text-muted-foreground">Loading...</div>
                    ) : filteredRequests.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No processed requests
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {filteredRequests.map((request) => (
                          <div
                            key={request.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-3"
                          >
                            <div className="flex items-start gap-3">
                              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                                <User className="h-5 w-5 text-muted-foreground" />
                              </div>
                              <div>
                                <div className="font-medium">{getEmployeeName(request.employee_id)}</div>
                                <div className="text-sm text-muted-foreground">
                                  {getEmployeeCode(request.employee_id)} • {format(new Date(request.created_at || new Date()), "MMM d, yyyy")}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge variant="outline">
                                    {getCredentialLabel(request.credential_type)}
                                  </Badge>
                                  {getStatusBadge(request.status || "pending")}
                                </div>
                              </div>
                            </div>
                            {request.reviewed_at && (
                              <div className="text-sm text-muted-foreground">
                                Reviewed: {format(new Date(request.reviewed_at), "MMM d, yyyy")}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          {/* HR Requests */}
            <Card>
              <CardHeader>
                <CardTitle>HR Credential Requests</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="pending-hr">
                  <TabsList className="mb-4">
                    <TabsTrigger value="pending-hr">
                      Pending ({pendingHRRequests.length})
                    </TabsTrigger>
                    <TabsTrigger value="processed-hr">
                      Processed ({processedHRRequests.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="pending-hr">
                    {hrLoading ? (
                      <div className="text-center py-8 text-muted-foreground">Loading...</div>
                    ) : pendingHRRequests.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No pending HR requests
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {pendingHRRequests.map((request) => (
                          <div
                            key={request.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-3"
                          >
                            <div className="flex items-start gap-3">
                              <Avatar className="h-12 w-12">
                                <AvatarImage src={request.id_card_url || undefined} />
                                <AvatarFallback>
                                  {request.employee_name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium">{request.employee_name}</div>
                                <div className="text-sm text-muted-foreground">
                                  {request.designation} • Manager: {request.manager_name}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                  Requested: {format(new Date(request.requested_at || new Date()), "MMM d, yyyy")}
                                </div>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => setRespondingHR(request)}
                            >
                              <Send className="h-4 w-4 mr-1" />
                              Provide Credentials
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="processed-hr">
                    {hrLoading ? (
                      <div className="text-center py-8 text-muted-foreground">Loading...</div>
                    ) : processedHRRequests.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No processed HR requests
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {processedHRRequests.map((request) => (
                          <div
                            key={request.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-3"
                          >
                            <div className="flex items-start gap-3">
                              <Avatar className="h-12 w-12">
                                <AvatarImage src={request.id_card_url || undefined} />
                                <AvatarFallback>
                                  {request.employee_name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium">{request.employee_name}</div>
                                <div className="text-sm text-muted-foreground">
                                  {request.designation} • Manager: {request.manager_name}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  {getStatusBadge(request.status || "pending")}
                                  {request.provided_email && (
                                    <span className="text-xs text-muted-foreground">
                                      Email: {request.provided_email}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            {request.responded_at && (
                              <div className="text-sm text-muted-foreground">
                                Responded: {format(new Date(request.responded_at), "MMM d, yyyy")}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
      </div>
      {/* Review Dialog for Employee Requests */}
      <Dialog open={!!reviewingRequest && !!reviewAction} onOpenChange={() => { setReviewingRequest(null); setReviewAction(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewAction === "approve" ? "Approve" : "Reject"} Credential Request
            </DialogTitle>
          </DialogHeader>
          {reviewingRequest && (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Employee:</span>
                  <span className="font-medium">{getEmployeeName(reviewingRequest.employee_id)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Credential Type:</span>
                  <span>{getCredentialLabel(reviewingRequest.credential_type)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Requested:</span>
                  <span>{format(new Date(reviewingRequest.created_at || new Date()), "PPP")}</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Textarea
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder={`Add notes for ${reviewAction === "approve" ? "approval" : "rejection"}...`}
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setReviewingRequest(null); setReviewAction(null); }}>
              Cancel
            </Button>
            <Button
              onClick={handleReview}
              variant={reviewAction === "reject" ? "destructive" : "default"}
              disabled={approveRequest.isPending || rejectRequest.isPending}
            >
              {approveRequest.isPending || rejectRequest.isPending
                ? "Processing..."
                : reviewAction === "approve"
                ? "Approve Request"
                : "Reject Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* HR Credential Response Dialog with Multi-Type Support */}
      <Dialog open={!!respondingHR} onOpenChange={() => resetHRResponseForm()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Provide Credentials</DialogTitle>
          </DialogHeader>
          {respondingHR && (
            <div className="space-y-6">
              {/* Employee Info */}
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Employee Name:</span>
                  <span className="font-medium">{respondingHR.employee_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Designation:</span>
                  <span>{respondingHR.designation}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Manager:</span>
                  <span>{respondingHR.manager_name}</span>
                </div>
              </div>

              {/* Credential Type Selection with Logos */}
              <div className="space-y-3">
                <Label className="text-base font-medium">Select Credential Types</Label>
                <div className="grid grid-cols-2 gap-3">
                  {PREDEFINED_CREDENTIAL_TYPES.map(type => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => handleCredTypeToggle(type.id)}
                      className={`flex items-center gap-3 p-3 border rounded-lg transition-colors ${
                        selectedCredTypes.includes(type.id)
                          ? "border-primary bg-primary/5"
                          : "hover:border-muted-foreground/50"
                      }`}
                    >
                      <Checkbox checked={selectedCredTypes.includes(type.id)} />
                      <img src={type.logo} alt={type.label} className="h-8 w-8 object-contain" />
                      <div className="text-left">
                        <div className="font-medium text-sm">{type.label}</div>
                        <div className="text-xs text-muted-foreground">{type.description}</div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Add Custom Type */}
                {showCustomInput ? (
                  <div className="flex gap-2">
                    <Input
                      value={customTypeName}
                      onChange={(e) => setCustomTypeName(e.target.value)}
                      placeholder="Custom credential name"
                      className="flex-1"
                    />
                    <Button size="sm" onClick={handleAddCustomCredType}>Add</Button>
                    <Button size="sm" variant="outline" onClick={() => setShowCustomInput(false)}>Cancel</Button>
                  </div>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => setShowCustomInput(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Custom Type
                  </Button>
                )}
              </div>

              {/* Credential Details for Selected Types */}
              {credentialEntries.length > 0 && (
                <div className="space-y-3">
                  <Label className="text-base font-medium">Credential Details</Label>
                  {credentialEntries.map(cred => {
                    const typeInfo = PREDEFINED_CREDENTIAL_TYPES.find(t => t.id === cred.type);
                    return (
                      <div key={cred.type} className="p-4 border rounded-lg space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {typeInfo?.logo && (
                              <img src={typeInfo.logo} alt={cred.label} className="h-6 w-6 object-contain" />
                            )}
                            <span className="font-medium">{cred.label}</span>
                            {cred.isCustom && (
                              <span className="text-xs bg-muted px-2 py-0.5 rounded">Custom</span>
                            )}
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => handleRemoveCredEntry(cred.type)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Email</Label>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                type="email"
                                value={cred.email}
                                onChange={(e) => handleCredEntryChange(cred.type, "email", e.target.value)}
                                placeholder="email@example.com"
                                className="pl-10"
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Password</Label>
                            <div className="relative">
                              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                type="text"
                                value={cred.password}
                                onChange={(e) => handleCredEntryChange(cred.type, "password", e.target.value)}
                                placeholder="Temporary password"
                                className="pl-10"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => resetHRResponseForm()}>
              Cancel
            </Button>
            <Button
              onClick={handleHRResponse}
              disabled={respondWithCredentials.isPending || credentialEntries.length === 0}
            >
              {respondWithCredentials.isPending ? "Sending..." : "Send to HR"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Credentials Modal */}
      <CreateCredentialsModal 
        open={createModalOpen} 
        onOpenChange={setCreateModalOpen} 
      />
    </DepartmentPage>
  );
}
