import googleWorkspaceLogo from "@/assets/credentials/google-workspace.png";
import discordLogo from "@/assets/credentials/discord.png";
import jiraLogo from "@/assets/credentials/jira.png";
import bitbucketLogo from "@/assets/credentials/bitbucket.png";

export interface CredentialType {
  id: string;
  label: string;
  logo: string;
  description: string;
}

export const PREDEFINED_CREDENTIAL_TYPES: CredentialType[] = [
  {
    id: "google_workspace",
    label: "Google Workspace",
    logo: googleWorkspaceLogo,
    description: "Gmail, Drive, Calendar, Meet",
  },
  {
    id: "discord",
    label: "Discord",
    logo: discordLogo,
    description: "Team communication",
  },
  {
    id: "jira",
    label: "Jira",
    logo: jiraLogo,
    description: "Project management",
  },
  {
    id: "bitbucket",
    label: "Bitbucket",
    logo: bitbucketLogo,
    description: "Code repository",
  },
];

export interface CredentialEntry {
  type: string;
  label: string;
  email: string;
  password: string;
  isCustom?: boolean;
}

export const getCredentialTypeInfo = (typeId: string): CredentialType | undefined => {
  return PREDEFINED_CREDENTIAL_TYPES.find(t => t.id === typeId);
};
