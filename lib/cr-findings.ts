import type { DimensionId } from "./section-state";

export interface CRFinding {
  id: string;
  dimension: DimensionId;
  title: string;
  /** Short body that becomes the "current value" the user is asked to confirm. */
  body: string;
  /** Where this came from in the CR product. Pure breadcrumb. */
  source: "stakeholders" | "metrics" | "acceptance" | "constraints" | "context";
}

/**
 * Mock baseline findings inherited from the Customer Relations product.
 * Heavy on People (CR's wheelhouse), with framing items for Process and
 * Governance. Almost nothing for Technology / Data — those are connector
 * territory.
 */
export const CR_FINDINGS: CRFinding[] = [
  // People — heavy
  {
    id: "cr-people-owner",
    dimension: "people",
    title: "Outcome owner identified",
    body: "Sarah Chen (VP of Data Engineering) is accountable for this outcome.",
    source: "stakeholders",
  },
  {
    id: "cr-people-approvers",
    dimension: "people",
    title: "Two approvers assigned",
    body: "James Rodriguez (Senior Engineering Manager) and David Park (Cloud Architecture Lead) are approving.",
    source: "stakeholders",
  },
  {
    id: "cr-people-contributors",
    dimension: "people",
    title: "Contributor team formed",
    body: "Anika Patel and Maria Thompson are contributing day-to-day.",
    source: "stakeholders",
  },
  {
    id: "cr-people-exec-sponsor",
    dimension: "people",
    title: "Exec sponsorship",
    body: "Lee Watanabe (VP, Customer Engineering) is the exec sponsor — kept in the loop, not approving.",
    source: "stakeholders",
  },

  // Process — framing
  {
    id: "cr-process-cadence",
    dimension: "process",
    title: "Weekly steering cadence",
    body: "Stakeholders meet weekly Thursday 10am for status and decisions. CAB sign-off is monthly.",
    source: "context",
  },
  {
    id: "cr-process-pain-point",
    dimension: "process",
    title: "Top stated pain point",
    body: "Manual cutover coordination across 47 databases — slowest part of every past migration.",
    source: "context",
  },

  // Governance — framing
  {
    id: "cr-gov-compliance-asks",
    dimension: "governance",
    title: "SOC 2 Type II requirement",
    body: "Customer requires the new platform to be SOC 2 Type II in audit window 2026-06-30.",
    source: "constraints",
  },
  {
    id: "cr-gov-data-residency",
    dimension: "governance",
    title: "Data residency constraint",
    body: "All EU customer data must remain in EU regions. No transit through US.",
    source: "constraints",
  },
];

export function crFindingsForDimension(dim: DimensionId): CRFinding[] {
  return CR_FINDINGS.filter((f) => f.dimension === dim);
}
