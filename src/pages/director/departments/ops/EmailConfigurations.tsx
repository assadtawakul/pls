import { useMemo, useState } from "react";
import {
  Mail,
  Loader2,
  Edit,
  Eye,
  Bell,
  BellOff,
  Code,
  Check,
  Sparkles,
  Wand2,
  FileCode2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TextareaWithCounter } from "@/components/ui/textarea-with-counter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEmailConfigurations, EmailConfiguration } from "@/hooks/useEmailConfigurations";
import { useToast } from "@/hooks/use-toast";
import {
  buildEmailPreviewDocument,
  buildGuidedEmailHtml,
  getEmailTypeDefinition,
  interpolatePlaceholders,
  stripHtmlToPlainText,
} from "@/lib/email-notification-catalog";

interface EditFormState {
  name: string;
  description: string;
  subject_template: string;
  body_template: string;
  is_enabled: boolean;
  introText: string;
  mainMessage: string;
  highlightTitle: string;
  highlightBody: string;
  closingText: string;
  ctaLabel: string;
  ctaUrl: string;
  extraHtml: string;
}

const emptyForm: EditFormState = {
  name: "",
  description: "",
  subject_template: "",
  body_template: "",
  is_enabled: true,
  introText: "",
  mainMessage: "",
  highlightTitle: "",
  highlightBody: "",
  closingText: "",
  ctaLabel: "",
  ctaUrl: "",
  extraHtml: "",
};

