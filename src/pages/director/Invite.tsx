import { useState } from "react";
import { UserPlus, Mail, Loader2, Copy, Check, Users, Shield, Crown } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type UserRole = Database["public"]["Enums"]["user_role"];

export default function DirectorInvite() {
  const { organization } = useUserOrganization();
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("member");
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const inviteLink = organization 
    ? `${window.location.origin}/signup?org=${organization.id}&role=${role}` 
    : "";

  const handleSendInvite = async () => {
    if (!email.trim()) {
      toast.error("Please enter an email address");
      return;
    }

    if (!organization) {
      toast.error("No organization found");
      return;
    }

    setIsLoading(true);
    
    try {
      // Get current user's name for the invite email
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", user?.id)
        .maybeSingle();

      const inviterName = profile 
        ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "A team member"
        : "A team member";

      // Call the edge function to send the invite email
      const { data, error } = await supabase.functions.invoke("send-invite", {
        body: {
          email: email.trim(),
          organizationId: organization.id,
          organizationName: organization.name,
          inviterName,
          role,
        },
      });

      if (error) throw error;

      if (data?.success) {
        toast.success(`Invitation sent to ${email}`);
        setEmail("");
      } else {
        throw new Error(data?.error || "Failed to send invite");
      }
    } catch (error: any) {
      console.error("Error sending invite:", error);
      toast.error(error.message || "Failed to send invitation");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      toast.success("Invite link copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Invite Members</h1>
        <p className="text-muted-foreground">
          Invite employees and team members to join your organization
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Invite by Email */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Invite by Email
            </CardTitle>
            <CardDescription>
              Send an invitation directly to a team member's email
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                placeholder="colleague@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      Member
                    </div>
                  </SelectItem>
                  <SelectItem value="admin">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Admin
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Members can view data. Admins can manage employees and settings.
              </p>
            </div>
            <Button 
              onClick={handleSendInvite} 
              disabled={isLoading || !email.trim()}
              className="w-full"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Mail className="h-4 w-4 mr-2" />
              )}
              Send Invitation
            </Button>
          </CardContent>
        </Card>

        {/* Share Invite Link */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Share Invite Link
            </CardTitle>
            <CardDescription>
              Share this link with anyone you want to invite to your organization
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Organization Invite Link</Label>
              <div className="flex gap-2">
                <Input
                  value={inviteLink}
                  readOnly
                  className="bg-muted text-sm"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopyLink}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-primary" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <div className="rounded-lg bg-muted/50 p-4">
              <h4 className="font-medium text-sm mb-2">How it works</h4>
              <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                <li>Share the invite link with your team member</li>
                <li>They sign up using the link</li>
                <li>They're automatically added to your organization</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Organization Info */}
      <Card>
        <CardHeader>
          <CardTitle>Organization Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">Organization Name</p>
              <p className="font-medium">{organization?.name || "Loading..."}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Organization ID</p>
              <p className="font-mono text-sm">{organization?.id?.slice(0, 8) || "..."}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Created</p>
              <p className="font-medium">
                {organization?.created_at 
                  ? new Date(organization.created_at).toLocaleDateString()
                  : "..."
                }
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
