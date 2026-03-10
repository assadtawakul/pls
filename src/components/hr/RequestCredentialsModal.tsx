import { useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useEmployees } from "@/hooks/useEmployees";
import { useHRCredentialRequests } from "@/hooks/useHRCredentialRequests";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";

interface RequestCredentialsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RequestCredentialsModal({
  open,
  onOpenChange,
}: RequestCredentialsModalProps) {
  const { employees } = useEmployees();
  const { createRequest } = useHRCredentialRequests();
  const { employee: currentEmployee } = useCurrentEmployee();
  
  const [employeeName, setEmployeeName] = useState("");
  const [designation, setDesignation] = useState("");
  const [managerName, setManagerName] = useState("");
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast.error("Please upload an image file");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size must be less than 5MB");
        return;
      }
      setIdCardFile(file);
    }
  };

  const uploadIdCard = async (): Promise<string | undefined> => {
    if (!idCardFile) return undefined;

    setIsUploading(true);
    try {
      const fileExt = idCardFile.name.split(".").pop();
      const fileName = `id-cards/${Date.now()}-${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("employee-documents")
        .upload(fileName, idCardFile);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("employee-documents").getPublicUrl(fileName);
      return data.publicUrl;
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error("Failed to upload ID card");
      return undefined;
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!employeeName.trim() || !designation.trim() || !managerName.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsSubmitting(true);
    try {
      const idCardUrl = await uploadIdCard();

      await createRequest.mutateAsync({
        employee_name: employeeName,
        designation,
        manager_name: managerName,
        id_card_url: idCardUrl,
        requested_by: currentEmployee?.id,
      });

      toast.success("Credential request submitted");
      onOpenChange(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || "Failed to submit request");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setEmployeeName("");
    setDesignation("");
    setManagerName("");
    setIdCardFile(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request Credentials</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="employeeName">Employee Name *</Label>
            <Input
              id="employeeName"
              placeholder="Enter employee name"
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="designation">Designation *</Label>
            <Select value={designation} onValueChange={setDesignation}>
              <SelectTrigger>
                <SelectValue placeholder="Select designation..." />
              </SelectTrigger>
              <SelectContent>
                {employees?.map((emp) => emp.designation).filter((d, i, arr) => d && arr.indexOf(d) === i).map((d) => (
                  <SelectItem key={d!} value={d!}>{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Manager *</Label>
            <Select value={managerName} onValueChange={setManagerName}>
              <SelectTrigger>
                <SelectValue placeholder="Select manager..." />
              </SelectTrigger>
              <SelectContent>
                {employees?.filter(emp => 
                  ["project_manager", "engagement_manager", "team_lead"].includes(emp.employee_role || "")
                ).map((emp) => (
                  <SelectItem key={emp.id} value={`${emp.first_name} ${emp.last_name}`}>
                    {emp.first_name} {emp.last_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="idCard">Upload ID Card</Label>
            <div className="flex items-center gap-2">
              <Input
                id="idCard"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="flex-1"
              />
              {idCardFile && (
                <span className="text-sm text-muted-foreground truncate max-w-[150px]">
                  {idCardFile.name}
                </span>
              )}
            </div>
            {idCardFile && (
              <p className="text-xs text-muted-foreground">
                Selected: {idCardFile.name} ({(idCardFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || isUploading}>
            {isSubmitting || isUploading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {isUploading ? "Uploading..." : "Submitting..."}
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Submit Request
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
