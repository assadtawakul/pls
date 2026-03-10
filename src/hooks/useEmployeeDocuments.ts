import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "./useUserOrganization";
import type { Database } from "@/integrations/supabase/types";

type EmployeeDocument = Database["public"]["Tables"]["employee_documents"]["Row"];

const DOCUMENT_TYPES = [
  { value: "id_proof", label: "ID Proof" },
  { value: "address_proof", label: "Address Proof" },
  { value: "resume", label: "Resume/CV" },
  { value: "education_certificate", label: "Education Certificate" },
  { value: "experience_letter", label: "Experience Letter" },
  { value: "bank_details", label: "Bank Details" },
  { value: "passport", label: "Passport" },
  { value: "pan_card", label: "PAN Card" },
  { value: "other", label: "Other" },
];

export function useEmployeeDocuments(employeeId?: string) {
  const { organization } = useUserOrganization();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["employee-documents", organization?.id, employeeId],
    queryFn: async () => {
      if (!organization?.id || !employeeId) return [];

      const { data, error } = await supabase
        .from("employee_documents")
        .select("*")
        .eq("organization_id", organization.id)
        .eq("employee_id", employeeId)
        .order("uploaded_at", { ascending: false });

      if (error) throw error;
      return data as EmployeeDocument[];
    },
    enabled: !!organization?.id && !!employeeId,
  });

  const uploadDocument = useMutation({
    mutationFn: async ({
      employeeId,
      documentType,
      file,
    }: {
      employeeId: string;
      documentType: string;
      file: File;
    }) => {
      if (!organization?.id) throw new Error("No organization");

      // Upload file to storage
      const fileExt = file.name.split(".").pop();
      const fileName = `${employeeId}/${documentType}_${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("employee-documents")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("employee-documents")
        .getPublicUrl(fileName);

      // Create document record
      const { data, error } = await supabase
        .from("employee_documents")
        .insert({
          employee_id: employeeId,
          organization_id: organization.id,
          document_type: documentType,
          file_name: file.name,
          file_url: urlData.publicUrl,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-documents"] });
    },
  });

  const verifyDocument = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase
        .from("employee_documents")
        .update({ verified: true })
        .eq("id", id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-documents"] });
    },
  });

  const deleteDocument = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("employee_documents").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employee-documents"] });
    },
  });

  return {
    documents: query.data || [],
    isLoading: query.isLoading,
    error: query.error,
    documentTypes: DOCUMENT_TYPES,
    uploadDocument,
    verifyDocument,
    deleteDocument,
  };
}
