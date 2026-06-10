import { PHASE_COUNT, phaseProgressPercent, outcomeLifecycle, type OutcomeLifecycle } from "./phases";

/** Workspace step or section a feedback item can target — phases plus sub-sections. */
export type StudioStepId =
  | "overview"
  | "discovery"
  | "gap"
  | "orchestrate"
  | "automate"
  | "testing"
  | "plan"
  | "transformation";

export type OutcomePriority = "critical" | "high" | "medium" | "low";

export interface OutcomeKeyMetric {
  label: string;
  baseline: string;
  target: string;
}

export interface OutcomeAcceptanceCriterion {
  id: string;
  text: string;
  verified: boolean;
}

export interface OutcomeMilestone {
  date: string;
  label: string;
}

export interface OutcomeTimeline {
  startDate: string;
  endDate: string;
  milestones: OutcomeMilestone[];
}

export interface OutcomeBudget {
  allocatedUSD: number;
}

export type RiskSeverity = "high" | "medium" | "low";

export interface OutcomeRisk {
  id: string;
  title: string;
  severity: RiskSeverity;
}

export interface Outcome {
  id: string;
  name: string;
  summary: string;
  description: string;
  /** 0..PHASE_COUNT. The number of phases that have been signed off. Drives status + progress derivations. */
  phasesApproved: number;
  priority: OutcomePriority;
  ownerName: string;
  ownerTitle: string;
  department: string;
  updatedRelative: string;
  metrics: OutcomeKeyMetric[];
  acceptance: OutcomeAcceptanceCriterion[];
  timeline?: OutcomeTimeline;
  budget?: OutcomeBudget;
  risks?: OutcomeRisk[];
}

/** Derived: lifecycle label for the outcomes list. */
export function getLifecycle(outcome: Outcome): OutcomeLifecycle {
  return outcomeLifecycle(outcome.phasesApproved);
}

/** Derived: progress 0..100. */
export function getProgress(outcome: Outcome): number {
  return phaseProgressPercent(outcome.phasesApproved);
}

/** Derived: whether the outcome is fully approved. */
export function isApproved(outcome: Outcome): boolean {
  return outcome.phasesApproved >= PHASE_COUNT;
}

