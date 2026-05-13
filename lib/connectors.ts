export type ConnectorSchedule = "manual" | "daily" | "weekly" | "monthly";

export type ConnectorStatus =
  | "configured"
  | "pending_first_sync"
  | "synced"
  | "error";

export interface ConnectorField {
  id: string;
  label: string;
  kind: "text" | "secret" | "url";
  required: boolean;
  placeholder?: string;
  value?: string;
}

export interface Connector {
  id: string;
  name: string;
  vendor: string;
  description: string;
  schedule: ConnectorSchedule;
  status: ConnectorStatus;
  lastSyncRelative?: string;
  recordsIngestedLastRun?: number;
  fields: ConnectorField[];
}

export const CONNECTORS: Record<string, Connector[]> = {
  "enterprise-data-migration": [
    {
      id: "aws-resource-inventory",
      name: "AWS Resource Inventory",
      vendor: "AWS",
      description:
        "Pulls EC2, RDS, S3, IAM, and Config inventory into Context Lake.",
      schedule: "daily",
      status: "synced",
      lastSyncRelative: "2h ago",
      recordsIngestedLastRun: 1842,
      fields: [
        {
          id: "account-id",
          label: "AWS account ID",
          kind: "text",
          required: true,
          placeholder: "123456789012",
          value: "412998800142",
        },
        {
          id: "role-arn",
          label: "Cross-account role ARN",
          kind: "text",
          required: true,
          placeholder: "arn:aws:iam::...",
          value: "arn:aws:iam::412998800142:role/AriadReadOnly",
        },
        {
          id: "regions",
          label: "Regions",
          kind: "text",
          required: true,
          placeholder: "us-east-1,us-west-2",
          value: "us-east-1,us-west-2,eu-west-1",
        },
      ],
    },
    {
      id: "broadcom-workstation",
      name: "Broadcom Workstation",
      vendor: "Broadcom",
      description:
        "REST inventory of on-prem workstation servers, volumes, and runtime.",
      schedule: "weekly",
      status: "pending_first_sync",
      fields: [
        {
          id: "base-url",
          label: "API base URL",
          kind: "url",
          required: true,
          placeholder: "https://workstation.broadcom.example.com/api/v1",
          value: "https://workstation.broadcom.example.com/api/v1",
        },
        {
          id: "api-token",
          label: "API token",
          kind: "secret",
          required: true,
          placeholder: "Bearer ...",
        },
      ],
    },
    {
      id: "github-org",
      name: "GitHub Organization",
      vendor: "GitHub",
      description:
        "Repositories, workflows, secrets-scan status, and dependency graph.",
      schedule: "daily",
      status: "error",
      lastSyncRelative: "12h ago",
      fields: [
        {
          id: "org",
          label: "Organization slug",
          kind: "text",
          required: true,
          placeholder: "broadcom",
          value: "broadcom",
        },
        {
          id: "token",
          label: "Fine-grained PAT",
          kind: "secret",
          required: true,
          placeholder: "github_pat_...",
        },
      ],
    },
  ],
};

export function getConnectors(outcomeId: string): Connector[] {
  return CONNECTORS[outcomeId] ?? [];
}
