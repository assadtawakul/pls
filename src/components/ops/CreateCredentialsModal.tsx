import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, X, Mail, Lock } from "lucide-react";
import { PREDEFINED_CREDENTIAL_TYPES, CredentialEntry } from "@/lib/credential-types";
import { useEmployees } from "@/hooks/useEmployees";
import { useHRCredentialRequests } from "@/hooks/useHRCredentialRequests";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";
import { toast } from "sonner";

interface CreateCredentialsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateCredentialsModal({ open, onOpenChange }: CreateCredentialsModalProps) {
  const { employees } = useEmployees();
  const { createRequest } = useHRCredentialRequests();
  const { employee: currentEmployee } = useCurrentEmployee();
  
  const [employeeName, setEmployeeName] = useState("");
  const [designation, setDesignation] = useState("");
  const [managerId, setManagerId] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [credentials, setCredentials] = useState<CredentialEntry[]>([]);
  const [customTypeName, setCustomTypeName] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);

  const managers = employees.filter(e => 
    e.employee_role === "engagement_manager" || 
    e.employee_role === "project_manager" ||
    e.employee_role === "team_lead"
  );

  const handleTypeToggle = (typeId: string) => {
    if (selectedTypes.includes(typeId)) {
      setSelectedTypes(prev => prev.filter(t => t !== typeId));
      setCredentials(prev => prev.filter(c => c.type !== typeId));
    } else {
      setSelectedTypes(prev => [...prev, typeId]);
      const typeInfo = PREDEFINED_CREDENTIAL_TYPES.find(t => t.id === typeId);
      setCredentials(prev => [...prev, {
        type: typeId,
        label: typeInfo?.label || typeId,
        email: "",
        password: "",
      }]);
    }
  };

  const handleAddCustomType = () => {
    if (!customTypeName.trim()) return;
    const customId = `custom_${Date.now()}`;
    setSelectedTypes(prev => [...prev, customId]);
    setCredentials(prev => [...prev, {
      type: customId,
      label: customTypeName.trim(),
      email: "",
      password: "",
      isCustom: true,
    }]);
    setCustomTypeName("");
    setShowCustomInput(false);
  };

  const handleRemoveCredential = (type: string) => {
    setSelectedTypes(prev => prev.filter(t => t !== type));
    setCredentials(prev => prev.filter(c => c.type !== type));
  };

  const handleCredentialChange = (type: string, field: "email" | "password", value: string) => {
    setCredentials(prev => prev.map(c => 
      c.type === type ? { ...c, [field]: value } : c
    ));
  };

  const handleSubmit = async () => {
    if (!employeeName.trim() || !designation.trim() || !managerId) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (credentials.length === 0) {
      toast.error("Please select at least one credential type");
      return;
    }

    // Check all credentials have values
    const incomplete = credentials.find(c => !c.email || !c.password);
    if (incomplete) {
      toast.error(`Please fill in email and password for ${incomplete.label}`);
      return;
    }

    try {
      const manager = employees.find(e => e.id === managerId);
      await createRequest.mutateAsync({
        employee_name: employeeName,
        designation,
        manager_name: manager ? `${manager.first_name} ${manager.last_name}` : "",
        requested_by: currentEmployee?.id,
      });
      
      toast.success("Credentials request sent to HR");
      resetForm();
      onOpenChange(false);
    } catch {
      toast.error("Failed to send credentials");
    }
  };

  const resetForm = () => {
    setEmployeeName("");
    setDesignation("");
    setManagerId("");
    setSelectedTypes([]);
    setCredentials([]);
    setCustomTypeName("");
    setShowCustomInput(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Credentials for HR</DialogTitle>
          <DialogDescription>
            Create credentials for a new employee. HR will be notified to complete the onboarding.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Employee Details */}
          <div className="space-y-4">
            <h4 className="font-medium">Employee Details</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Employee Name *</Label>
                <Input
                  value={employeeName}
                  onChange={(e) => setEmployeeName(e.target.value)}
                  placeholder="Full name"
                />
              </div>
              <div className="space-y-2">
                <Label>Designation *</Label>
                <Input
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Job title"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Manager *</Label>
              <Select value={managerId} onValueChange={setManagerId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select manager" />
                </SelectTrigger>
                <SelectContent>
                  {managers.map(m => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.first_name} {m.last_name} - {m.designation}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Credential Types Selection */}
          <div className="space-y-4">
            <h4 className="font-medium">Select Credential Types</h4>
            <div className="grid grid-cols-2 gap-3">
              {PREDEFINED_CREDENTIAL_TYPES.map(type => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => handleTypeToggle(type.id)}
                  className={`flex items-center gap-3 p-3 border rounded-lg transition-colors ${
                    selectedTypes.includes(type.id)
                      ? "border-primary bg-primary/5"
                      : "hover:border-muted-foreground/50"
                  }`}
                >
                  <Checkbox checked={selectedTypes.includes(type.id)} />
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
                <Button size="sm" onClick={handleAddCustomType}>Add</Button>
                <Button size="sm" variant="outline" onClick={() => setShowCustomInput(false)}>Cancel</Button>
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setShowCustomInput(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Custom Type
              </Button>
            )}
          </div>

          {/* Credential Details */}
          {credentials.length > 0 && (
            <div className="space-y-4">
              <h4 className="font-medium">Credential Details</h4>
              <div className="space-y-3">
                {credentials.map(cred => {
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
                          onClick={() => handleRemoveCredential(cred.type)}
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
                              onChange={(e) => handleCredentialChange(cred.type, "email", e.target.value)}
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
                              onChange={(e) => handleCredentialChange(cred.type, "password", e.target.value)}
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
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => { resetForm(); onOpenChange(false); }}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={createRequest.isPending}>
            {createRequest.isPending ? "Sending..." : "Send to HR"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