export const OUTCOMES: Outcome[] = [
  {
    id: "enterprise-data-migration",
    name: "Enterprise Data Migration",
    summary:
      "Migrate legacy SAP ECC 6.0 and Oracle 12c systems to cloud-native Azure.",
    description:
      "Migrate all legacy on-premise databases (Oracle, SQL Server, PostgreSQL) to a unified cloud data platform, ensuring zero data loss, minimal downtime, and full compliance with data governance policies. This outcome supports the broader digital transformation initiative by enabling real-time analytics and reducing infrastructure maintenance costs.",
    phasesApproved: 0,
    priority: "critical",
    ownerName: "Sarah Chen",
    ownerTitle: "VP of Data Engineering",
    department: "Technology & Data",
    updatedRelative: "2 hours ago",
    metrics: [
      { label: "Databases migrated", baseline: "0 / 47", target: "47 / 47" },
      { label: "Data volume transferred", baseline: "0 TB", target: "12.4 TB" },
      { label: "Query performance", baseline: "850ms avg", target: "< 200ms avg" },
      { label: "Infrastructure cost", baseline: "$284K/mo", target: "$165K/mo" },
      { label: "System uptime", baseline: "99.2%", target: "99.95%" },
      {
        label: "Data pipeline latency",
        baseline: "45 min batch",
        target: "< 5 min streaming",
      },
    ],
    acceptance: [
      { id: "ac-1", text: "Zero data loss verified by checksums", verified: false },
      { id: "ac-2", text: "Cutover downtime under 4 hours", verified: false },
      { id: "ac-3", text: "SOC 2 Type II controls maintained throughout", verified: false },
      { id: "ac-4", text: "All 47 databases reachable post-migration", verified: false },
      { id: "ac-5", text: "Sign-off from Data Governance Council", verified: false },
      { id: "ac-6", text: "Runbook published for ongoing operations", verified: false },
    ],
    timeline: {
      startDate: "2026-03-31",
      endDate: "2026-12-30",
      milestones: [
        { date: "2026-04-29", label: "Discovery & assessment complete" },
        { date: "2026-06-14", label: "Non-production migrations complete" },
        { date: "2026-08-29", label: "Phase 1 production migrations (15 databases)" },
        { date: "2026-10-30", label: "Phase 2 production migrations (32 databases)" },
        { date: "2026-12-14", label: "Validation, optimization & handover" },
      ],
    },
    budget: { allocatedUSD: 2_400_000 },
    risks: [
      {
        id: "risk-1",
        title: "Legacy schema incompatibilities may require significant refactoring",
        severity: "high",
      },
      {
        id: "risk-2",
        title: "Vendor lock-in risk with cloud-native data services",
        severity: "medium",
      },
      {
        id: "risk-3",
        title: "Team skill gaps in cloud data platform tooling",
        severity: "high",
      },
      {
        id: "risk-4",
        title: "Regulatory data residency requirements may limit region selection",
        severity: "medium",
      },
    ],
  },
  {
    id: "ai-ml-platform-deployment",
    name: "AI/ML Platform Deployment",
    summary:
      "Deploy enterprise AI platform with 6 autonomous agents for migration support.",
    description:
      "Stand up the internal AI/ML platform across two regions, with governed agent workflows for cost optimization, capacity planning, and migration assistance. Includes model registry, inference fleet, evaluation harness, and audit trail.",
    phasesApproved: 5,
    priority: "low",
    ownerName: "Anika Patel",
    ownerTitle: "Director of Data Science",
    department: "Data Science",
    updatedRelative: "1 week ago",
    metrics: [
      { label: "Autonomous agents deployed", baseline: "0 / 6", target: "6 / 6" },
      { label: "Inference p95 latency", baseline: "—", target: "180ms" },
      { label: "Annual run-rate cost", baseline: "—", target: "$420K" },
      { label: "Model evaluation coverage", baseline: "—", target: "100%" },
      { label: "Audit trail completeness", baseline: "—", target: "100%" },
      { label: "Region availability", baseline: "—", target: "us-east-1, eu-west-1" },
    ],
    acceptance: [
      { id: "aiml-1", text: "All 6 agents pass acceptance test suite", verified: true },
      { id: "aiml-2", text: "Sub-200ms inference p95 in both regions", verified: true },
      { id: "aiml-3", text: "Model registry signed off by Governance", verified: true },
      { id: "aiml-4", text: "Audit trail retained for 7 years", verified: true },
      { id: "aiml-5", text: "Runbook + on-call rotation published", verified: true },
      { id: "aiml-6", text: "Transition to platform ops team complete", verified: true },
    ],
    timeline: {
      startDate: "2026-01-06",
      endDate: "2026-04-30",
      milestones: [
        { date: "2026-01-22", label: "Platform foundation provisioned" },
        { date: "2026-02-12", label: "Model registry + eval harness live" },
        { date: "2026-03-04", label: "First 3 agents in production (us-east-1)" },
        { date: "2026-04-01", label: "Remaining 3 agents + eu-west-1 rollout" },
        { date: "2026-04-30", label: "Handover to platform ops, project closed" },
      ],
    },
    budget: { allocatedUSD: 1_200_000 },
    risks: [
      {
        id: "aiml-risk-1",
        title: "Inference cost overrun if agent fan-out exceeds projections",
        severity: "low",
      },
      {
        id: "aiml-risk-2",
        title: "Cross-region replication lag for the model registry",
        severity: "low",
      },
    ],
  },
  {
    id: "customer-experience-modernization",
    name: "Customer Experience Modernization",
    summary:
      "Redesign customer-facing applications for sub-200ms response times.",
    description:
      "Modernize the customer experience across web and mobile, retiring legacy frontends in favor of a unified design system and edge-rendered delivery. Targets faster perceived performance, reduced operational burden, and consistent brand expression.",
    phasesApproved: 0,
    priority: "high",
    ownerName: "James Rodriguez",
    ownerTitle: "Head of Digital Experience",
    department: "Digital",
    updatedRelative: "1 day ago",
    metrics: [
      { label: "p95 response time", baseline: "640ms", target: "< 200ms" },
      { label: "Lighthouse Performance", baseline: "62", target: "> 90" },
      { label: "Bundle size (first load)", baseline: "1.4 MB", target: "< 300 KB" },
      { label: "Legacy frontends retired", baseline: "0 / 4", target: "4 / 4" },
      { label: "Design system coverage", baseline: "—", target: "≥ 85%" },
    ],
    acceptance: [
      { id: "cx-1", text: "All 4 legacy frontends migrated to the new stack", verified: false },
      { id: "cx-2", text: "Sub-200ms p95 on the top 20 customer flows", verified: false },
      { id: "cx-3", text: "WCAG 2.2 AA conformance certified", verified: false },
      { id: "cx-4", text: "Design system adoption ≥ 85% of components", verified: false },
      { id: "cx-5", text: "Sign-off from Brand + Legal", verified: false },
    ],
    timeline: {
      startDate: "2026-05-05",
      endDate: "2026-12-15",
      milestones: [
        { date: "2026-05-30", label: "Discovery & assessment complete" },
        { date: "2026-07-15", label: "Design system + edge platform GA" },
        { date: "2026-09-30", label: "Marketing site migrated" },
        { date: "2026-11-15", label: "Customer portal migrated" },
        { date: "2026-12-15", label: "Mobile parity + final cutover" },
      ],
    },
    budget: { allocatedUSD: 850_000 },
    risks: [
      {
        id: "cx-risk-1",
        title: "Brand + Legal sign-off cadence may slow cutover",
        severity: "medium",
      },
      {
        id: "cx-risk-2",
        title: "Edge platform learning curve for the existing frontend team",
        severity: "medium",
      },
      {
        id: "cx-risk-3",
        title: "Third-party tag sprawl may regress performance",
        severity: "high",
      },
    ],
  },
  {
    id: "process-automation-initiative",
    name: "Process Automation Initiative",
    summary:
      "Automate 78% of manual approval workflows and reduce credit-check cycle.",
    description:
      "Replace manual operational workflows with governed automation across credit, onboarding, and approvals. Targets faster decision cycles, fewer hand-offs, and an auditable decision trail across the operations org.",
    phasesApproved: 0,
    priority: "medium",
    ownerName: "David Park",
    ownerTitle: "Operations Lead",
    department: "Operations",
    updatedRelative: "3 days ago",
    metrics: [
      { label: "Approval workflows automated", baseline: "0 / 32", target: "25 / 32 (78%)" },
      { label: "Credit-check cycle time", baseline: "4.2 days", target: "< 6 hours" },
      { label: "Manual hand-offs per approval", baseline: "5.6 avg", target: "1.0 avg" },
      { label: "Decision audit trail coverage", baseline: "—", target: "100%" },
    ],
    acceptance: [
      { id: "pa-1", text: "25 of 32 workflows live in production", verified: false },
      { id: "pa-2", text: "Credit-check cycle time under 6 hours", verified: false },
      { id: "pa-3", text: "Audit trail accepted by Compliance", verified: false },
      { id: "pa-4", text: "Operations team trained on the new flow", verified: false },
    ],
    timeline: {
      startDate: "2026-05-12",
      endDate: "2026-11-30",
      milestones: [
        { date: "2026-06-10", label: "Discovery & current-state mapping complete" },
        { date: "2026-07-20", label: "Credit-check workflow live" },
        { date: "2026-09-15", label: "Onboarding workflow live" },
        { date: "2026-10-30", label: "Remaining approval workflows live" },
        { date: "2026-11-30", label: "Operations handover complete" },
      ],
    },
    budget: { allocatedUSD: 620_000 },
    risks: [
      {
        id: "pa-risk-1",
        title: "Regulatory carve-outs may shrink the 78% automation target",
        severity: "medium",
      },
      {
        id: "pa-risk-2",
        title: "Operations staff retraining velocity",
        severity: "low",
      },
    ],
  },
  {
    id: "security-compliance-overhaul",
    name: "Security & Compliance Overhaul",
    summary:
      "Achieve SOC 2 Type II and GDPR compliance across all systems.",
    description:
      "Bring all production systems into SOC 2 Type II and GDPR compliance, including identity, data handling, audit logging, and incident response. The transformation plan is the final phase remaining before formal attestation.",
    phasesApproved: 4,
    priority: "medium",
    ownerName: "Maria Thompson",
    ownerTitle: "Head of Security",
    department: "Security",
    updatedRelative: "4 hours ago",
    metrics: [
      { label: "SOC 2 controls implemented", baseline: "47 / 64", target: "64 / 64" },
      { label: "GDPR data flows mapped", baseline: "18 / 22", target: "22 / 22" },
      { label: "Audit findings open", baseline: "31", target: "0" },
      { label: "MTTR for security incidents", baseline: "48h", target: "< 4h" },
      { label: "Privileged accounts under MFA", baseline: "94%", target: "100%" },
    ],
    acceptance: [
      { id: "sec-1", text: "External SOC 2 Type II auditor sign-off", verified: true },
      { id: "sec-2", text: "GDPR Article 30 record of processing complete", verified: true },
      { id: "sec-3", text: "All 64 SOC 2 controls evidenced", verified: true },
      { id: "sec-4", text: "Incident response runbook tested end-to-end", verified: true },
      { id: "sec-5", text: "Transformation plan signed off by GRC committee", verified: false },
    ],
    timeline: {
      startDate: "2026-02-02",
      endDate: "2026-06-30",
      milestones: [
        { date: "2026-02-28", label: "Discovery & control gap mapping complete" },
        { date: "2026-03-21", label: "Orchestrate plan approved" },
        { date: "2026-04-18", label: "Automate (identity + logging) approved" },
        { date: "2026-05-09", label: "Testing & validation approved" },
        { date: "2026-06-30", label: "Transformation plan signed off" },
      ],
    },
    budget: { allocatedUSD: 480_000 },
    risks: [
      {
        id: "sec-risk-1",
        title: "External auditor scheduling for final attestation",
        severity: "medium",
      },
      {
        id: "sec-risk-2",
        title: "Last-mile remediation on legacy systems past EOL",
        severity: "low",
      },
    ],
  },
];

export function getOutcome(id: string): Outcome | undefined {
  return OUTCOMES.find((o) => o.id === id);
}
