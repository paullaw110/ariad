export type ConnectorSchedule = "manual" | "daily" | "weekly" | "monthly";

export type ConnectorStatus =
  | "configured"
  | "pending_first_sync"
  | "synced"
  | "error";

export type ConnectorCategory =
  | "cloud"
  | "enterprise"
  | "database"
  | "code"
  | "process"
  | "identity";

export const CATEGORY_LABEL: Record<ConnectorCategory, string> = {
  cloud: "Cloud Provider",
  enterprise: "Enterprise System",
  database: "Database",
  code: "Code Repository",
  process: "Process Tool",
  identity: "Identity",
};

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
  /** Display category — drives the icon + label shown on the card. */
  category: ConnectorCategory;
  description: string;
  schedule: ConnectorSchedule;
  status: ConnectorStatus;
  lastSyncRelative?: string;
  recordsIngestedLastRun?: number;
  fields: ConnectorField[];
}

const BASE_CONNECTORS: Connector[] = [
  {
    id: "azure",
    name: "Microsoft Azure",
    vendor: "Azure",
    category: "cloud",
    description: "Discover VMs, App Services, databases, networking, and IAM.",
    schedule: "daily",
    status: "configured",
    fields: [
      {
        id: "tenant-id",
        label: "Tenant ID",
        kind: "text",
        required: true,
        placeholder: "00000000-0000-0000-0000-000000000000",
        value: "8c4f9b22-2e7a-4e8a-9b8a-1c2d3e4f5a6b",
      },
      {
        id: "subscription-id",
        label: "Subscription ID",
        kind: "text",
        required: true,
        placeholder: "00000000-0000-0000-0000-000000000000",
        value: "a12b3c4d-5e6f-7890-abcd-ef1234567890",
      },
      {
        id: "client-secret",
        label: "Service principal secret",
        kind: "secret",
        required: true,
        placeholder: "••••••••",
      },
    ],
  },
  {
    id: "aws",
    name: "Amazon Web Services",
    vendor: "AWS",
    category: "cloud",
    description: "Scan EC2, RDS, S3, Lambda, VPC, and IAM policies.",
    schedule: "daily",
    status: "configured",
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
        placeholder: "arn:aws:iam::123456789012:role/AriadReadOnly",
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
    id: "sap",
    name: "SAP ERP",
    vendor: "SAP",
    category: "enterprise",
    description: "Extract modules, customizations, ABAP code, and data models.",
    schedule: "weekly",
    status: "configured",
    fields: [
      {
        id: "host",
        label: "Host",
        kind: "url",
        required: true,
        placeholder: "sap.example.com",
        value: "sap.broadcom.example.com",
      },
      {
        id: "system-id",
        label: "System ID (SID)",
        kind: "text",
        required: true,
        placeholder: "PRD",
        value: "PRD",
      },
      {
        id: "username",
        label: "Username",
        kind: "text",
        required: true,
        placeholder: "ARIAD_RO",
        value: "ARIAD_RO",
      },
      {
        id: "password",
        label: "Password",
        kind: "secret",
        required: true,
        placeholder: "••••••••",
      },
    ],
  },
  {
    id: "oracle",
    name: "Oracle Database",
    vendor: "Oracle",
    category: "database",
    description:
      "Analyze schemas, stored procedures, data volumes, and dependencies.",
    schedule: "daily",
    status: "configured",
    fields: [
      {
        id: "host",
        label: "Host",
        kind: "url",
        required: true,
        placeholder: "oracle.example.com:1521",
        value: "oracle.broadcom.example.com:1521",
      },
      {
        id: "service-name",
        label: "Service name",
        kind: "text",
        required: true,
        placeholder: "PRDDB",
        value: "PRDDB",
      },
      {
        id: "username",
        label: "Username",
        kind: "text",
        required: true,
        placeholder: "ARIAD_RO",
        value: "ARIAD_RO",
      },
      {
        id: "password",
        label: "Password",
        kind: "secret",
        required: true,
        placeholder: "••••••••",
      },
    ],
  },
  {
    id: "sql-server",
    name: "SQL Server",
    vendor: "SQL Server",
    category: "database",
    description: "Discover tables, views, indexes, and execution plans.",
    schedule: "daily",
    status: "configured",
    fields: [
      {
        id: "server",
        label: "Server",
        kind: "url",
        required: true,
        placeholder: "mssql.example.com,1433",
        value: "mssql.broadcom.example.com,1433",
      },
      {
        id: "database",
        label: "Default database",
        kind: "text",
        required: true,
        placeholder: "master",
        value: "master",
      },
      {
        id: "username",
        label: "Username",
        kind: "text",
        required: true,
        placeholder: "ariad_readonly",
        value: "ariad_readonly",
      },
      {
        id: "password",
        label: "Password",
        kind: "secret",
        required: true,
        placeholder: "••••••••",
      },
    ],
  },
  {
    id: "github",
    name: "GitHub",
    vendor: "GitHub",
    category: "code",
    description:
      "Scan repositories, languages, dependencies, and CI/CD pipelines.",
    schedule: "daily",
    status: "configured",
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
  {
    id: "jira-servicenow",
    name: "Jira / ServiceNow",
    vendor: "Jira / ServiceNow",
    category: "process",
    description:
      "Extract workflows, ticket data, SLAs, and team structures.",
    schedule: "daily",
    status: "configured",
    fields: [
      {
        id: "site-url",
        label: "Instance URL",
        kind: "url",
        required: true,
        placeholder: "https://broadcom.atlassian.net",
        value: "https://broadcom.atlassian.net",
      },
      {
        id: "email",
        label: "Service account email",
        kind: "text",
        required: true,
        placeholder: "ariad-svc@broadcom.com",
        value: "ariad-svc@broadcom.com",
      },
      {
        id: "api-token",
        label: "API token",
        kind: "secret",
        required: true,
        placeholder: "••••••••",
      },
    ],
  },
  {
    id: "entra-id",
    name: "Active Directory / Entra ID",
    vendor: "Entra ID",
    category: "identity",
    description: "Map users, groups, roles, and access policies.",
    schedule: "daily",
    status: "configured",
    fields: [
      {
        id: "tenant-id",
        label: "Tenant ID",
        kind: "text",
        required: true,
        placeholder: "00000000-0000-0000-0000-000000000000",
        value: "8c4f9b22-2e7a-4e8a-9b8a-1c2d3e4f5a6b",
      },
      {
        id: "client-id",
        label: "Application (client) ID",
        kind: "text",
        required: true,
        placeholder: "00000000-0000-0000-0000-000000000000",
        value: "fe9d4c12-1234-5678-9abc-def012345678",
      },
      {
        id: "client-secret",
        label: "Client secret",
        kind: "secret",
        required: true,
        placeholder: "••••••••",
      },
    ],
  },
];

// For the enterprise-data-migration outcome, AWS is pre-synced so the
// Technology dim's "Recommended vs all" sources strip lights up immediately
// (Tiago's prototype framing — he's running the AWS connector against this
// outcome's account).
const EDM_CONNECTORS: Connector[] = BASE_CONNECTORS.map((c) =>
  c.vendor === "AWS"
    ? {
        ...c,
        status: "synced" as ConnectorStatus,
        lastSyncRelative: "12m ago",
        recordsIngestedLastRun: 184,
      }
    : c
);

export const CONNECTORS: Record<string, Connector[]> = {
  "enterprise-data-migration": EDM_CONNECTORS,
};

export function getConnectors(outcomeId: string): Connector[] {
  // For the prototype, every outcome uses the same connector palette.
  return CONNECTORS[outcomeId] ?? BASE_CONNECTORS;
}
