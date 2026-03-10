import { useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Building2,
  FolderKanban,
  Calendar,
  Code,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useClients } from "@/hooks/useClients";
import { useProjects } from "@/hooks/useProjects";
import { useEmployees } from "@/hooks/useEmployees";
import { useResourceRequests } from "@/hooks/useResourceRequests";
import { useCurrentEmployee } from "@/hooks/useCurrentEmployee";

const TECH_CATEGORIES = [
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend" },
  { value: "database", label: "Database" },
  { value: "devops", label: "DevOps" },
  { value: "mobile", label: "Mobile" },
  { value: "qa", label: "QA" },
  { value: "fullstack", label: "Full Stack" },
];

const PRIORITY_OPTIONS = [
  { value: "high", label: "High", description: "Urgent - needed ASAP" },
  { value: "medium", label: "Medium", description: "Standard timeline" },
  { value: "low", label: "Low", description: "Flexible timing" },
];

interface ResourceRequestWizardProps {
  onClose: () => void;
}

export default function ResourceRequestWizard({ onClose }: ResourceRequestWizardProps) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    clientType: "existing" as "existing" | "new",
    clientId: "",
    clientNameManual: "",
    projectType: "existing" as "existing" | "new",
    projectId: "",
    projectNameManual: "",
    dateRequired: "",
    priority: "medium",
    notes: "",
    technologyCategory: "",
    technologies: [] as string[],
    techInput: "",
    isReplacement: false,
    replacementEmployeeId: "",
    durationWeeks: "",
  });

  const { clients } = useClients();
  const { projects } = useProjects();
  const { employees } = useEmployees();
  const { createRequest } = useResourceRequests();
  const { employee: currentEmployee } = useCurrentEmployee();

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const addTechnology = () => {
    if (formData.techInput.trim() && !formData.technologies.includes(formData.techInput.trim())) {
      updateField("technologies", [...formData.technologies, formData.techInput.trim()]);
      updateField("techInput", "");
    }
  };

  const removeTechnology = (tech: string) => {
    updateField("technologies", formData.technologies.filter(t => t !== tech));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTechnology();
    }
  };

  const canProceedStep1 = () => {
    const hasClient = formData.clientType === "existing" ? formData.clientId : formData.clientNameManual;
    const hasProject = formData.projectType === "existing" ? formData.projectId : formData.projectNameManual;
    return hasClient && hasProject && formData.dateRequired && formData.priority;
  };

  const canProceedStep2 = () => {
    return formData.technologyCategory && formData.technologies.length > 0;
  };

  const handleSubmit = async () => {
    if (!currentEmployee) return;

    await createRequest.mutateAsync({
      client_id: formData.clientType === "existing" ? formData.clientId : null,
      client_name_manual: formData.clientType === "new" ? formData.clientNameManual : null,
      project_id: formData.projectType === "existing" ? formData.projectId : null,
      project_name_manual: formData.projectType === "new" ? formData.projectNameManual : null,
      technology_category: formData.technologyCategory,
      technologies: formData.technologies,
      is_replacement: formData.isReplacement,
      replacement_employee_id: formData.isReplacement ? formData.replacementEmployeeId || null : null,
      requested_by: currentEmployee.id,
      date_required: formData.dateRequired,
      duration_weeks: formData.durationWeeks ? parseInt(formData.durationWeeks) : null,
      priority: formData.priority,
      notes: formData.notes || null,
    });

    onClose();
  };

  // Filter projects by selected client
  const filteredProjects = formData.clientId
    ? projects.filter(p => p.client_id === formData.clientId)
    : projects;

  return (
    <div className="space-y-6">
      {/* Step Indicator */}
      <div className="flex items-center gap-2">
        <div className={`flex items-center justify-center h-8 w-8 rounded-full text-sm font-medium ${
          step >= 1 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
        }`}>
          1
        </div>
        <div className={`flex-1 h-1 rounded ${step >= 2 ? "bg-primary" : "bg-muted"}`} />
        <div className={`flex items-center justify-center h-8 w-8 rounded-full text-sm font-medium ${
          step >= 2 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
        }`}>
          2
        </div>
      </div>

      {/* Step 1: Basic Requirements */}
      {step === 1 && (
        <div className="space-y-6">
          <h3 className="text-lg font-medium flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Basic Requirements
          </h3>

          {/* Client Selection */}
          <div className="space-y-3">
            <Label>Client</Label>
            <RadioGroup
              value={formData.clientType}
              onValueChange={(v) => updateField("clientType", v)}
              className="flex gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="existing" id="client-existing" />
                <Label htmlFor="client-existing" className="font-normal cursor-pointer">From list</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="new" id="client-new" />
                <Label htmlFor="client-new" className="font-normal cursor-pointer">Not yet on PLS</Label>
              </div>
            </RadioGroup>
            {formData.clientType === "existing" ? (
              <Select value={formData.clientId} onValueChange={(v) => updateField("clientId", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                placeholder="Enter client name"
                value={formData.clientNameManual}
                onChange={(e) => updateField("clientNameManual", e.target.value)}
              />
            )}
          </div>

          {/* Project Selection */}
          <div className="space-y-3">
            <Label>Project</Label>
            <RadioGroup
              value={formData.projectType}
              onValueChange={(v) => updateField("projectType", v)}
              className="flex gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="existing" id="project-existing" />
                <Label htmlFor="project-existing" className="font-normal cursor-pointer">From list</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="new" id="project-new" />
                <Label htmlFor="project-new" className="font-normal cursor-pointer">Not yet on PLS</Label>
              </div>
            </RadioGroup>
            {formData.projectType === "existing" ? (
              <Select value={formData.projectId} onValueChange={(v) => updateField("projectId", v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a project" />
                </SelectTrigger>
                <SelectContent>
                  {filteredProjects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                placeholder="Enter project name"
                value={formData.projectNameManual}
                onChange={(e) => updateField("projectNameManual", e.target.value)}
              />
            )}
          </div>

          {/* Date Required */}
          <div className="space-y-2">
            <Label>Date Required</Label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="date"
                className="pl-10"
                value={formData.dateRequired}
                onChange={(e) => updateField("dateRequired", e.target.value)}
              />
            </div>
          </div>

          {/* Priority */}
          <div className="space-y-3">
            <Label>Priority</Label>
            <RadioGroup
              value={formData.priority}
              onValueChange={(v) => updateField("priority", v)}
              className="grid grid-cols-3 gap-3"
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <div key={opt.value} className="relative">
                  <RadioGroupItem
                    value={opt.value}
                    id={`priority-${opt.value}`}
                    className="peer sr-only"
                  />
                  <Label
                    htmlFor={`priority-${opt.value}`}
                    className="flex flex-col items-center justify-center rounded-lg border-2 border-muted bg-popover p-3 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary cursor-pointer"
                  >
                    <span className="font-medium">{opt.label}</span>
                    <span className="text-xs text-muted-foreground">{opt.description}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Notes (Optional)</Label>
            <Textarea
              placeholder="Any additional requirements or context..."
              value={formData.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              rows={3}
            />
          </div>
        </div>
      )}

      {/* Step 2: Resource Details */}
      {step === 2 && (
        <div className="space-y-6">
          <h3 className="text-lg font-medium flex items-center gap-2">
            <Code className="h-5 w-5" />
            Resource Details
          </h3>

          {/* Technology Category */}
          <div className="space-y-2">
            <Label>Technology Category</Label>
            <Select
              value={formData.technologyCategory}
              onValueChange={(v) => updateField("technologyCategory", v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {TECH_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Technologies */}
          <div className="space-y-2">
            <Label>Required Technologies</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Add technology (press Enter)"
                value={formData.techInput}
                onChange={(e) => updateField("techInput", e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <Button type="button" variant="outline" onClick={addTechnology}>
                Add
              </Button>
            </div>
            {formData.technologies.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.technologies.map((tech) => (
                  <Badge
                    key={tech}
                    variant="secondary"
                    className="cursor-pointer hover:bg-destructive/20"
                    onClick={() => removeTechnology(tech)}
                  >
                    {tech} ×
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Is Replacement */}
          <div className="space-y-3">
            <Label>Is this a replacement?</Label>
            <RadioGroup
              value={formData.isReplacement ? "yes" : "no"}
              onValueChange={(v) => updateField("isReplacement", v === "yes")}
              className="flex gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="no" id="replace-no" />
                <Label htmlFor="replace-no" className="font-normal cursor-pointer">No, new resource</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="yes" id="replace-yes" />
                <Label htmlFor="replace-yes" className="font-normal cursor-pointer">Yes, replacing someone</Label>
              </div>
            </RadioGroup>
            {formData.isReplacement && (
              <Select
                value={formData.replacementEmployeeId}
                onValueChange={(v) => updateField("replacementEmployeeId", v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select employee being replaced" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label>Duration (weeks, optional)</Label>
            <Input
              type="number"
              placeholder="e.g., 12"
              value={formData.durationWeeks}
              onChange={(e) => updateField("durationWeeks", e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between pt-4 border-t">
        {step === 1 ? (
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        ) : (
          <Button variant="outline" onClick={() => setStep(1)}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
        )}

        {step === 1 ? (
          <Button onClick={() => setStep(2)} disabled={!canProceedStep1()}>
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={!canProceedStep2() || createRequest.isPending}
          >
            {createRequest.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : null}
            Submit Request
          </Button>
        )}
      </div>
    </div>
  );
}