export default function OpsEmailConfigurations() {
  const { toast } = useToast();
  const { configurations, isLoading, toggleEnabled, upsertConfiguration } = useEmailConfigurations();
  const [editingConfig, setEditingConfig] = useState<EmailConfiguration | null>(null);
  const [previewConfig, setPreviewConfig] = useState<EmailConfiguration | null>(null);
  const [editorMode, setEditorMode] = useState<"guided" | "html">("guided");
  const [editForm, setEditForm] = useState<EditFormState>(emptyForm);

  const updateForm = <K extends keyof EditFormState>(field: K, value: EditFormState[K]) => {
    setEditForm((current) => ({ ...current, [field]: value }));
  };

  const handleEdit = (config: EmailConfiguration) => {
    const plainText = stripHtmlToPlainText(config.body_template || "");
    const isAttendanceEmail = ["check_in", "check_out"].includes(config.notification_type);
    setEditingConfig(config);
    setEditorMode(config.body_template ? "html" : "guided");
    setEditForm({
      name: config.name,
      description: config.description || "",
      subject_template: config.subject_template,
      body_template: config.body_template || "",
      is_enabled: config.is_enabled,
      introText: isAttendanceEmail ? "Dear {{employeeName}} ✨" : "Hi {{employeeName}},",
      mainMessage: plainText || (isAttendanceEmail
        ? "You’ve successfully updated your attendance in PLS using {{browserName}} {{browserVersion}}. We’re happy to keep your day moving beautifully."
        : "We just wanted to share a quick update with you from PLS."),
      highlightTitle: isAttendanceEmail ? "Today’s moment" : config.has_action_buttons ? "Quick action in PLS" : "Helpful summary",
      highlightBody: isAttendanceEmail
        ? "Date: {{date}}\nCheck-in: {{checkInTime}}\nCheck-out: {{checkOutTime}}"
        : config.has_action_buttons
          ? "You can approve or reject this directly from the email using the secure PLS action buttons."
          : "You can personalize this section with something warm, useful, and easy to scan.",
      closingText: isAttendanceEmail
        ? "Thank you!\nYour friends at PL 💙"
        : "Thank you for everything you do. We’re always happy to keep you updated.",
      ctaLabel: config.has_action_buttons ? "Open in PLS" : isAttendanceEmail ? "Open Dashboard" : "View in PLS",
      ctaUrl: "{{dashboardUrl}}",
      extraHtml: "",
    });
  };

  const closeDialogs = () => {
    setEditingConfig(null);
    setPreviewConfig(null);
    setEditForm(emptyForm);
    setEditorMode("guided");
  };

  const handleToggleEnabled = async (config: EmailConfiguration) => {
    try {
      await toggleEnabled.mutateAsync({
        notificationType: config.notification_type,
        enabled: !config.is_enabled,
      });
      toast({
        title: config.is_enabled ? "Email disabled" : "Email enabled",
        description: `${config.name} notifications ${config.is_enabled ? "will stop sending" : "are active again"}.`,
      });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const builderHtml = useMemo(
    () =>
      buildGuidedEmailHtml({
        introText: editForm.introText,
        mainMessage: editForm.mainMessage,
        highlightTitle: editForm.highlightTitle,
        highlightBody: editForm.highlightBody,
        closingText: editForm.closingText,
        ctaLabel: editForm.ctaLabel,
        ctaUrl: editForm.ctaUrl,
        extraHtml: editForm.extraHtml,
      }),
    [editForm],
  );

  const activePreviewConfig = editingConfig || previewConfig;
  const previewDefinition = activePreviewConfig ? getEmailTypeDefinition(activePreviewConfig.notification_type) : undefined;
  const previewBody = activePreviewConfig
    ? interpolatePlaceholders(
        editingConfig && editorMode === "guided"
          ? builderHtml
          : editingConfig
            ? editForm.body_template
            : previewConfig?.body_template || "",
        {
          ...(previewDefinition?.sampleData || {}),
          dashboardUrl: "https://plspro.lovable.app",
        },
      )
    : "";

  const previewHtml = activePreviewConfig
    ? buildEmailPreviewDocument({
        subject: interpolatePlaceholders(
          editingConfig ? editForm.subject_template : activePreviewConfig.subject_template,
          previewDefinition?.sampleData || {},
        ),
        bodyHtml: previewBody,
        hasActionButtons: activePreviewConfig.has_action_buttons,
      })
    : "";

  const handleSave = async () => {
    if (!editingConfig) return;

    try {
      await upsertConfiguration.mutateAsync({
        notification_type: editingConfig.notification_type,
        name: editForm.name,
        description: editForm.description,
        subject_template: editForm.subject_template,
        body_template: editorMode === "guided" ? builderHtml : editForm.body_template,
        is_enabled: editForm.is_enabled,
      });

      toast({ title: "Configuration saved", description: "This email type now uses your updated HTML template." });
      closeDialogs();
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const insertPlaceholder = (placeholder: string) => {
    if (editorMode === "guided") {
      updateForm("mainMessage", `${editForm.mainMessage}${editForm.mainMessage ? " " : ""}${placeholder}`);
      return;
    }

    updateForm("body_template", `${editForm.body_template}${editForm.body_template ? "\n" : ""}${placeholder}`);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const enabledCount = configurations.filter((config) => config.is_enabled).length;
  const actionableCount = configurations.filter((config) => config.has_action_buttons).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Mail className="h-6 w-6 text-primary" />
          Email Configurations
        </h1>
        <p className="text-muted-foreground">
          Create sweet, branded HTML emails with real PLS previews and one-click actions where needed.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{configurations.length}</p>
                <p className="text-sm text-muted-foreground">Total email types</p>
              </div>
              <Mail className="h-8 w-8 text-primary/20" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{enabledCount}</p>
                <p className="text-sm text-muted-foreground">Enabled in PLS</p>
              </div>
              <Bell className="h-8 w-8 text-success/30" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{actionableCount}</p>
                <p className="text-sm text-muted-foreground">One-click actions</p>
              </div>
              <Sparkles className="h-8 w-8 text-primary/20" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Email notification types</CardTitle>
          <CardDescription>The templates below now support guided HTML editing and real preview rendering.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Notification type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Experience</TableHead>
                <TableHead>Placeholders</TableHead>
                <TableHead className="text-center">Enabled</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {configurations.map((config) => (
                <TableRow key={config.id}>
                  <TableCell>
                    <div className="font-medium">{config.name}</div>
                    <div className="text-xs text-muted-foreground">{config.notification_type}</div>
                  </TableCell>
                  <TableCell className="max-w-[280px] text-sm text-muted-foreground">{config.description || "—"}</TableCell>
                  <TableCell>
                    {config.has_action_buttons ? (
                      <Badge variant="secondary" className="bg-accent text-accent-foreground">
                        Approve / Reject in PLS
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">
                        Friendly update
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex max-w-[260px] flex-wrap gap-1">
                      {config.available_placeholders.slice(0, 3).map((placeholder) => (
                        <Badge key={placeholder} variant="secondary" className="font-mono text-[11px]">
                          {placeholder}
                        </Badge>
                      ))}
                      {config.available_placeholders.length > 3 && (
                        <Badge variant="secondary" className="text-[11px]">
                          +{config.available_placeholders.length - 3}
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Switch
                      checked={config.is_enabled}
                      onCheckedChange={() => handleToggleEnabled(config)}
                      disabled={toggleEnabled.isPending}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" onClick={() => setPreviewConfig(config)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(config)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={!!editingConfig} onOpenChange={(open) => !open && closeDialogs()}>
        <DialogContent className="max-h-[92vh] max-w-7xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit HTML email configuration</DialogTitle>
            <DialogDescription>
              Customize the {editingConfig?.name} email with a guided builder or full HTML.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 py-4 xl:grid-cols-[1.15fr_0.85fr]">
            <div className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={editForm.name} onChange={(event) => updateForm("name", event.target.value)} />
                </div>
                <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3 md:mt-7">
                  {editForm.is_enabled ? <Bell className="h-4 w-4 text-primary" /> : <BellOff className="h-4 w-4 text-muted-foreground" />}
                  <div className="flex-1">
                    <p className="text-sm font-medium">Enable this email type</p>
                    <p className="text-xs text-muted-foreground">Disabled emails are skipped even if the workflow fires.</p>
                  </div>
                  <Switch checked={editForm.is_enabled} onCheckedChange={(checked) => updateForm("is_enabled", checked)} />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Input
                  value={editForm.description}
                  onChange={(event) => updateForm("description", event.target.value)}
                  placeholder="Briefly describe when this email is sent"
                />
              </div>

              <div className="space-y-2">
                <Label>Subject template</Label>
                <Input
                  value={editForm.subject_template}
                  onChange={(event) => updateForm("subject_template", event.target.value)}
                  placeholder="Warm, clear subject line"
                />
              </div>

              <Tabs value={editorMode} onValueChange={(value) => setEditorMode(value as "guided" | "html")}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="guided" className="gap-2">
                    <Wand2 className="h-4 w-4" />
                    Guided builder
                  </TabsTrigger>
                  <TabsTrigger value="html" className="gap-2">
                    <FileCode2 className="h-4 w-4" />
                    Raw HTML
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="guided" className="space-y-4 pt-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2 md:col-span-2">
                      <Label>Friendly opening</Label>
                      <Input
                        value={editForm.introText}
                        onChange={(event) => updateForm("introText", event.target.value)}
                        placeholder="Hi {{employeeName}},"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Main message</Label>
                      <TextareaWithCounter
                        value={editForm.mainMessage}
                        onChange={(event) => updateForm("mainMessage", event.target.value)}
                        maxLength={1800}
                        rows={6}
                        helperText="Keep it sweet, clear, and easy to scan."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Highlight label</Label>
                      <Input
                        value={editForm.highlightTitle}
                        onChange={(event) => updateForm("highlightTitle", event.target.value)}
                        placeholder="Quick summary"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Closing note</Label>
                      <Input
                        value={editForm.closingText}
                        onChange={(event) => updateForm("closingText", event.target.value)}
                        placeholder="Thank you for everything you do."
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Highlight content</Label>
                      <Textarea
                        value={editForm.highlightBody}
                        onChange={(event) => updateForm("highlightBody", event.target.value)}
                        rows={4}
                        placeholder="Add a short summary card, reminder, or warm helpful note."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>CTA label (optional)</Label>
                      <Input
                        value={editForm.ctaLabel}
                        onChange={(event) => updateForm("ctaLabel", event.target.value)}
                        placeholder="Open in PLS"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>CTA URL (optional)</Label>
                      <Input
                        value={editForm.ctaUrl}
                        onChange={(event) => updateForm("ctaUrl", event.target.value)}
                        placeholder="{{dashboardUrl}}"
                      />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                      <Label>Extra HTML block (optional)</Label>
                      <Textarea
                        value={editForm.extraHtml}
                        onChange={(event) => updateForm("extraHtml", event.target.value)}
                        rows={5}
                        placeholder="Use this for extra cards, lists, or small custom HTML sections."
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="html" className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>HTML body template</Label>
                    <Textarea
                      value={editForm.body_template}
                      onChange={(event) => updateForm("body_template", event.target.value)}
                      rows={18}
                      placeholder="Write custom HTML body content. Action buttons will still be attached automatically when needed."
                      className="font-mono text-xs"
                    />
                  </div>
                </TabsContent>
              </Tabs>

              {editingConfig?.available_placeholders?.length ? (
                <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                  <Label className="flex items-center gap-2 text-sm font-medium">
                    <Code className="h-4 w-4" />
                    Available placeholders
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {editingConfig.available_placeholders.map((placeholder) => (
                      <Badge
                        key={placeholder}
                        variant="secondary"
                        className="cursor-pointer font-mono text-[11px] hover:bg-accent hover:text-accent-foreground"
                        onClick={() => insertPlaceholder(placeholder)}
                      >
                        {placeholder}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">Click any placeholder to add it to the active editor.</p>
                </div>
              ) : null}

              {editingConfig?.has_action_buttons ? (
                <div className="rounded-xl border border-border bg-accent/50 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-accent-foreground">
                    <Check className="h-4 w-4" />
                    This email includes secure one-click Approve / Reject actions in PLS.
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    The backend will attach action buttons automatically, and guided preview already shows them.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-muted-foreground">Live preview</h3>
                <p className="mt-1 text-sm text-muted-foreground">This mirrors the saved HTML with sample PLS data.</p>
              </div>
              <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
                <iframe title="Email preview" srcDoc={previewHtml} className="h-[820px] w-full bg-background" />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialogs}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={upsertConfiguration.isPending}>
              {upsertConfiguration.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!previewConfig} onOpenChange={(open) => !open && closeDialogs()}>
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Email preview: {previewConfig?.name}</DialogTitle>
            <DialogDescription>Previewing this email with realistic sample data and PLS branding.</DialogDescription>
          </DialogHeader>
          <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
            <iframe title="Email preview" srcDoc={previewHtml} className="h-[820px] w-full bg-background" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialogs}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
