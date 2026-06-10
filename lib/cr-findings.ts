import type {
  StakeholderSkillLevel,
  StakeholderStance,
} from "./discovery";
import type { DimensionId } from "./section-state";

export interface CRFinding {
  id: string;
  dimension: DimensionId;
  title: string;
  /** Short body that becomes the "current value" the user is asked to confirm. */
  body: string;
  /** Where this came from in the CR product. Pure breadcrumb. */
  source: "stakeholders" | "metrics" | "acceptance" | "constraints" | "context";
  /** Stakeholder profile — present only on CR rows that carry a person. When
   *  set, confirming the row produces a stakeholder card on the People dim. */
  stakeholder?: {
    role: string;
    department: string;
    skill: StakeholderSkillLevel;
    stance: StakeholderStance;
    ownedSystems: string[];
  };
}

/**
 * Mock baseline findings inherited from the Customer Relations product.
 * Heavy on People (CR's wheelhouse), with framing items for Process and
 * Governance. Almost nothing for Technology / Data — those are connector
 * territory.
 */
export const CR_FINDINGS: CRFinding[] = [
  // People — most stakeholders surface via SAP and GitHub scans (their
  // module/code ownership). CR contributes only the people who don't show up
  // in either system — e.g. security, who's a relationship layer.
  {
    id: "cr-people-maria-thompson",
    dimension: "people",
    title: "Maria Thompson",
    body: "Raised SOC 2 / encryption-at-rest gaps in Governance. Needs to be looped into the masking strategy decision.",
    source: "stakeholders",
    stakeholder: {
      role: "Security Engineer",
      department: "Security",
      skill: "Intermediate",
      stance: "Cautious",
      ownedSystems: ["Identity controls", "KMS"],
    },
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
