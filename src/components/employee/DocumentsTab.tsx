import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  FileText, Download, Eye, CheckCircle2, XCircle, 
  Clock, AlertCircle, File
} from "lucide-react";
import { format } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

type Document = Database["public"]["Tables"]["employee_documents"]["Row"];

interface DocumentsTabProps {
  documents: Document[];
  documentTypes: { value: string; label: string }[];
}

function getDocumentIcon(type: string) {
  switch (type) {
    case "id_proof":
    case "pan_card":
    case "passport":
      return FileText;
    default:
      return File;
  }
}

export function DocumentsTab({ documents, documentTypes }: DocumentsTabProps) {
  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <AlertCircle className="h-12 w-12 mb-4 opacity-50" />
        <p>No documents uploaded</p>
        <p className="text-sm">HR will upload necessary documents</p>
      </div>
    );
  }

  const getDocumentLabel = (type: string) => {
    return documentTypes.find(d => d.value === type)?.label || type;
  };

  return (
    <div className="space-y-4">
      {documents.map((doc) => {
        const Icon = getDocumentIcon(doc.document_type);
        
        return (
          <Card key={doc.id}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                {/* Icon */}
                <div className="flex-shrink-0">
                  <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                    doc.verified 
                      ? "bg-success/10 text-success" 
                      : "bg-muted text-muted-foreground"
                  }`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-foreground truncate">
                      {doc.file_name}
                    </h4>
                    {doc.verified ? (
                      <Badge variant="default" className="gap-1 bg-success text-success-foreground">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1">
                        <Clock className="h-3 w-3" />
                        Pending
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                    <span>{getDocumentLabel(doc.document_type)}</span>
                    <span>•</span>
                    <span>Uploaded {format(new Date(doc.uploaded_at), "MMM d, yyyy")}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(doc.file_url, "_blank")}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    asChild
                  >
                    <a href={doc.file_url} download={doc.file_name}>
                      <Download className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
