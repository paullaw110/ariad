import type { ApprovalState } from "./approval";
import type { DimensionId } from "./section-state";

export type RiskLevel = "low" | "medium" | "high";

export type AgentKind = "agent" | "workflow" | "team";

export interface OrchestrateAgent {
  id: string;
  name: string;
  kind: AgentKind;
  /** Dimension primarily served. */
  dimension: DimensionId;
  description: string;
}

export interface OrchestrateTask {
  id: string;
  title: string;
  dimension: DimensionId;
  /** Optional agent id this task is delegated to. */
  agentId?: string;
  /** "automated" tasks have an agent; "manual" tasks have personnel. */
  automated: boolean;
}

export interface OrchestratePhase {
  id: string;
  number: number;
  title: string;
  description: string;
  weeks: number;
  oneTimeCostUSD: number;
  risk: RiskLevel;
  personnel: string[];
  agentIds: string[];
  tasks: OrchestrateTask[];
  /** Backreferences. */
  traceTo: { kind: "gap" | "finding" | "criterion"; id: string; label: string }[];
  approval: ApprovalState;
}

export interface OrchestratePlan {
  outcomeId: string;
  agents: OrchestrateAgent[];
  phases: OrchestratePhase[];
}

export type ResourceCategory = "compute" | "data" | "network" | "security" | "ai";

export interface AutomateResource {
  id: string;
  name: string;
  vendor: string;
  category: ResourceCategory;
  description: string;
  config: string;
  monthlyCostUSD: number;
  /** Dimension this resource primarily addresses. */
  dimension: DimensionId;
  traceTo: { kind: "gap" | "finding"; id: string; label: string };
  approval: ApprovalState;
}

export interface AutomatePlan {
  outcomeId: string;
  resources: AutomateResource[];
}

export type TestingKind =
  | "data_integrity"
  | "performance"
  | "security"
  | "compliance"
  | "ux";

export interface TestingGate {
  id: string;
  title: string;
  kind: TestingKind;
  description: string;
  passCriteria: string;
  cadence: "pre_cutover" | "during_cutover" | "post_cutover";
  approval: ApprovalState;
  traceTo: { kind: "criterion" | "gap"; id: string; label: string };
}

export interface TestingPlan {
  outcomeId: string;
  gates: TestingGate[];
}

