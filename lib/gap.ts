import type { ApprovalState } from "./approval";
import type { DimensionId } from "./section-state";

export type Severity = "high" | "medium" | "low";

export interface GapRow {
  id: string;
  dimension: DimensionId;
  area: string;
  currentState: string;
  targetState: string;
  gapPercent: number;
  severity: Severity;
  approval: ApprovalState;
  /** ID of the OrchestrateAgent recommended to close this gap. */
  recommendationAgentId?: string;
}

export interface ScopeItem {
  id: string;
  title: string;
  dimension: DimensionId;
  /** True if this item exceeds the originally defined budget/timeline. */
  exceedsScope: boolean;
  oneTimeCostUSD: number;
  effortWeeks: number;
  summary: string;
  whyNeeded: string;
  whyOutOfScope?: string;
  ifNotIncluded: string;
  approval: ApprovalState;
}

export interface OutcomeGap {
  outcomeId: string;
  /** Per-dimension overall gap percentages. */
  dimensionGaps: Record<DimensionId, number>;
  overallGapPercent: number;
  overallAssessment: string;
  rows: GapRow[];
  scopeItems: ScopeItem[];
  /** Original defined constraints from upstream Customer Relations. */
  budget: {
    definedUSD: number;
    requiredUSD: number;
  };
}

