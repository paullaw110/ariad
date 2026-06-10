import type { ApprovalState } from "./approval";
import type { DimensionId } from "./section-state";

export type FindingStatus = "open" | "confirmed";
export type FindingOrigin = "connector" | "ai" | "ai-corrected" | "human";

export type FindingSeverity = "attention" | "critical";

/** Cloud-readiness self-assessment shown on stakeholder cards. */
export type StakeholderSkillLevel = "None" | "Basic" | "Intermediate" | "Advanced";
/** Modernization stance shown as the right-side stakeholder badge. */
export type StakeholderStance =
  | "Champion"
  | "Cautious"
  | "Neutral"
  | "Resistant";

/**
 * Subset of finding fields the user can correct inline. Used as the shape for
 * both the in-state patch and the diff payload in a CorrectionEvent.
 */
export type FindingPatch = Partial<
  Pick<
    DiscoveryFinding,
    "title" | "version" | "location" | "description" | "category" | "severity"
  >
>;

export type CorrectionEventStatus = "applied" | "pending" | "approved" | "rejected";

export interface RelatedFindingRef {
  id: string;
  title: string;
  dimensionId: string;
}

export interface CorrectionEvent {
  id: string;
  findingId: string;
  findingTitle: string;
  dimensionId: string;
  patch: FindingPatch;
  previous: FindingPatch;
  byStakeholderName?: string;
  atRelative: string;
  /** "applied" for trivial; "pending" for structural until an approver signs off. */
  status: CorrectionEventStatus;
  /** Approver name when status === "approved" or "rejected". */
  decidedBy?: string;
  /** Display name of the approver responsible while pending. */
  approverName?: string;
  /** Other findings that mention this correction's subject — Ariad suggests review. */
  relatedFindings: RelatedFindingRef[];
  /** Related finding IDs the user has dismissed from the suggestion list. */
  dismissedRelated: string[];
  /** Original free-text feedback the user typed into Tell Ariad (when the
   *  correction came from the conversational flow). Persisted so the log can
   *  read like "Sarah said X, so I updated Y" instead of a bare field diff. */
  userFeedback?: string;
}

export interface DiscoveryFinding {
  id: string;
  title: string;
  status: FindingStatus;
  /** True when the finding was surfaced by the AI co-pilot. Orthogonal to status. */
  aiSurfaced: boolean;
  /** Where the finding came from. Drives the origin chip. */
  origin?: FindingOrigin;
  /** Per-finding approval state. Defaults derived from status when missing. */
  approval?: ApprovalState;
  description: string;
  contributorIds: string[];
  updatedRelative: string;
  /** Short subtitle line — e.g. "Enterprise Resource Planning". */
  category?: string;
  /** Version line — e.g. "ECC 6.0 EHP7". */
  version?: string;
  /** Deployment location — e.g. "On-premises (DC-East)". */
  location?: string;
  /** Severity badge shown on the per-finding card. */
  severity?: FindingSeverity;

  /* ── Stakeholder-card fields ──────────────────────────────────────────────
   * When `stakeholderRole` is present the card renders the People-dim layout
   * (name + role/department, cloud-skill chip, stance badge, owned-systems
   * chips) instead of the default system card. All other fields above remain
   * meaningful — `title` is the stakeholder's name, `description` is the
   * short rationale ("Primary sponsor for modernization…"). */

  /** Role title — e.g. "VP Engineering", "DBA Lead". */
  stakeholderRole?: string;
  /** Department they sit in — e.g. "Engineering". */
  stakeholderDepartment?: string;
  /** Cloud-readiness self-assessment. */
  stakeholderSkill?: StakeholderSkillLevel;
  /** Modernization stance. */
  stakeholderStance?: StakeholderStance;
  /** Systems this stakeholder owns / is responsible for (chip row). */
  ownedSystems?: string[];

  /* ── Process-card fields ───────────────────────────────────────────────────
   * When `processSteps` is present the card renders the Process-dim layout
   * (process name + throughput/cycle-time/step-count meta) and the side panel
   * shows the full flow + identified issues. `title` is the process name,
   * `category` its function (e.g. "Finance"). */

  /** Throughput line — e.g. "~340/day". */
  processThroughput?: string;
  /** Average cycle time — e.g. "4.2 days avg". */
  processAvgDuration?: string;
  /** Ordered flow steps. Presence flips the card to the Process layout. */
  processSteps?: ProcessStep[];
  /** AI-identified problems with the process. */
  processIssues?: string[];
}

export type ProcessAutomation = "manual" | "automated" | "semi-auto";

/** One step in a business-process flow (Process dimension). */
export interface ProcessStep {
  name: string;
  /** Who performs the step — e.g. "Finance", "Customer". */
  owner?: string;
  /** How long it takes — e.g. "2–8 hrs", "< 1 min". */
  duration?: string;
  automation: ProcessAutomation;
  /** Flag the step as a problem area (red marker + warning icon). */
  flagged?: boolean;
}

/** Default approval state derived from status when no explicit value is set. */
export function findingApproval(finding: DiscoveryFinding): ApprovalState {
  if (finding.approval) return finding.approval;
  return finding.status === "confirmed" ? "approved" : "pending";
}

/** Derived origin when not stored — AI flag wins, otherwise human. */
export function findingOrigin(finding: DiscoveryFinding): FindingOrigin {
  if (finding.origin) return finding.origin;
  if (finding.aiSurfaced) return "ai";
  return "human";
}