export const ORCHESTRATE_PLANS: Record<string, OrchestratePlan> = {
  "enterprise-data-migration": {
    outcomeId: "enterprise-data-migration",
    agents: [
      {
        id: "agent-data-discovery",
        name: "Data Discovery Agent",
        kind: "agent",
        dimension: "data",
        description: "Catalogs source schemas and detects PII across all 47 databases.",
      },
      {
        id: "agent-migration-validation",
        name: "Migration Validation Agent",
        kind: "agent",
        dimension: "data",
        description:
          "Continuously compares source and target records, flags discrepancies, generates remediation scripts.",
      },
      {
        id: "workflow-schema-migration",
        name: "Schema Migration Workflow",
        kind: "workflow",
        dimension: "technology",
        description:
          "Analyzes stored procedures, generates cloud-native equivalents, runs regression tests with developer review at each iteration.",
      },
      {
        id: "agent-api-documentation",
        name: "API Documentation Agent",
        kind: "agent",
        dimension: "technology",
        description:
          "Reverse-engineers existing .NET APIs into OpenAPI specs and integration tests; maintains docs as services evolve.",
      },
      {
        id: "workflow-container-deploy",
        name: "Container Deployment Workflow",
        kind: "workflow",
        dimension: "technology",
        description:
          "Orchestrates build → test → scan → deploy pipeline with auto-rollback on failure.",
      },
      {
        id: "agent-data-pipeline",
        name: "Data Pipeline Monitor Agent",
        kind: "agent",
        dimension: "data",
        description:
          "Watches file transfer pipelines, retries with exponential backoff, alerts operators on persistent failures.",
      },
      {
        id: "workflow-infra-provision",
        name: "Infrastructure Provisioning Workflow",
        kind: "workflow",
        dimension: "technology",
        description:
          "Capacity planning + IaC generation + security review + deployment, end-to-end in minutes.",
      },
      {
        id: "agent-pii-scanner",
        name: "PII Scanner Agent",
        kind: "agent",
        dimension: "data",
        description:
          "Pattern-matches PII across columns; raises governance tickets for unencrypted exposure.",
      },
      {
        id: "agent-access-review",
        name: "Access Review Agent",
        kind: "agent",
        dimension: "governance",
        description:
          "Runs quarterly access reviews, flags dormant privileged accounts, drafts revocation requests.",
      },
      {
        id: "agent-skills-assessment",
        name: "Skills Assessment Agent",
        kind: "agent",
        dimension: "people",
        description:
          "Maps current team capabilities against target architecture, recommends certifications + hires.",
      },
      {
        id: "workflow-compliance-audit",
        name: "Compliance Audit Workflow",
        kind: "workflow",
        dimension: "governance",
        description:
          "Continuously gathers SOC 2 evidence, drafts attestation packets, surfaces control gaps.",
      },
      {
        id: "agent-approval-routing",
        name: "Approval Routing Agent",
        kind: "agent",
        dimension: "process",
        description:
          "Routes credit-check, onboarding, and approval workflows with SLA tracking and escalation.",
      },
    ],
    phases: [
      {
        id: "phase-assessment",
        number: 1,
        title: "Assessment & Planning",
        description:
          "Catalog all data sources, design target architecture, and create detailed migration runbooks.",
        weeks: 4,
        oneTimeCostUSD: 45_000,
        risk: "low",
        personnel: ["Solutions Architect", "Data Engineer", "Business Analyst", "SAP Consultant"],
        agentIds: ["agent-data-discovery", "agent-migration-validation"],
        tasks: [
          {
            id: "task-catalog",
            title: "Catalog all data sources & PII fields",
            dimension: "data",
            agentId: "agent-data-discovery",
            automated: true,
          },
          {
            id: "task-target-schema",
            title: "Design target schema on Azure SQL",
            dimension: "data",
            agentId: "agent-migration-validation",
            automated: true,
          },
          {
            id: "task-runbook",
            title: "Create migration runbook",
            dimension: "process",
            automated: false,
          },
          {
            id: "task-validation-framework",
            title: "Establish data validation framework",
            dimension: "data",
            agentId: "agent-data-discovery",
            automated: true,
          },
        ],
        traceTo: [
          { kind: "gap", id: "gap-data-arch", label: "Data Architecture" },
          { kind: "gap", id: "gap-data-pii", label: "PII & Sensitive Data" },
        ],
        approval: "pending",
      },
      {
        id: "phase-infra",
        number: 2,
        title: "Infrastructure & Cloud Setup",
        description:
          "Provision the Azure landing zone, networking, identity, and observability foundations.",
        weeks: 3,
        oneTimeCostUSD: 82_000,
        risk: "low",
        personnel: ["Cloud Engineer", "Security Engineer", "DevOps Engineer"],
        agentIds: ["workflow-infra-provision"],
        tasks: [
          {
            id: "task-landing-zone",
            title: "Provision Azure landing zone",
            dimension: "technology",
            agentId: "workflow-infra-provision",
            automated: true,
          },
          {
            id: "task-identity",
            title: "Centralize identity + MFA enforcement",
            dimension: "governance",
            automated: false,
          },
          {
            id: "task-network",
            title: "Configure hybrid network & VPN",
            dimension: "technology",
            automated: false,
          },
          {
            id: "task-observability",
            title: "Set up Azure Monitor + Log Analytics",
            dimension: "governance",
            automated: false,
          },
        ],
        traceTo: [
          { kind: "gap", id: "gap-tech-infra", label: "Infrastructure" },
          { kind: "gap", id: "gap-gov-audit", label: "Audit trail" },
        ],
        approval: "pending",
      },
      {
        id: "phase-service-migration",
        number: 3,
        title: "Service Migration",
        description:
          "Containerize the .NET APIs, replace FTP transfers, and stand up the API gateway.",
        weeks: 6,
        oneTimeCostUSD: 145_000,
        risk: "medium",
        personnel: [".NET Developer", "DevOps Engineer", "QA Lead"],
        agentIds: ["workflow-schema-migration", "agent-api-documentation", "workflow-container-deploy"],
        tasks: [
          {
            id: "task-containerize",
            title: "Containerize .NET APIs to .NET 8",
            dimension: "technology",
            agentId: "workflow-container-deploy",
            automated: true,
          },
          {
            id: "task-openapi",
            title: "Reverse-engineer OpenAPI specs",
            dimension: "technology",
            agentId: "agent-api-documentation",
            automated: true,
          },
          {
            id: "task-replace-ftp",
            title: "Replace FTP with Azure Data Factory",
            dimension: "data",
            automated: false,
          },
          {
            id: "task-api-gateway",
            title: "Stand up Azure API Management",
            dimension: "technology",
            automated: false,
          },
        ],
        traceTo: [
          { kind: "gap", id: "gap-tech-middleware", label: "Middleware" },
          { kind: "gap", id: "gap-tech-transfer", label: "File Transfer" },
        ],
        approval: "pending",
      },
      {
        id: "phase-data-migration",
        number: 4,
        title: "Data Migration & Validation",
        description:
          "Cutover Oracle and SAP databases to Azure SQL with continuous validation.",
        weeks: 3,
        oneTimeCostUSD: 68_000,
        risk: "medium",
        personnel: ["SAP Migration Lead", "DBA", "QA Engineer"],
        agentIds: [
          "agent-data-discovery",
          "agent-migration-validation",
          "agent-data-pipeline",
        ],
        tasks: [
          {
            id: "task-cutover-1",
            title: "Phase 1 cutover (15 databases)",
            dimension: "data",
            agentId: "agent-migration-validation",
            automated: true,
          },
          {
            id: "task-cutover-2",
            title: "Phase 2 cutover (32 databases)",
            dimension: "data",
            agentId: "agent-migration-validation",
            automated: true,
          },
          {
            id: "task-pipeline",
            title: "Run continuous validation pipeline",
            dimension: "data",
            agentId: "agent-data-pipeline",
            automated: true,
          },
          {
            id: "task-rollback-test",
            title: "Rehearse rollback for each phase",
            dimension: "process",
            automated: false,
          },
        ],
        traceTo: [
          { kind: "gap", id: "gap-tech-db", label: "Database" },
          { kind: "gap", id: "gap-data-quality", label: "Data Quality" },
        ],
        approval: "pending",
      },
      {
        id: "phase-governance",
        number: 5,
        title: "Governance & Go-Live",
        description:
          "Final compliance evidence, access review, training rollout, and customer go-live.",
        weeks: 4,
        oneTimeCostUSD: 55_000,
        risk: "medium",
        personnel: [
          "Compliance Officer",
          "Change Manager",
          "Cloud Engineers (x2)",
          "QA Lead",
          "Security Engineer",
        ],
        agentIds: [
          "agent-pii-scanner",
          "workflow-compliance-audit",
          "agent-access-review",
          "agent-skills-assessment",
          "agent-approval-routing",
        ],
        tasks: [
          {
            id: "task-audit-evidence",
            title: "Gather SOC 2 evidence packet",
            dimension: "governance",
            agentId: "workflow-compliance-audit",
            automated: true,
          },
          {
            id: "task-pii-scan",
            title: "Run final PII coverage scan",
            dimension: "data",
            agentId: "agent-pii-scanner",
            automated: true,
          },
          {
            id: "task-training",
            title: "Roll out Azure + DevOps training",
            dimension: "people",
            agentId: "agent-skills-assessment",
            automated: true,
          },
          {
            id: "task-go-live",
            title: "Customer go-live & handover",
            dimension: "process",
            automated: false,
          },
        ],
        traceTo: [
          { kind: "gap", id: "gap-gov-soc2", label: "SOC 2 controls" },
          { kind: "gap", id: "gap-people-skills", label: "Cloud / DevOps skills" },
          { kind: "gap", id: "gap-process-approvals", label: "Approvals" },
        ],
        approval: "pending",
      },
    ],
  },
};

