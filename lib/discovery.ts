import type { ApprovalState } from "./approval";
import type { DimensionId } from "./section-state";

export type FindingStatus = "open" | "confirmed";
export type FindingOrigin = "connector" | "ai" | "human";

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

export interface DiscoveryDimension {
  id: DimensionId;
  label: string;
  description: string;
  findings: DiscoveryFinding[];
  contributorIds: string[];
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
        contributorIds: ["anika-patel", "david-park"],
        findings: [
          {
            id: "tech-1",
            title: "47 source databases catalogued",
            status: "confirmed",
            aiSurfaced: false,
            description:
              "Oracle ECC 6.0 (31), SQL Server 2016 (10), PostgreSQL 11 (6). Inventory verified against CMDB.",
            contributorIds: ["anika-patel"],
            updatedRelative: "1d ago",
          },
          {
            id: "tech-2",
            title: "Connection pooler capacity may be insufficient for cutover load",
            status: "open",
            aiSurfaced: true,
            description:
              "Current PgBouncer config allows 500 connections; modeled cutover spike is 720. Recommend +50% headroom.",
            contributorIds: [],
            updatedRelative: "2h ago",
          },
          {
            id: "tech-3",
            title: "Cross-region replication enabled on 31/47 databases",
            status: "open",
            aiSurfaced: false,
            description:
              "16 databases lack a DR replica. Confirm whether these are intentional (dev/test) or coverage gaps.",
            contributorIds: ["david-park"],
            updatedRelative: "5h ago",
          },
        ],
      },
      {
        id: "data",
        label: "Data",
        description: "Schemas, data volumes, classifications, and quality.",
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
        description: "Roles, on-call coverage, training, vendor relationships.",
        contributorIds: ["sarah-chen", "lee-watanabe"],
        findings: [
          {
            id: "people-1",
            title: "On-call rotation: 6 engineers, weekly handoff",
            status: "confirmed",
            aiSurfaced: false,
            description:
              "Confirmed coverage spans both source and target environments.",
            contributorIds: ["sarah-chen"],
            updatedRelative: "2d ago",
          },
          {
            id: "people-2",
            title: "External vendor support contract expires 2026-08-01",
            status: "open",
            aiSurfaced: true,
            description:
              "Vendor renewal not yet kicked off. Confirm if needed for the cutover window.",
            contributorIds: [],
            updatedRelative: "6h ago",
          },
        ],
      },
      {
        id: "governance",
        label: "Governance",
        description: "Compliance, audit, encryption, retention, controls.",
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