export const GAP_DATA: Record<string, OutcomeGap> = {
  "enterprise-data-migration": {
    outcomeId: "enterprise-data-migration",
    dimensionGaps: {
      technology: 58,
      data: 52,
      process: 62,
      people: 48,
      governance: 45,
    },
    overallGapPercent: 53,
    overallAssessment:
      "The organization faces a 53% aggregate gap across all five transformation dimensions. The most critical shortfalls are in Process (62%) and Technology (58%), driven by end-of-life platforms and manual workflows. Governance and People dimensions carry moderate gaps tied to absent data ownership structures and limited cloud competencies. Addressing these holistically — rather than in isolation — is essential to avoid creating new bottlenecks while resolving existing ones.",
    rows: [
      // Technology
      {
        id: "gap-tech-erp",
        dimension: "technology",
        area: "Core ERP",
        currentState: "SAP ECC 6.0 EHP7 on-premises (end of maintenance 2027)",
        targetState: "SAP S/4HANA on Azure or equivalent cloud-native ERP",
        gapPercent: 50,
        severity: "high",
        approval: "pending",
        recommendationAgentId: "workflow-schema-migration",
      },
      {
        id: "gap-tech-db",
        dimension: "technology",
        area: "Database",
        currentState: "Oracle 12c (end of extended support), 340 stored procedures",
        targetState: "Azure SQL / Cosmos DB with managed services, zero stored procedure dependencies",
        gapPercent: 65,
        severity: "high",
        approval: "pending",
        recommendationAgentId: "agent-migration-validation",
      },
      {
        id: "gap-tech-middleware",
        dimension: "technology",
        area: "Middleware",
        currentState: ".NET Framework 4.7 APIs (3 services), no documentation",
        targetState: "Containerized .NET 8 microservices on AKS with OpenAPI specs",
        gapPercent: 60,
        severity: "medium",
        approval: "pending",
        recommendationAgentId: "workflow-container-deploy",
      },
      {
        id: "gap-tech-transfer",
        dimension: "technology",
        area: "File Transfer",
        currentState: "Unencrypted FTP with 8 batch jobs, no retry logic",
        targetState: "Azure Data Factory / managed SFTP with monitoring and retry policies",
        gapPercent: 75,
        severity: "high",
        approval: "pending",
        recommendationAgentId: "agent-data-pipeline",
      },
      {
        id: "gap-tech-infra",
        dimension: "technology",
        area: "Infrastructure",
        currentState: "Physical servers in DC-East, manual provisioning (2-week lead time)",
        targetState: "IaC-managed Azure landing zone with auto-scaling, < 1hr provisioning",
        gapPercent: 40,
        severity: "medium",
        approval: "pending",
        recommendationAgentId: "workflow-infra-provision",
      },
      // Data
      {
        id: "gap-data-arch",
        dimension: "data",
        area: "Data Architecture",
        currentState: "Siloed across SAP, Oracle, and network file shares",
        targetState: "Unified data catalog on Azure SQL with real-time integration",
        gapPercent: 70,
        severity: "high",
        approval: "pending",
        recommendationAgentId: "agent-data-discovery",
      },
      {
        id: "gap-data-pii",
        dimension: "data",
        area: "PII & Sensitive Data",
        currentState: "PII scattered across 8 systems without encryption at rest",
        targetState: "Encrypted at rest, masked in non-prod, retention policies enforced",
        gapPercent: 60,
        severity: "high",
        approval: "pending",
        recommendationAgentId: "agent-pii-scanner",
      },
      {
        id: "gap-data-quality",
        dimension: "data",
        area: "Data Quality",
        currentState: "12% duplicate record rate, manual reconciliation",
        targetState: "Automated quality checks, < 2% duplicate rate, real-time reconciliation",
        gapPercent: 45,
        severity: "medium",
        approval: "pending",
        recommendationAgentId: "agent-migration-validation",
      },
      // Process
      {
        id: "gap-process-approvals",
        dimension: "process",
        area: "Approvals",
        currentState: "78% of workflows are manual, email-driven chains",
        targetState: "Digital approvals with SLA tracking and escalation",
        gapPercent: 70,
        severity: "high",
        approval: "pending",
        recommendationAgentId: "agent-approval-routing",
      },
      {
        id: "gap-process-credit",
        dimension: "process",
        area: "Credit-check cycle",
        currentState: "3.2-day cycle time, manual reconciliation",
        targetState: "< 4 hours, automated decisioning with human-in-loop for exceptions",
        gapPercent: 60,
        severity: "medium",
        approval: "pending",
        recommendationAgentId: "agent-approval-routing",
      },
      {
        id: "gap-process-reporting",
        dimension: "process",
        area: "Reporting",
        currentState: "12 hours of manual data collection per report",
        targetState: "Self-serve reporting with sub-minute refresh",
        gapPercent: 55,
        severity: "medium",
        approval: "pending",
        recommendationAgentId: "agent-data-pipeline",
      },
      // People
      {
        id: "gap-people-skills",
        dimension: "people",
        area: "Cloud / DevOps skills",
        currentState: "2 of 12 ops staff certified in cloud platforms",
        targetState: "≥ 10 certified, with two cloud engineers hired",
        gapPercent: 60,
        severity: "high",
        approval: "pending",
        recommendationAgentId: "agent-skills-assessment",
      },
      {
        id: "gap-people-roles",
        dimension: "people",
        area: "Data ownership",
        currentState: "No formal data steward roles across 22 in-scope systems",
        targetState: "1 data steward per dimension, RACI documented",
        gapPercent: 45,
        severity: "medium",
        approval: "pending",
        recommendationAgentId: "agent-skills-assessment",
      },
      // Governance
      {
        id: "gap-gov-soc2",
        dimension: "governance",
        area: "SOC 2 controls",
        currentState: "47 of 64 controls implemented, audit findings open",
        targetState: "64 of 64 implemented, external auditor sign-off",
        gapPercent: 35,
        severity: "medium",
        approval: "pending",
        recommendationAgentId: "workflow-compliance-audit",
      },
      {
        id: "gap-gov-audit",
        dimension: "governance",
        area: "Audit trail",
        currentState: "Informal change management, no audit log retention",
        targetState: "7-year retention, automated evidence pipeline",
        gapPercent: 55,
        severity: "high",
        approval: "pending",
        recommendationAgentId: "workflow-compliance-audit",
      },
    ],
    scopeItems: [
      {
        id: "scope-sap-s4hana",
        title: "SAP S/4HANA Migration",
        dimension: "technology",
        exceedsScope: true,
        oneTimeCostUSD: 145_000,
        effortWeeks: 9,
        summary: "Full migration from SAP ECC 6.0 to S/4HANA Cloud including custom ABAP rework",
        whyNeeded:
          "SAP ECC 6.0 reaches end of maintenance in 2027. Without migration the organization loses vendor support, security patches, and compliance certification capability. This is a hard requirement for the defined goal.",
        whyOutOfScope:
          "Migration cost ($145K) and timeline (9 weeks) exceed the defined budget and schedule constraints — but it is non-negotiable because vendor end-of-life eliminates the option to defer.",
        ifNotIncluded:
          "Remaining on SAP ECC 6.0 means no vendor security patches, inability to achieve SOC 2 certification, and progressively degrading system performance.",
        approval: "pending",
      },
      {
        id: "scope-data-arch",
        title: "Data Architecture Unification",
        dimension: "data",
        exceedsScope: false,
        oneTimeCostUSD: 68_000,
        effortWeeks: 3,
        summary: "Consolidate siloed Oracle, SAP, and file share data into Azure SQL with validation",
        whyNeeded:
          "Siloed data prevents real-time reporting, creates a 12% duplicate record rate, and blocks automation. Unification is the foundation for every other transformation dimension.",
        ifNotIncluded:
          "Continued data silos mean 24hr reporting latency, manual reconciliation costing $120K/yr, and inability to deploy AI/ML capabilities.",
        approval: "pending",
      },
      {
        id: "scope-soc2",
        title: "SOC 2 Type I Compliance",
        dimension: "governance",
        exceedsScope: true,
        oneTimeCostUSD: 55_000,
        effortWeeks: 4,
        summary: "Implement controls, RBAC, audit logging, and achieve SOC 2 Type I certification",
        whyNeeded:
          "Defined success criteria include 99.95% SLA which requires SOC 2-grade operational controls. Multiple enterprise customers require SOC 2 certification as a procurement prerequisite.",
        whyOutOfScope:
          "Compliance certification involves third-party audit fees and remediation work that push beyond the initial budget — but it is required to meet the 99.95% SLA success criterion and unlock enterprise revenue.",
        ifNotIncluded:
          "Without SOC 2, the organization cannot close enterprise deals requiring compliance attestation, estimated at $2M+ in pipeline revenue at risk.",
        approval: "pending",
      },
      {
        id: "scope-upskilling",
        title: "Cloud Engineering Upskilling",
        dimension: "people",
        exceedsScope: false,
        oneTimeCostUSD: 45_000,
        effortWeeks: 4,
        summary: "Azure certification, DevOps training, and hiring 2 cloud engineers",
        whyNeeded:
          "Only 2 of 12 ops staff have cloud certifications. Without upskilling the organization becomes permanently dependent on external contractors, costing 3-4x more long-term.",
        ifNotIncluded:
          "Contractor dependency at $250/hr vs. internal capacity at $75/hr. Critical knowledge leaves with each contractor rotation.",
        approval: "pending",
      },
      {
        id: "scope-process",
        title: "End-to-End Process Automation",
        dimension: "process",
        exceedsScope: true,
        oneTimeCostUSD: 82_000,
        effortWeeks: 6,
        summary: "Re-engineer order-to-cash, credit checks, and approval workflows with digital automation",
        whyNeeded:
          "Manual processes have a 3-day cycle time vs. target of < 4 hours. The defined performance targets cannot be met without process re-engineering.",
        whyOutOfScope:
          "Process automation work was scoped as a phase-2 initiative but the dependency analysis shows it must come first to unlock the SLA target.",
        ifNotIncluded:
          "Approval bottlenecks remain a constraint on every downstream workflow, capping the realized value of the platform migration.",
        approval: "pending",
      },
    ],
    budget: { definedUSD: 500_000, requiredUSD: 395_000 },
  },
};

export function getGap(outcomeId: string): OutcomeGap | undefined {
  return GAP_DATA[outcomeId];
}