export const AUTOMATE_PLANS: Record<string, AutomatePlan> = {
  "enterprise-data-migration": {
    outcomeId: "enterprise-data-migration",
    resources: [
      {
        id: "res-aks",
        name: "Azure Kubernetes Service (AKS)",
        vendor: "Microsoft Azure",
        category: "compute",
        description: "Managed Kubernetes for containerized .NET 8 microservices and API gateway.",
        config: "3-node cluster, D4s_v5 instances, auto-scaling 3–8 nodes",
        monthlyCostUSD: 2_400,
        dimension: "technology",
        traceTo: { kind: "gap", id: "gap-tech-middleware", label: "Middleware containerization" },
        approval: "pending",
      },
      {
        id: "res-s4hana",
        name: "SAP S/4HANA Cloud",
        vendor: "SAP",
        category: "compute",
        description: "Cloud ERP replacing on-premises SAP ECC 6.0.",
        config: "Standard Edition, 50 named users, HANA DB included",
        monthlyCostUSD: 8_500,
        dimension: "technology",
        traceTo: { kind: "gap", id: "gap-tech-erp", label: "Core ERP migration" },
        approval: "pending",
      },
      {
        id: "res-azure-sql",
        name: "Azure SQL Database",
        vendor: "Microsoft Azure",
        category: "data",
        description: "Managed relational database replacing Oracle 12c with automated backups + geo-replication.",
        config: "Business Critical, 8 vCores, 500GB, geo-redundant backup",
        monthlyCostUSD: 1_800,
        dimension: "data",
        traceTo: { kind: "gap", id: "gap-tech-db", label: "Database modernization" },
        approval: "pending",
      },
      {
        id: "res-data-factory",
        name: "Azure Data Factory",
        vendor: "Microsoft Azure",
        category: "data",
        description: "Managed ETL/ELT service replacing unencrypted FTP batch jobs.",
        config: "Standard tier with SFTP connector, 100 pipeline runs/day",
        monthlyCostUSD: 350,
        dimension: "data",
        traceTo: { kind: "gap", id: "gap-tech-transfer", label: "File transfer modernization" },
        approval: "pending",
      },
      {
        id: "res-event-hub",
        name: "Azure Event Hub",
        vendor: "Microsoft Azure",
        category: "data",
        description: "Event streaming platform for real-time data pipelines.",
        config: "Standard tier, 4 throughput units, 7-day retention",
        monthlyCostUSD: 600,
        dimension: "process",
        traceTo: { kind: "gap", id: "gap-process-reporting", label: "Reporting latency" },
        approval: "pending",
      },
      {
        id: "res-apim",
        name: "Azure API Management",
        vendor: "Microsoft Azure",
        category: "network",
        description: "API gateway for routing, throttling, and securing service-to-service traffic.",
        config: "Standard tier, 1 unit, custom domain, OAuth integration",
        monthlyCostUSD: 700,
        dimension: "technology",
        traceTo: { kind: "gap", id: "gap-tech-middleware", label: "API modernization" },
        approval: "pending",
      },
      {
        id: "res-monitor",
        name: "Azure Monitor + Log Analytics",
        vendor: "Microsoft Azure",
        category: "network",
        description: "Full-stack observability — centralized logs, metrics, and alerting.",
        config: "50GB/day ingestion, 30-day retention, 10 alert rules",
        monthlyCostUSD: 450,
        dimension: "governance",
        traceTo: { kind: "gap", id: "gap-gov-audit", label: "Audit trail & monitoring" },
        approval: "pending",
      },
      {
        id: "res-key-vault",
        name: "Azure Key Vault",
        vendor: "Microsoft Azure",
        category: "security",
        description: "Centralized secret, key, and certificate management.",
        config: "Standard tier, 1000 ops/sec, HSM-backed keys",
        monthlyCostUSD: 50,
        dimension: "governance",
        traceTo: { kind: "gap", id: "gap-data-pii", label: "Encryption coverage" },
        approval: "pending",
      },
      {
        id: "res-entra",
        name: "Microsoft Entra ID",
        vendor: "Microsoft Azure",
        category: "security",
        description: "Identity & access management with RBAC, MFA, and conditional access.",
        config: "P2 license, 100 users, JIT access, PIM",
        monthlyCostUSD: 900,
        dimension: "governance",
        traceTo: { kind: "gap", id: "gap-gov-soc2", label: "RBAC & access control" },
        approval: "pending",
      },
      {
        id: "res-ai",
        name: "Azure AI Services",
        vendor: "Microsoft Azure",
        category: "ai",
        description: "Model hosting, NLP, ML inference for the agent fleet.",
        config: "GPT-4 for agents, custom vision, form recognizer",
        monthlyCostUSD: 1_200,
        dimension: "process",
        traceTo: { kind: "gap", id: "gap-process-approvals", label: "Agentic capabilities" },
        approval: "pending",
      },
    ],
  },
};

