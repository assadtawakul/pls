import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, Shield, Crown, MoreHorizontal, Loader2, Mail } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useUserOrganization } from "@/hooks/useUserOrganization";
import { Link } from "react-router-dom";
import type { Database } from "@/integrations/supabase/types";

type UserRole = Database["public"]["Enums"]["user_role"];

interface Member {
  id: string;
  user_id: string;
  role: UserRole;
  created_at: string;
  profile?: {
    first_name: string | null;
    last_name: string | null;
  };
}

const ROLE_CONFIG: Record<UserRole, { label: string; icon: typeof Users; variant: "default" | "secondary" | "outline" }> = {
  owner: { label: "Owner", icon: Crown, variant: "default" },
  admin: { label: "Admin", icon: Shield, variant: "secondary" },
  member: { label: "Member", icon: Users, variant: "outline" },
};

export default function DirectorTeamMembers() {
  const { organization } = useUserOrganization();

  const { data: members, isLoading } = useQuery({
    queryKey: ["organization-members", organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];

      const { data: membersData, error } = await supabase
        .from("organization_members")
        .select("*")
        .eq("organization_id", organization.id)
        .order("created_at", { ascending: true });

      if (error) throw error;

      // Fetch profiles for each member
      const membersWithProfiles = await Promise.all(
        membersData.map(async (member) => {
          const { data: profile } = await supabase
            .from("profiles")
            .select("first_name, last_name")
            .eq("id", member.user_id)
            .maybeSingle();

          return {
            ...member,
            profile,
          };
        })
      );

      return membersWithProfiles as Member[];
    },
    enabled: !!organization?.id,
  });

  const getInitials = (member: Member) => {
    if (member.profile?.first_name || member.profile?.last_name) {
      return `${member.profile.first_name?.[0] || ""}${member.profile.last_name?.[0] || ""}`.toUpperCase();
    }
    return "?";
  };

  const getFullName = (member: Member) => {
    if (member.profile?.first_name || member.profile?.last_name) {
      return `${member.profile.first_name || ""} ${member.profile.last_name || ""}`.trim();
    }
    return "Unknown User";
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Team Members</h1>
          <p className="text-muted-foreground">
            Manage your organization's team members and their roles
          </p>
        </div>
        <Button asChild>
          <Link to="/director/invite">
            <Mail className="h-4 w-4 mr-2" />
            Invite Members
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{members?.length || 0}</p>
                <p className="text-sm text-muted-foreground">Total Members</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-chart-2/10">
                <Shield className="h-5 w-5 text-chart-2" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {members?.filter((m) => m.role === "admin" || m.role === "owner").length || 0}
                </p>
                <p className="text-sm text-muted-foreground">Admins</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-chart-3/10">
                <Crown className="h-5 w-5 text-chart-3" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {members?.filter((m) => m.role === "owner").length || 0}
                </p>
                <p className="text-sm text-muted-foreground">Owners</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Members Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Members</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!members || members.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                    No team members yet. Invite your first member!
                  </TableCell>
                </TableRow>
              ) : (
                members.map((member) => {
                  const RoleIcon = ROLE_CONFIG[member.role].icon;
                  return (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarFallback className="bg-primary/10 text-primary text-sm">
                              {getInitials(member)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{getFullName(member)}</p>
                            <p className="text-sm text-muted-foreground">
                              ID: {member.user_id.slice(0, 8)}...
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={ROLE_CONFIG[member.role].variant} className="gap-1">
                          <RoleIcon className="h-3 w-3" />
                          {ROLE_CONFIG[member.role].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(member.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem disabled>
                              Change Role
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled className="text-destructive">
                              Remove Member
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
