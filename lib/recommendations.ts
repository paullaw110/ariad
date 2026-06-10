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
  /** Initial approval state. Defaults to "pending" when omitted; live state is
   *  tracked in the feedback-threads store. */
  approval?: ApprovalState;
  /** Agents bundled inside this one. Only meaningful when `kind === "workflow"`
   *  or `"team"`. Approving the parent cascades approval to every contained
   *  agent; rejecting one only flags the parent. */
  containedAgentIds?: string[];
}

export interface TaskConfig {
  trigger?: string;
  retryPolicy?: string;
  timeout?: string;
  escalation?: string;
}

export type TaskFlowKind = "task" | "decision";

export interface OrchestrateTask {
  id: string;
  title: string;
  dimension: DimensionId;
  /** Optional agent id this task is delegated to. */
  agentId?: string;
  /** "automated" tasks have an agent; "manual" tasks have personnel. */
  automated: boolean;
  /** Longer-form rationale; shown in the task detail panel. */
  description?: string;
  /** External systems the task touches. */
  integrations?: string[];
  /** Runtime configuration (trigger, retry, timeout, escalation). */
  config?: TaskConfig;
  /** Visual treatment in the phase task flow. Defaults to "task". */
  flowKind?: TaskFlowKind;
  /** Consecutive tasks sharing the same flowGroup render inside a
   *  "PARALLEL EXECUTION (N)" container in the task flow. */
  flowGroup?: string;
  /** Initial approval state. Defaults to "pending" when omitted; live state is
   *  tracked in the feedback-threads store. */
  approval?: ApprovalState;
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
        containedAgentIds: ["subagent-sql-translator", "subagent-regression-runner"],
      },
      {
        id: "subagent-sql-translator",
        name: "SQL Translator",
        kind: "agent",
        dimension: "technology",
        description:
          "Translates T-SQL stored procedures into Azure SQL equivalents, preserving semantics across dialect differences.",
      },
      {
        id: "subagent-regression-runner",
        name: "Regression Runner",
        kind: "agent",
        dimension: "technology",
        description:
          "Runs the regression test suite against translated procs and surfaces semantic diffs against the source.",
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
        containedAgentIds: ["subagent-image-builder", "subagent-deploy-controller"],
      },
      {
        id: "subagent-image-builder",
        name: "Image Builder",
        kind: "agent",
        dimension: "technology",
        description:
          "Builds container images from source on every merge; signs them and pushes to ACR.",
      },
      {
        id: "subagent-deploy-controller",
        name: "Deploy Controller",
        kind: "agent",
        dimension: "technology",
        description:
          "Rolls images out to AKS with canary + auto-rollback on health regression.",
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
            flowKind: "decision",
          },
          {
            id: "task-runbook",
            title: "Create migration runbook",
            dimension: "process",
            agentId: "agent-migration-validation",
            automated: true,
            flowGroup: "draft",
          },
          {
            id: "task-validation-framework",
            title: "Establish data validation framework",
            dimension: "data",
            agentId: "agent-data-discovery",
            automated: true,
            flowGroup: "draft",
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
            flowGroup: "build",
          },
          {
            id: "task-openapi",
            title: "Reverse-engineer OpenAPI specs",
            dimension: "technology",
            agentId: "agent-api-documentation",
            automated: true,
            flowGroup: "build",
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
            flowKind: "decision",
          },
          {
            id: "task-pipeline",
            title: "Run continuous validation pipeline",
            dimension: "data",
            agentId: "agent-data-pipeline",
            automated: true,
            flowGroup: "validation",
          },
          {
            id: "task-rollback-test",
            title: "Rehearse rollback for each phase",
            dimension: "process",
            automated: false,
            flowGroup: "validation",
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

/**
 * Per-task detail (description, integrations, config). Stored separately so the
 * phase definitions stay legible; merged in at read time by `getOrchestratePlan`.
 */
const TASK_DETAILS: Record<
  string,
  { description: string; integrations: string[]; config: TaskConfig }
> = {
  // Phase 1 — Assessment & Planning
  "task-catalog": {
    description:
      "Crawls every connected source — Oracle, SAP, SQL Server, file shares — to produce a unified inventory of databases, tables, columns, and PII candidates.",
    integrations: ["Oracle 12c", "SAP ECC 6.0", "SQL Server", "PII Lexicon"],
    config: {
      trigger: "Manual kick-off, then nightly",
      retryPolicy: "3× exponential backoff",
      timeout: "4h per source",
      escalation: "Data Engineer after 3 failures",
    },
  },
  "task-target-schema": {
    description:
      "Translates the unified source catalog into a normalized Azure SQL target schema with explicit PII flags and lineage back to source tables.",
    integrations: ["SAP S/4HANA", "Azure SQL Database"],
    config: {
      trigger: "On approval of source catalog",
      retryPolicy: "Re-run on schema change",
      timeout: "30s per table",
      escalation: "Human operator after 3 failures",
    },
  },
  "task-runbook": {
    description:
      "Drafts the cutover runbook — step-by-step procedures, owners, comm plans, and rollback gates per phase — from the validated source/target catalog, with human review at each iteration.",
    integrations: ["Confluence", "PagerDuty", "Azure DevOps"],
    config: {
      trigger: "On approval of target schema",
      retryPolicy: "Re-draft on schema or owner change",
      timeout: "10m per draft pass",
      escalation: "Migration Lead on slip > 1 week",
    },
  },
  "task-validation-framework": {
    description:
      "Stands up the comparison harness — checksums, row counts, golden-record probes — that every cutover run will use to certify parity.",
    integrations: ["Azure Data Factory", "Azure SQL Database", "Source Oracle"],
    config: {
      trigger: "Continuous after framework deploy",
      retryPolicy: "Quarantine + alert on parity drift",
      timeout: "15m per probe",
      escalation: "DBA after 5 consecutive failures",
    },
  },

  // Phase 2 — Infrastructure & Cloud Setup
  "task-landing-zone": {
    description:
      "Generates and applies the Azure landing-zone IaC: subscriptions, management groups, policy assignments, and baseline RBAC.",
    integrations: ["Azure ARM", "Terraform", "Microsoft Entra ID"],
    config: {
      trigger: "On phase approval",
      retryPolicy: "Rollback on plan-apply mismatch",
      timeout: "45m end-to-end",
      escalation: "Cloud Architect on policy violations",
    },
  },
  "task-identity": {
    description:
      "Migrates legacy AD principals to Entra ID, enrolls MFA, and enforces conditional-access baseline.",
    integrations: ["Active Directory", "Microsoft Entra ID"],
    config: {
      trigger: "Owned by Security Engineer",
      escalation: "CISO on exception > 24h",
    },
  },
  "task-network": {
    description:
      "Configures the ExpressRoute / VPN topology between corporate datacenters and the new Azure landing zone.",
    integrations: ["Cisco ASA", "Azure VNet", "ExpressRoute"],
    config: {
      trigger: "Owned by Network Engineer",
      escalation: "Network Architect on packet-loss > 0.1%",
    },
  },
  "task-observability": {
    description:
      "Wires Azure Monitor + Log Analytics agents on every workload and authors the baseline alert pack.",
    integrations: ["Azure Monitor", "Log Analytics", "Grafana"],
    config: {
      trigger: "Owned by DevOps Engineer",
      escalation: "SRE on missing telemetry > 12h",
    },
  },

  // Phase 3 — Service Migration
  "task-containerize": {
    description:
      "Rebuilds the .NET Framework 4.x services as .NET 8 containers, runs the regression suite, and pushes images to ACR.",
    integrations: [".NET 8 SDK", "Azure Container Registry", "GitHub Actions"],
    config: {
      trigger: "Per-service on merge to main",
      retryPolicy: "3× build retry, then quarantine",
      timeout: "12m per service",
      escalation: ".NET Lead on red builds > 2h",
    },
  },
  "task-openapi": {
    description:
      "Inspects each .NET service to produce OpenAPI 3.1 specs + integration tests; keeps docs in sync with the codebase.",
    integrations: [".NET 8", "Swashbuckle", "Stoplight"],
    config: {
      trigger: "On service deploy",
      retryPolicy: "Re-run on signature change",
      timeout: "30s per endpoint",
      escalation: "API Owner on spec drift",
    },
  },
  "task-replace-ftp": {
    description:
      "Replaces unencrypted FTP batch transfers with Azure Data Factory SFTP pipelines + managed-identity auth.",
    integrations: ["FTP", "Azure Data Factory", "Azure Key Vault"],
    config: {
      trigger: "Owned by Data Engineer",
      escalation: "Data Lead on pipeline failure rate > 1%",
    },
  },
  "task-api-gateway": {
    description:
      "Stands up Azure API Management as the front door — throttling, OAuth, response caching, custom domain.",
    integrations: ["Azure API Management", "Microsoft Entra ID"],
    config: {
      trigger: "Owned by Platform Engineer",
      escalation: "Security Eng on policy regression",
    },
  },

  // Phase 4 — Data Migration & Validation
  "task-cutover-1": {
    description:
      "Cuts the first 15 production databases over to Azure SQL with parity checks at every step.",
    integrations: ["Oracle 12c", "Azure SQL Database", "Azure Data Factory"],
    config: {
      trigger: "Scheduled maintenance window",
      retryPolicy: "Auto-rollback on parity failure",
      timeout: "4h per batch",
      escalation: "Human operator after 3 failures",
    },
  },
  "task-cutover-2": {
    description:
      "Cuts the remaining 32 databases over once Phase 1 has been steady-state for 72h.",
    integrations: ["Oracle 12c", "Azure SQL Database", "Azure Data Factory"],
    config: {
      trigger: "After 72h of steady-state on Phase 1",
      retryPolicy: "Auto-rollback on parity failure",
      timeout: "6h per batch",
      escalation: "Human operator after 3 failures",
    },
  },
  "task-pipeline": {
    description:
      "Continuously compares source and target data during and after each cutover, flagging discrepancies in real-time.",
    integrations: ["Azure SQL Database", "Source Oracle", "PagerDuty"],
    config: {
      trigger: "Continuous",
      retryPolicy: "3× exponential backoff",
      timeout: "30s per probe",
      escalation: "Human operator after 3 failures",
    },
  },
  "task-rollback-test": {
    description:
      "Drills the rollback path for each cutover batch end-to-end on a parallel non-prod environment.",
    integrations: ["Non-prod Azure Subscription", "Runbook"],
    config: {
      trigger: "T-7 days before each cutover",
      escalation: "Program Director on missed drill",
    },
  },

  // Phase 5 — Governance & Go-Live
  "task-audit-evidence": {
    description:
      "Continuously gathers SOC 2 evidence (config snapshots, access logs, change records) and drafts the auditor packet.",
    integrations: ["Azure Policy", "Log Analytics", "ServiceNow"],
    config: {
      trigger: "Continuous",
      retryPolicy: "Re-collect on control gap",
      timeout: "1h per control",
      escalation: "Compliance Officer on overdue evidence",
    },
  },
  "task-pii-scan": {
    description:
      "Pattern-matches PII across the migrated estate; raises governance tickets for any unencrypted exposure.",
    integrations: ["Azure SQL Database", "Microsoft Purview"],
    config: {
      trigger: "Pre-cutover and weekly",
      retryPolicy: "Re-scan on schema change",
      timeout: "2h full estate",
      escalation: "Data Privacy Officer on critical hit",
    },
  },
  "task-training": {
    description:
      "Maps each role's current skills against the target architecture and rolls out the matched learning path.",
    integrations: ["MS Learn", "Pluralsight", "HRIS"],
    config: {
      trigger: "On phase approval; refresh quarterly",
      retryPolicy: "Resend on missed milestone",
      timeout: "8h per learner / week",
      escalation: "People Lead on completion < 70%",
    },
  },
  "task-go-live": {
    description:
      "Final customer go-live: smoke tests, comms, on-call rotation handoff, and 30-day hypercare plan.",
    integrations: ["PagerDuty", "Statuspage", "Runbook"],
    config: {
      trigger: "Owned by Program Director",
      escalation: "Exec sponsor on Sev 1 inside hypercare",
    },
  },
};

export function getOrchestratePlan(outcomeId: string): OrchestratePlan | undefined {
  const plan = ORCHESTRATE_PLANS[outcomeId];
  if (!plan) return undefined;
  // Merge per-task detail on the way out.
  return {
    ...plan,
    phases: plan.phases.map((phase) => ({
      ...phase,
      tasks: phase.tasks.map((t) => {
        const detail = TASK_DETAILS[t.id];
        return detail ? { ...t, ...detail } : t;
      }),
    })),
  };
}

export function getAutomatePlan(outcomeId: string): AutomatePlan | undefined {
  return AUTOMATE_PLANS[outcomeId];
}

export function getTestingPlan(outcomeId: string): TestingPlan | undefined {
  return TESTING_PLANS[outcomeId];
}