export const TESTING_PLANS: Record<string, TestingPlan> = {
  "enterprise-data-migration": {
    outcomeId: "enterprise-data-migration",
    gates: [
      {
        id: "gate-data-integrity",
        title: "Zero-loss data integrity",
        kind: "data_integrity",
        description:
          "Per-database checksum + row-count parity comparing source Oracle/SAP to target Azure SQL.",
        passCriteria: "100% checksum parity, < 0.001% row variance, manual review of any deltas.",
        cadence: "during_cutover",
        traceTo: { kind: "criterion", id: "ac-1", label: "Zero data loss verified by checksums" },
        approval: "pending",
      },
      {
        id: "gate-cutover-window",
        title: "Cutover downtime ≤ 4h",
        kind: "performance",
        description:
          "Time the full cutover and validation phase against the published 4-hour rollback SLA.",
        passCriteria: "End-to-end cutover under 4 hours, rollback under 1 hour.",
        cadence: "during_cutover",
        traceTo: { kind: "criterion", id: "ac-2", label: "Cutover downtime under 4 hours" },
        approval: "pending",
      },
      {
        id: "gate-soc2",
        title: "SOC 2 Type II controls evidence",
        kind: "compliance",
        description:
          "External auditor reviews the evidence packet generated by the Compliance Audit Workflow.",
        passCriteria: "No control marked exception in the final report.",
        cadence: "pre_cutover",
        traceTo: { kind: "criterion", id: "ac-3", label: "SOC 2 Type II controls maintained" },
        approval: "pending",
      },
      {
        id: "gate-reach",
        title: "All 47 databases reachable post-migration",
        kind: "performance",
        description:
          "Synthetic probes against each database immediately after cutover.",
        passCriteria: "47 of 47 reachable within 5 minutes of cutover.",
        cadence: "post_cutover",
        traceTo: { kind: "criterion", id: "ac-4", label: "All 47 databases reachable" },
        approval: "pending",
      },
      {
        id: "gate-governance-signoff",
        title: "Data Governance Council sign-off",
        kind: "compliance",
        description:
          "Council reviews the migration evidence packet and the residual-risk register.",
        passCriteria: "Council vote ≥ 75% approve, no critical risks open.",
        cadence: "post_cutover",
        traceTo: { kind: "criterion", id: "ac-5", label: "Sign-off from Data Governance Council" },
        approval: "pending",
      },
    ],
  },
};

export function getOrchestratePlan(outcomeId: string): OrchestratePlan | undefined {
  return ORCHESTRATE_PLANS[outcomeId];
}

export function getAutomatePlan(outcomeId: string): AutomatePlan | undefined {
  return AUTOMATE_PLANS[outcomeId];
}

export function getTestingPlan(outcomeId: string): TestingPlan | undefined {
  return TESTING_PLANS[outcomeId];
}