/** Apply a correction patch on top of a seed finding. */
export function applyFindingPatch(
  finding: DiscoveryFinding,
  patch: FindingPatch | undefined
): DiscoveryFinding {
  if (!patch) return finding;
  return { ...finding, ...patch };
}

export type DependencyRisk = "high" | "medium" | "low";

/** A directed dependency between two discovered systems. */
export interface SystemDependency {
  id: string;
  /** Source system — the side that depends on the target. */
  from: string;
  /** Target system being depended on. */
  to: string;
  /** How the two systems are connected, e.g. "Direct DB connection". */
  connection: string;
  risk: DependencyRisk;
  /** True when the dependency still needs information from the team. */
  needsInfo?: boolean;
  /** Why this dependency carries the risk it does. */
  riskAssessment: string;
  /** What this dependency means for the migration outcome. */
  outcomeImpact: string;
}

/** A directed data flow between two systems (Data dimension). */
export interface DataFlow {
  id: string;
  /** Source system the data moves from. */
  from: string;
  /** Destination system the data moves to. */
  to: string;
  /** Cadence, e.g. "Real-time", "Nightly", "Hourly", "On-demand". */
  frequency: string;
  /** Transport / mechanism, e.g. "Direct DB write", "ETL (SSIS package)". */
  method: string;
  /** Approximate volume, e.g. "~2K writes/day". */
  volume: string;
  /** Flagged as carrying sensitive data (PII) — shows the red lock. */
  sensitive?: boolean;
}

/** Remediation plan attached to a skill gap (People dimension). */
export interface SkillRemediation {
  /** Strategy headline, e.g. "Training + Partnering". */
  approach: string;
  /** Rough effort window, e.g. "4-5 months". */
  timeline: string;
  /** Ordered remediation actions. */
  actions: string[];
}

/** A team skill gap with current→target capability and a remediation plan. */
export interface SkillGap {
  id: string;
  /** Skill area, e.g. "Cloud Architecture (Azure)". */
  skill: string;
  severity: DependencyRisk;
  /** Current capability level, 0-100. */
  current: number;
  /** Target capability level, 0-100. */
  target: number;
  remediation?: SkillRemediation;
}

/** A governance gap with impact + remediation (Governance dimension). */
export interface GovernanceGap {
  id: string;
  /** Area, e.g. "Access Management". */
  area: string;
  severity: DependencyRisk;
  description: string;
  /** Why it matters / consequence. */
  impact: string;
  /** Recommended remediation. */
  recommendation: string;
}

export type ComplianceStatus = "compliant" | "partial" | "non-compliant";

/** A compliance framework's posture (Governance dimension). */
export interface ComplianceFramework {
  id: string;
  /** Framework name, e.g. "SOC 2 Type II". */
  name: string;
  /** What it covers, e.g. "All production systems". */
  scope: string;
  /** Total controls in scope. */
  controls: number;
  /** Open gaps against the framework. */
  gaps: number;
  status: ComplianceStatus;
  /** Narrative notes (last audit, key gaps, migration impact). */
  notes: string;
}

/** A required approval gate (Governance dimension). */
export interface ApprovalGate {
  id: string;
  /** Gate name, e.g. "Architecture Review Board". */
  name: string;
  /** Owning team, e.g. "CTO Office". */
  owner: string;
  /** Typical lead time, e.g. "2-3 weeks". */
  duration: string;
  /** Status label, e.g. "Required". */
  status: string;
}

/** A recent audit finding (Governance dimension). */
export interface AuditFinding {
  id: string;
  finding: string;
  /** Where it came from, e.g. "Internal Audit Q3". */
  source: string;
  /** ISO-ish date string, e.g. "2024-09". */
  date: string;
  severity: DependencyRisk;
}

export interface DiscoveryDimension {
  id: DimensionId;
  label: string;
  description: string;
  findings: DiscoveryFinding[];
  contributorIds: string[];
  /** Narrative summary shown above the system list. */
  summary?: string;
  /** AI co-pilot hint shown alongside the confidence meter. */
  aiPrompt?: string;
  /** Mock count of inter-system dependencies for the stat tiles. */
  dependencyCount?: number;
  /** Mock count of dependencies still needing info. */
  dependenciesNeedInfo?: number;
  /** Inter-system dependencies surfaced for this dimension. */
  dependencies?: SystemDependency[];
  /** Data flows between systems (Data dimension). */
  dataFlows?: DataFlow[];
  /** Team skill gaps + remediation plans (People dimension). */
  skillGaps?: SkillGap[];
  /** Identified governance gaps (Governance dimension). */
  governanceGaps?: GovernanceGap[];
  /** Compliance framework posture (Governance dimension). */
  complianceFrameworks?: ComplianceFramework[];
  /** Required approval gates (Governance dimension). */
  approvalGates?: ApprovalGate[];
  /** Recent audit findings (Governance dimension). */
  auditFindings?: AuditFinding[];
}

export interface OutcomeDiscovery {
  outcomeId: string;
  dimensions: DiscoveryDimension[];
}

/** Derived completion: confirmed / total. */
export function dimensionCompletion(dimension: DiscoveryDimension): number {
  if (dimension.findings.length === 0) return 0;
  const confirmed = dimension.findings.filter((f) => f.status === "confirmed").length;
  return Math.round((confirmed / dimension.findings.length) * 100);
}

