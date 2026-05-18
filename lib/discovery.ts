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
          "Core systems (SAP ERP, Oracle DB, .NET APIs) identified. Gaps remain around middleware dependencies, undocumented integrations, and custom ABAP extent. Infrastructure hosting details partially captured.",
        aiPrompt:
          "What middleware connects your systems? Are there undocumented APIs?",
        dependencyCount: 5,
        dependenciesNeedInfo: 3,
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
          "Key stakeholders, their stance on modernization, cloud skill level, and the systems they own.",
        summary:
          "System ownership identified for primary platforms. Skill gaps in cloud and DevOps partially assessed. Organizational change readiness and stakeholder influence mapping still needed.",
        aiPrompt:
          "Who owns the legacy system? Do you have cloud expertise in-house?",
        contributorIds: ["sarah-chen", "anika-patel"],
        findings: [
          {
            id: "people-sarah-chen",
            title: "Sarah Chen",
            stakeholderRole: "VP Data Engineering",
            stakeholderDepartment: "Engineering",
            stakeholderSkill: "Intermediate",
            stakeholderStance: "Champion",
            ownedSystems: ["SAP ERP", "Custom .NET APIs"],
            status: "open",
            aiSurfaced: false,
            description:
              "Primary sponsor for modernization. Has Azure fundamentals certification. Key decision maker for technical direction.",
            contributorIds: ["sarah-chen"],
            updatedRelative: "1d ago",
          },
          {
            id: "people-james-rodriguez",
            title: "James Rodriguez",
            stakeholderRole: "DBA Lead",
            stakeholderDepartment: "IT Operations",
            stakeholderSkill: "Basic",
            stakeholderStance: "Cautious",
            ownedSystems: ["Oracle Database", "SQL Server"],
            status: "open",
            aiSurfaced: true,
            description:
              "Owns the legacy database fleet. Needs upskilling on cloud-native data services before cutover. Concerned about downtime risk.",
            contributorIds: ["james-rodriguez"],
            updatedRelative: "2h ago",
          },
          {
            id: "people-david-park",
            title: "David Park",
            stakeholderRole: "Cloud Architecture Lead",
            stakeholderDepartment: "Engineering",
            stakeholderSkill: "Advanced",
            stakeholderStance: "Champion",
            ownedSystems: ["AWS", "Azure"],
            status: "open",
            aiSurfaced: false,
            description:
              "Drives cloud strategy across adjacent outcomes. Already approved the equivalent migration coordinator pattern.",
            contributorIds: ["david-park"],
            updatedRelative: "4h ago",
          },
          {
            id: "people-maria-thompson",
            title: "Maria Thompson",
            stakeholderRole: "Security Engineer",
            stakeholderDepartment: "Security",
            stakeholderSkill: "Intermediate",
            stakeholderStance: "Cautious",
            ownedSystems: ["Identity controls", "KMS"],
            status: "open",
            aiSurfaced: true,
            description:
              "Raised SOC 2 / encryption-at-rest gaps in Governance. Needs to be looped into the masking strategy decision.",
            contributorIds: ["maria-thompson"],
            updatedRelative: "30m ago",
          },
          {
            id: "people-anika-patel",
            title: "Anika Patel",
            stakeholderRole: "Senior Data Engineer",
            stakeholderDepartment: "Data",
            stakeholderSkill: "Basic",
            stakeholderStance: "Resistant",
            ownedSystems: ["HR + Procurement schemas"],
            status: "open",
            aiSurfaced: true,
            description:
              "Skeptical of timeline; flagged schema drift unresolved. Needs a clearer answer on partner support before getting on board.",
            contributorIds: ["anika-patel"],
            updatedRelative: "1h ago",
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