export const DISCOVERY_DATA: Record<string, OutcomeDiscovery> = {
  "ai-ml-platform-deployment": {
    outcomeId: "ai-ml-platform-deployment",
    dimensions: [
      {
        id: "technology",
        label: "Technology",
        description: "Platform infrastructure, regions, inference fleet.",
        contributorIds: ["anika-patel", "ravi-mehra"],
        findings: [
          {
            id: "aiml-tech-1",
            title: "Two-region deployment: us-east-1 + eu-west-1",
            status: "confirmed",
            aiSurfaced: false,
            description: "All 6 agents replicated across both regions with active-active routing.",
            contributorIds: ["anika-patel"],
            updatedRelative: "4w ago",
          },
          {
            id: "aiml-tech-2",
            title: "GPU inference fleet: 12× A100 + 4× H100 reserved capacity",
            status: "confirmed",
            aiSurfaced: false,
            description: "Sized for measured peak fan-out + 30% headroom.",
            contributorIds: ["ravi-mehra"],
            updatedRelative: "5w ago",
          },
        ],
      },
      {
        id: "data",
        label: "Data",
        description: "Training corpora, embeddings, evaluation datasets.",
        contributorIds: ["anika-patel"],
        findings: [
          {
            id: "aiml-data-1",
            title: "Eval harness covers 100% of agent intents",
            status: "confirmed",
            aiSurfaced: false,
            description: "Including red-team adversarial set ratified by Governance.",
            contributorIds: ["anika-patel"],
            updatedRelative: "3w ago",
          },
        ],
      },
      {
        id: "process",
        label: "Process",
        description: "Release cadence, model lifecycle, rollback.",
        contributorIds: ["ravi-mehra"],
        findings: [
          {
            id: "aiml-process-1",
            title: "Weekly model release train + canary",
            status: "confirmed",
            aiSurfaced: false,
            description: "Canary held for 24h before full promotion. Rollback < 15 min.",
            contributorIds: ["ravi-mehra"],
            updatedRelative: "6w ago",
          },
        ],
      },
      {
        id: "people",
        label: "People",
        description: "Platform team, on-call, vendor coverage.",
        contributorIds: ["anika-patel"],
        findings: [
          {
            id: "aiml-people-1",
            title: "Platform ops team accepted handover",
            status: "confirmed",
            aiSurfaced: false,
            description: "5-engineer team, two follow-the-sun on-call shifts.",
            contributorIds: ["anika-patel"],
            updatedRelative: "2w ago",
          },
        ],
      },
      {
        id: "governance",
        label: "Governance",
        description: "Model approval, audit trail, retention, fairness.",
        contributorIds: ["anika-patel"],
        findings: [
          {
            id: "aiml-gov-1",
            title: "Model registry signed off by Governance Council",
            status: "confirmed",
            aiSurfaced: false,
            description: "All 6 agents have approval records + fairness eval results.",
            contributorIds: ["anika-patel"],
            updatedRelative: "3w ago",
          },
          {
            id: "aiml-gov-2",
            title: "7-year audit trail retention configured",
            status: "confirmed",
            aiSurfaced: false,
            description: "Audit events shipped to long-term storage with WORM lock.",
            contributorIds: ["anika-patel"],
            updatedRelative: "4w ago",
          },
        ],
      },
    ],
  },
  "security-compliance-overhaul": {
    outcomeId: "security-compliance-overhaul",
    dimensions: [
      {
        id: "technology",
        label: "Technology",
        description: "Identity, logging, key management, network controls.",
        contributorIds: ["maria-thompson", "evan-okafor"],
        findings: [
          {
            id: "sec-tech-1",
            title: "Centralized identity provider with MFA enforcement",
            status: "confirmed",
            aiSurfaced: false,
            description: "94% → 100% privileged-account MFA coverage in progress; legacy carve-outs documented.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "1w ago",
          },
          {
            id: "sec-tech-2",
            title: "Centralized audit log pipeline live",
            status: "confirmed",
            aiSurfaced: false,
            description: "All production systems shipping to the SIEM with 7-year retention.",
            contributorIds: ["evan-okafor"],
            updatedRelative: "2w ago",
          },
        ],
      },
      {
        id: "data",
        label: "Data",
        description: "Data classification, residency, retention, encryption.",
        contributorIds: ["maria-thompson"],
        findings: [
          {
            id: "sec-data-1",
            title: "Data classification scheme applied to all 22 in-scope systems",
            status: "confirmed",
            aiSurfaced: false,
            description: "Public / Internal / Confidential / Restricted labels in metadata.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "3w ago",
          },
        ],
      },
      {
        id: "process",
        label: "Process",
        description: "Incident response, change management, vendor reviews.",
        contributorIds: ["maria-thompson", "evan-okafor"],
        findings: [
          {
            id: "sec-process-1",
            title: "Incident response runbook tested end-to-end",
            status: "confirmed",
            aiSurfaced: false,
            description: "Tabletop + live drill completed in March; gaps closed in April.",
            contributorIds: ["evan-okafor"],
            updatedRelative: "5w ago",
          },
          {
            id: "sec-process-2",
            title: "Change management gate integrated with the SOC 2 evidence pipeline",
            status: "confirmed",
            aiSurfaced: false,
            description: "Every change generates an evidence record automatically.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "2w ago",
          },
        ],
      },
      {
        id: "people",
        label: "People",
        description: "Roles, training, third-party access.",
        contributorIds: ["maria-thompson"],
        findings: [
          {
            id: "sec-people-1",
            title: "Annual security training 100% completion",
            status: "confirmed",
            aiSurfaced: false,
            description: "Tracked in the LMS, evidence pulled into the SOC 2 binder.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "4w ago",
          },
        ],
      },
      {
        id: "governance",
        label: "Governance",
        description: "Policy, audit, GRC committee oversight.",
        contributorIds: ["maria-thompson"],
        findings: [
          {
            id: "sec-gov-1",
            title: "GRC committee charter ratified",
            status: "confirmed",
            aiSurfaced: false,
            description: "Quarterly review cadence + sign-off authority.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "8w ago",
          },
          {
            id: "sec-gov-2",
            title: "External SOC 2 Type II auditor engaged",
            status: "confirmed",
            aiSurfaced: false,
            description: "Audit window: 2026-02-02 to 2026-06-30. Currently in evidence review.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "1w ago",
          },
        ],
      },
    ],
  },
  "customer-experience-modernization": {
    outcomeId: "customer-experience-modernization",
    dimensions: [
      {
        id: "technology",
        label: "Technology",
        description: "Current frontends, edge delivery, CDN.",
        contributorIds: ["james-rodriguez"],
        findings: [
          {
            id: "cx-tech-1",
            title: "4 legacy frontends on disparate stacks (Angular 12, React 16, Vue 2, Ember)",
            status: "open",
            aiSurfaced: false,
            description: "Each one has its own build, CI, and runtime cost profile.",
            contributorIds: ["james-rodriguez"],
            updatedRelative: "1d ago",
          },
          {
            id: "cx-tech-2",
            title: "CDN coverage gaps in APAC",
            status: "open",
            aiSurfaced: true,
            description: "Latency probes show APAC p95 above 800ms — origin reach is the cause.",
            contributorIds: [],
            updatedRelative: "6h ago",
          },
        ],
      },
      {
        id: "data",
        label: "Data",
        description: "Analytics, RUM, third-party tags.",
        contributorIds: ["james-rodriguez"],
        findings: [
          {
            id: "cx-data-1",
            title: "RUM baseline established across all 4 frontends",
            status: "confirmed",
            aiSurfaced: false,
            description: "Sourced from the existing analytics pipeline.",
            contributorIds: ["james-rodriguez"],
            updatedRelative: "1d ago",
          },
          {
            id: "cx-data-2",
            title: "Third-party tag count: 47 (target ≤ 12)",
            status: "open",
            aiSurfaced: true,
            description: "Marketing and Sales own most of the tag list — coordination needed for pruning.",
            contributorIds: [],
            updatedRelative: "3h ago",
          },
        ],
      },
      {
        id: "process",
        label: "Process",
        description: "Release process, design review, brand sign-off.",
        contributorIds: ["james-rodriguez"],
        findings: [],
      },
      {
        id: "people",
        label: "People",
        description: "Frontend team capacity, brand stakeholders.",
        contributorIds: ["james-rodriguez"],
        findings: [],
      },
      {
        id: "governance",
        label: "Governance",
        description: "Accessibility, brand, legal sign-off.",
        contributorIds: [],
        findings: [
          {
            id: "cx-gov-1",
            title: "WCAG 2.2 AA target confirmed as the bar",
            status: "confirmed",
            aiSurfaced: false,
            description: "Higher than the current AA-best-effort posture.",
            contributorIds: ["james-rodriguez"],
            updatedRelative: "2d ago",
          },
        ],
      },
    ],
  },
  "enterprise-data-migration": {
    outcomeId: "enterprise-data-migration",
    dimensions: [
      {
        id: "technology",
        label: "Technology",
        description: "Systems, infrastructure, and platform inventory.",
        summary:
          "Core systems (SAP ERP, Oracle DB, .NET APIs) identified on-premises. AWS connector picked up an existing dev VPC and pilot S3 footprint in us-east-1 — useful as a landing-zone reference. Gaps remain around middleware dependencies, undocumented integrations, and custom ABAP extent.",
        aiPrompt:
          "What middleware connects your systems? Are there undocumented APIs?",
        dependencyCount: 7,
        dependenciesNeedInfo: 3,
        dependencies: [
          {
            id: "dep-sap-oracle",
            from: "SAP ERP",
            to: "Oracle Database",
            connection: "Direct DB connection",
            risk: "high",
            riskAssessment:
              "Tightly coupled via direct SQL. Schema changes in Oracle will break SAP custom programs. 12 cross-schema stored procedures create hidden dependencies.",
            outcomeImpact:
              "Critical path for data migration — all transactional data flows through this connection. Failure would halt order processing.",
          },
          {
            id: "dep-dotnet-sap",
            from: "Custom .NET APIs",
            to: "SAP ERP",
            connection: "RFC/BAPI calls",
            risk: "high",
            needsInfo: true,
            riskAssessment:
              "Calls SAP via RFC/BAPI with hard-coded function modules. Interface contracts are undocumented, so the breakage surface is unknown until cutover.",
            outcomeImpact:
              "Order intake and fulfillment depend on these calls. Undocumented contracts make this a top migration risk.",
          },
          {
            id: "dep-ftp-dotnet",
            from: "FTP Server",
            to: "Custom .NET APIs",
            connection: "File-based trigger",
            risk: "medium",
            needsInfo: true,
            riskAssessment:
              "A file-drop poll triggers downstream processing. Timing and retry behavior are not captured, so silent failures are possible.",
            outcomeImpact:
              "Nightly batch loads ride this path. Medium blast radius if file formats shift during migration.",
          },
          {
            id: "dep-sap-mssql",
            from: "SAP ERP",
            to: "MS SQL Server",
            connection: "ETL (nightly)",
            risk: "low",
            riskAssessment:
              "Nightly ETL extract into the reporting SQL Server. Read-only, well-documented job with clear ownership.",
            outcomeImpact:
              "Reporting only — no transactional impact. Can be re-pointed post-migration with minimal coordination.",
          },
          {
            id: "dep-dotnet-oracle",
            from: "Custom .NET APIs",
            to: "Oracle Database",
            connection: "JDBC/ODBC",
            risk: "medium",
            needsInfo: true,
            riskAssessment:
              "Direct JDBC/ODBC reads bypass the service layer. Connection strings and access scope are not fully inventoried.",
            outcomeImpact:
              "Several reports and integrations read here directly. Needs mapping before the Oracle cutover.",
          },
        ],
        contributorIds: ["anika-patel", "david-park"],
        findings: [
          {
            id: "tech-sap",
            title: "SAP ERP",
            category: "Enterprise Resource Planning",
            version: "ECC 6.0 EHP7",
            location: "On-premises (DC-East)",
            severity: "attention",
            status: "open",
            aiSurfaced: false,
            description:
              "End of mainstream maintenance 2027. Custom ABAP modules detected (47 programs).",
            contributorIds: ["anika-patel"],
            updatedRelative: "1d ago",
          },
          {
            id: "tech-oracle",
            title: "Oracle Database",
            category: "Relational Database",
            version: "12c Release 2",
            location: "On-premises (DC-East)",
            severity: "critical",
            status: "open",
            aiSurfaced: true,
            description:
              "Extended support ends April 2026. 340 stored procedures and triggers detected — high migration risk.",
            contributorIds: ["anika-patel"],
            updatedRelative: "2h ago",
          },
          {
            id: "tech-dotnet",
            title: ".NET APIs",
            category: "Integration Layer",
            version: ".NET Framework 4.7",
            location: "On-premises (DC-East) · 3 services",
            severity: "attention",
            status: "open",
            aiSurfaced: true,
            description:
              "Three monolithic services, no OpenAPI specs. Authentication mix of Basic and Windows Auth.",
            contributorIds: [],
            updatedRelative: "5h ago",
          },
          {
            id: "tech-sqlserver",
            title: "SQL Server",
            category: "Relational Database",
            version: "2016 Standard",
            location: "On-premises (DC-West) · 10 instances",
            status: "open",
            aiSurfaced: false,
            description:
              "10 instances supporting reporting workloads. Mainstream support ended; extended support runs through 2027.",
            contributorIds: ["david-park"],
            updatedRelative: "6h ago",
          },
          {
            id: "tech-middleware",
            title: "Middleware (IBM MQ)",
            category: "Message Bus",
            version: "9.1",
            location: "On-premises (DC-East)",
            status: "open",
            aiSurfaced: true,
            description:
              "Connects SAP ERP and Oracle Database to downstream consumers. Number of subscribers and queue depth not yet documented.",
            contributorIds: [],
            updatedRelative: "8h ago",
          },
          {
            id: "tech-aws-dev-vpc",
            title: "AWS dev VPC (vpc-0c4a7b)",
            category: "Cloud Network",
            version: "—",
            location: "AWS · us-east-1",
            status: "open",
            aiSurfaced: true,
            origin: "connector",
            description:
              "AWS connector found an existing dev VPC with 2 public + 4 private subnets across 3 AZs. Hosts a pilot EKS cluster and a Bastion. Useful as the landing-zone reference for the migration target.",
            contributorIds: [],
            updatedRelative: "12m ago",
          },
          {
            id: "tech-aws-pilot-s3",
            title: "Pilot S3 footprint (4 buckets)",
            category: "Object Storage",
            version: "—",
            location: "AWS · us-east-1",
            status: "open",
            aiSurfaced: true,
            origin: "connector",
            description:
              "Four buckets totalling 2.1 TB tagged Project=migration-pilot. Versioning on; default encryption set to SSE-S3. One bucket has cross-account access — flagged for review.",
            severity: "attention",
            contributorIds: [],
            updatedRelative: "12m ago",
          },
        ],
      },
      {
        id: "data",
        label: "Data",
        description: "Schemas, data volumes, classifications, and quality.",
        summary:
          "12.4 TB across 47 source databases. PII patterns flagged in 12 tables; masking strategy not yet aligned with Governance. HR schema drift unresolved.",
        aiPrompt:
          "Which datasets are business-critical for the cutover window?",
        dependencyCount: 8,
        dependenciesNeedInfo: 2,
        dataFlows: [
          {
            id: "flow-sap-oracle",
            from: "SAP ERP",
            to: "Oracle DB (Customer Master)",
            frequency: "Real-time",
            method: "Direct DB write",
            volume: "~2K writes/day",
            sensitive: true,
          },
          {
            id: "flow-oracle-sqlwh",
            from: "Oracle DB",
            to: "SQL Server Warehouse",
            frequency: "Nightly",
            method: "ETL (SSIS package)",
            volume: "~500K rows/batch",
          },
          {
            id: "flow-ftp-oracle",
            from: "FTP Server",
            to: "Oracle DB",
            frequency: "Hourly",
            method: "Batch file import",
            volume: "~5K records/hour",
            sensitive: true,
          },
          {
            id: "flow-dotnet-docstore",
            from: "Custom .NET APIs",
            to: "Document Store",
            frequency: "On-demand",
            method: "File write (SMB)",
            volume: "~200 files/day",
            sensitive: true,
          },
        ],
        contributorIds: ["anika-patel", "sarah-chen"],
        findings: [
          {
            id: "data-1",
            title: "12.4 TB total transfer estimated (revised from 11.0 TB)",
            status: "open",
            aiSurfaced: false,
            description:
              "Latest connector scan picked up HR + Procurement schemas. Anika has open feedback on this.",
            contributorIds: ["anika-patel"],
            updatedRelative: "1h ago",
          },
          {
            id: "data-2",
            title: "Schema drift detected in HR module (3 fields)",
            status: "confirmed",
            aiSurfaced: false,
            description:
              "Source has 3 columns added in the last release that are not in the migration map.",
            contributorIds: ["anika-patel"],
            updatedRelative: "3h ago",
          },
          {
            id: "data-3",
            title: "PII columns identified across 12 tables",
            status: "open",
            aiSurfaced: true,
            description:
              "Pattern-matched 142 columns containing names, SSNs, or addresses. Requires Governance sign-off on masking strategy.",
            contributorIds: [],
            updatedRelative: "8h ago",
          },
        ],
      },
      {
        id: "process",
        label: "Process",
        description: "Runbooks, workflows, change management, escalation.",
        summary:
          "Cutover runbook in place and approval cadence is weekly. Cross-team handoffs around middleware cutover still mostly happen in Slack — gap for AI Interview to fill.",
        aiPrompt:
          "Where do approval handoffs happen out-of-system today?",
        dependencyCount: 4,
        dependenciesNeedInfo: 1,
        contributorIds: ["david-park", "sarah-chen"],
        findings: [
          {
            id: "process-o2c",
            title: "Order-to-Cash",
            category: "Finance",
            status: "open",
            aiSurfaced: true,
            severity: "attention",
            description:
              "End-to-end order fulfillment and revenue capture spanning SAP, Oracle, and the warehouse. Three manual steps drive most of the cycle-time risk.",
            processThroughput: "~340/day",
            processAvgDuration: "4.2 days avg",
            processSteps: [
              { name: "Customer places order", owner: "Customer", automation: "manual" },
              { name: "Order entry in SAP", owner: "Sales team", duration: "15 min", automation: "manual" },
              { name: "Credit check", owner: "Finance", duration: "2–8 hrs", automation: "manual", flagged: true },
              { name: "Inventory allocation", owner: "SAP (automated)", duration: "< 1 min", automation: "automated" },
              { name: "Shipping & logistics", owner: "Warehouse team", duration: "1–2 days", automation: "semi-auto" },
              { name: "Invoice generation", owner: "Finance", duration: "1 day", automation: "manual", flagged: true },
              { name: "Payment reconciliation", owner: "Accounts Receivable", duration: "2–3 days", automation: "manual", flagged: true },
            ],
            processIssues: [
              "Credit check is entirely manual — no automated scoring",
              "Invoice generation delayed by end-of-day batch processing",
              "Payment reconciliation requires cross-referencing 3 systems manually",
              "No real-time visibility into order status for customer service",
            ],
            contributorIds: ["sarah-chen"],
            updatedRelative: "1d ago",
          },
          {
            id: "process-1",
            title: "Cutover runbook v1.2 finalized",
            status: "confirmed",
            aiSurfaced: false,
            description:
              "Owner: David Park. Reviewed by Sarah on 2026-05-08.",
            contributorIds: ["david-park", "sarah-chen"],
            updatedRelative: "3d ago",
          },
          {
            id: "process-2",
            title: "Rollback window: 4-hour SLA",
            status: "confirmed",
            aiSurfaced: false,
            description:
              "Defined in the cutover runbook. Tested in two dry-runs.",
            contributorIds: ["david-park"],
            updatedRelative: "3d ago",
          },
          {
            id: "process-3",
            title: "Change management approval workflow not yet defined",
            status: "open",
            aiSurfaced: false,
            description:
              "Standard CM template doesn't fit migration cadence. Need a tailored flow with explicit go/no-go gates.",
            contributorIds: ["sarah-chen"],
            updatedRelative: "12h ago",
          },
        ],
      },
      {
        id: "people",
        label: "People",
        description:
          "Roles, on-call coverage, training, vendor relationships.",
        summary:
          "System ownership identified for primary platforms. Skill gaps in cloud and DevOps partially assessed. Organizational change readiness and stakeholder influence mapping still needed.",
        contributorIds: ["sarah-chen", "james-martin"],
        skillGaps: [
          {
            id: "gap-azure",
            skill: "Cloud Architecture (Azure)",
            severity: "high",
            current: 15,
            target: 70,
            remediation: {
              approach: "Training + Hiring",
              timeline: "5-6 months",
              actions: [
                "Azure Solutions Architect Expert certification for 2 leads",
                "Engage Microsoft FastTrack for landing-zone design",
                "Pair junior engineers with the cloud architect through cutover",
                "Backfill one senior cloud hire to anchor the practice",
              ],
            },
          },
          {
            id: "gap-k8s",
            skill: "Kubernetes / Containers",
            severity: "high",
            current: 8,
            target: 60,
            remediation: {
              approach: "Training + Partnering",
              timeline: "4-5 months",
              actions: [
                "CKA (Certified Kubernetes Administrator) training for 2 ops engineers",
                "Partner with managed Kubernetes provider for initial deployment",
                "Start with AKS managed service to reduce operational complexity",
                "Build internal container workshop with real project examples",
              ],
            },
          },
          {
            id: "gap-cicd",
            skill: "CI/CD & DevOps",
            severity: "high",
            current: 25,
            target: 75,
            remediation: {
              approach: "Training + Tooling",
              timeline: "3-4 months",
              actions: [
                "GitHub Actions / Azure DevOps pipeline training",
                "Standardize on a single CI/CD toolchain across teams",
                "Migrate two pilot services to automated pipelines first",
              ],
            },
          },
          {
            id: "gap-iac",
            skill: "Infrastructure as Code (Terraform)",
            severity: "medium",
            current: 30,
            target: 65,
            remediation: {
              approach: "Training",
              timeline: "2-3 months",
              actions: [
                "Hands-on Terraform workshop using the actual landing zone",
                "Adopt a module registry and code-review gate for infra changes",
              ],
            },
          },
          {
            id: "gap-observability",
            skill: "Observability & Monitoring",
            severity: "medium",
            current: 40,
            target: 70,
          },
        ],
        findings: [
          {
            id: "people-sara-chen",
            title: "Sara Chen",
            status: "confirmed",
            aiSurfaced: false,
            description:
              "Primary sponsor for modernization. Has Azure fundamentals certification. Key decision maker for technical direction.",
            contributorIds: ["sarah-chen"],
            updatedRelative: "2d ago",
            stakeholderRole: "VP Engineering",
            stakeholderDepartment: "Engineering",
            stakeholderSkill: "Intermediate",
            stakeholderStance: "Champion",
            ownedSystems: ["SAP ERP", "Custom .NET APIs"],
          },
          {
            id: "people-james-martin",
            title: "James Martin",
            status: "open",
            aiSurfaced: true,
            description:
              "Owns the on-prem SAP estate. Has voiced concerns about the cutover window and the readiness of the AWS landing zone.",
            contributorIds: ["james-martin"],
            updatedRelative: "4h ago",
            stakeholderRole: "VP Engineering",
            stakeholderDepartment: "Engineering",
            stakeholderSkill: "Intermediate",
            stakeholderStance: "Resistant",
            ownedSystems: ["SAP ERP", "Custom .NET APIs"],
          },
          {
            id: "people-sara-davis",
            title: "Sara Davis",
            status: "open",
            aiSurfaced: false,
            description:
              "DBA lead. Maintains the Oracle 12c estate. Knows every stored procedure and trigger by name.",
            contributorIds: [],
            updatedRelative: "1d ago",
            stakeholderRole: "DBA Lead",
            stakeholderDepartment: "Data Platform",
            stakeholderSkill: "Basic",
            stakeholderStance: "Cautious",
            ownedSystems: ["Oracle Database", "SQL Server"],
          },
          {
            id: "people-marcus-lee",
            title: "Marcus Lee",
            status: "open",
            aiSurfaced: false,
            description:
              "Runs the integration platform. Owns IBM MQ and the middleware that bridges SAP to downstream systems.",
            contributorIds: [],
            updatedRelative: "3d ago",
            stakeholderRole: "Integration Architect",
            stakeholderDepartment: "Platform",
            stakeholderSkill: "Advanced",
            stakeholderStance: "Neutral",
            ownedSystems: ["Middleware (IBM MQ)"],
          },
          {
            id: "people-priya-shah",
            title: "Priya Shah",
            status: "open",
            aiSurfaced: false,
            description:
              "Heads governance and compliance. Will own the encryption-at-rest sign-off for the new estate.",
            contributorIds: [],
            updatedRelative: "5d ago",
            stakeholderRole: "Director of Governance",
            stakeholderDepartment: "Risk & Compliance",
            stakeholderSkill: "Intermediate",
            stakeholderStance: "Cautious",
            ownedSystems: [],
          },
          {
            id: "people-evan-okafor",
            title: "Evan Okafor",
            status: "open",
            aiSurfaced: false,
            description:
              "Cloud platform engineering lead. Comfortable with AWS — built the prior landing-zone reference design.",
            contributorIds: [],
            updatedRelative: "6d ago",
            stakeholderRole: "Cloud Platform Lead",
            stakeholderDepartment: "Platform",
            stakeholderSkill: "Advanced",
            stakeholderStance: "Champion",
            ownedSystems: [],
          },
          {
            id: "people-ana-rodriguez",
            title: "Ana Rodriguez",
            status: "open",
            aiSurfaced: true,
            description:
              "Procurement lead for vendor management. Surface here because three of the migration vendors flow through her org.",
            contributorIds: [],
            updatedRelative: "8h ago",
            stakeholderRole: "Procurement Lead",
            stakeholderDepartment: "Finance",
            stakeholderSkill: "None",
            stakeholderStance: "Neutral",
            ownedSystems: [],
          },
        ],
      },
      {
        id: "governance",
        label: "Governance",
        description: "Compliance, audit, encryption, retention, controls.",
        summary:
          "SOC 2 Type II baseline documented; encryption at rest enforced on 31/47 databases. Data residency and customer-managed key strategy still open.",
        aiPrompt:
          "Where does stated policy diverge from actual enforcement today?",
        dependencyCount: 6,
        dependenciesNeedInfo: 2,
        governanceGaps: [
          {
            id: "govgap-access",
            area: "Access Management",
            severity: "high",
            description:
              "No automated access review process. Service accounts have non-expiring passwords. 18 inactive accounts not deprovisioned.",
            impact:
              "Increases risk of unauthorized access and fails SOC 2 access control requirements. Could block migration certification.",
            recommendation:
              "Implement automated access reviews on a 90-day cycle. Enforce password expiration on all service accounts. Deprovision inactive accounts immediately.",
          },
          {
            id: "govgap-change",
            area: "Change Management",
            severity: "high",
            description:
              "15% of production changes bypass CAB review. No automated change tracking. Emergency change process is informal.",
            impact:
              "Creates audit trail gaps that will be flagged in the SOC 2 Type II audit. Increases risk of untracked production changes during migration.",
            recommendation:
              "Implement a mandatory change tracking system. Formalize the emergency change process with post-implementation reviews. Enforce the CAB approval workflow.",
          },
          {
            id: "govgap-privacy",
            area: "Data Privacy",
            severity: "high",
            description:
              "PII not fully mapped across systems. Retention policy unenforced for transaction history. Cross-border transfer controls undefined.",
            impact:
              "GDPR exposure for EU customer data. Retention gaps surface in audits and raise breach liability during migration.",
            recommendation:
              "Map and classify PII across systems. Enforce retention on transaction history. Define cross-border transfer controls before cutover.",
          },
          {
            id: "govgap-incident",
            area: "Incident Response",
            severity: "medium",
            description:
              "Incident response runbook last updated 18 months ago. No defined SLAs for sev-1 incidents. On-call rotation undocumented.",
            impact:
              "Slows breach response and fails SOC 2 incident-management criteria.",
            recommendation:
              "Refresh the IR runbook, define sev-1 SLAs, and document the on-call rotation.",
          },
        ],
        complianceFrameworks: [
          {
            id: "cf-soc2",
            name: "SOC 2 Type II",
            scope: "All production systems",
            controls: 64,
            gaps: 12,
            status: "partial",
            notes:
              "Last audit: 8 months ago. Key gaps in change-management logging, access-review cadence, and incident-response documentation. Cloud migration will require re-scoping.",
          },
          {
            id: "cf-gdpr",
            name: "GDPR",
            scope: "Customer data (EU operations)",
            controls: 42,
            gaps: 8,
            status: "partial",
            notes:
              "Data subject access requests handled manually. Retention enforcement incomplete for transaction history. Cross-border transfer mechanism needs review post-migration.",
          },
          {
            id: "cf-pci",
            name: "PCI DSS v4.0",
            scope: "Payment processing systems",
            controls: 78,
            gaps: 23,
            status: "non-compliant",
            notes:
              "Cardholder data environment not fully segmented. Quarterly scans lapsed. Requires remediation before any payment workload moves to cloud.",
          },
          {
            id: "cf-iso",
            name: "ISO 27001",
            scope: "Information security management",
            controls: 93,
            gaps: 14,
            status: "partial",
            notes:
              "ISMS documented but several controls lack current evidence. Risk assessment predates the cloud-migration scope and needs refreshing.",
          },
        ],
        approvalGates: [
          { id: "gate-arb", name: "Architecture Review Board", owner: "CTO Office", duration: "2-3 weeks", status: "Required" },
          { id: "gate-sec", name: "Security Assessment", owner: "IT Security", duration: "1-2 weeks", status: "Required" },
          { id: "gate-dpia", name: "Data Privacy Impact Assessment", owner: "Legal/Compliance", duration: "1-3 weeks", status: "Required" },
          { id: "gate-budget", name: "Budget Approval", owner: "CFO / VP Finance", duration: "1-4 weeks", status: "Required" },
          { id: "gate-cab", name: "Change Advisory Board", owner: "IT Operations", duration: "1 week", status: "Required" },
        ],
        auditFindings: [
          { id: "af-1", finding: "No centralized audit trail for cross-system data access", source: "Internal Audit Q3", date: "2024-09", severity: "high" },
          { id: "af-2", finding: "Service accounts with excessive privileges in Oracle DB", source: "Security Assessment", date: "2024-11", severity: "high" },
          { id: "af-3", finding: "Change management logs missing for 3 production deployments", source: "SOC 2 Auditor", date: "2024-08", severity: "medium" },
          { id: "af-4", finding: "Data retention policy not enforced for transaction history > 7 years", source: "GDPR Review", date: "2024-10", severity: "medium" },
          { id: "af-5", finding: "Backup recovery test not performed in 14 months", source: "DR Assessment", date: "2024-07", severity: "high" },
        ],
        contributorIds: ["maria-thompson", "sarah-chen"],
        findings: [
          {
            id: "gov-1",
            title: "SOC 2 Type II controls baseline documented",
            status: "confirmed",
            aiSurfaced: false,
            description:
              "Mapped to the migration's data path. Maria signed off on the baseline.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "1d ago",
          },
          {
            id: "gov-2",
            title: "Encryption at rest: 31/47 databases (gap)",
            status: "open",
            aiSurfaced: false,
            description:
              "Maria has open feedback to formally add this as a Governance finding so it cascades into Automate.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "30m ago",
          },
          {
            id: "gov-3",
            title: "Audit log retention policy: 7 years",
            status: "confirmed",
            aiSurfaced: false,
            description:
              "Aligns with both Broadcom and Azure-side retention rules.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "4d ago",
          },
        ],
      },
    ],
  },
};

export function getDiscovery(outcomeId: string): OutcomeDiscovery | undefined {
  return DISCOVERY_DATA[outcomeId];
}

export function getDimension(
  outcomeId: string,
  dimensionId: DimensionId
): DiscoveryDimension | undefined {
  return getDiscovery(outcomeId)?.dimensions.find((d) => d.id === dimensionId);
}
