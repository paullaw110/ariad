import { isStructuralCorrection } from "./correction-classification";
import type {
  DiscoveryDimension,
  DiscoveryFinding,
  FindingPatch,
  RelatedFindingRef,
} from "./discovery";

/**
 * What gets affected when a correction is applied. Used by the correction
 * surfaces (Tell Ariad proposal, pencil edit, Ariad noted strip) to surface
 * blast radius BEFORE the user commits — so corrections aren't made blind.
 *
 *   - relatedFindings: other findings in the SAME dimension that reference
 *     the corrected one. User can review them after applying.
 *   - downstreamSections: later phases (Orchestrate, Automate, Testing,
 *     Plan) whose generated content depends on this finding and would be
 *     flagged for re-approval.
 */

export type DownstreamPhase =
  | "orchestrate"
  | "automate"
  | "testing"
  | "plan";

export interface DownstreamSection {
  phase: DownstreamPhase;
  label: string;
  reason: string;
}

export interface CorrectionImpact {
  relatedFindings: RelatedFindingRef[];
  downstreamSections: DownstreamSection[];
}

/**
 * Compute what later phases would regenerate. Rules are deliberately simple
 * and deterministic so the prototype is predictable; real Ariad would walk
 * an actual dependency graph.
 *
 * Heuristics:
 *   - Structural changes (severity / category) → Orchestrate (priority) + Plan (timeline)
 *   - Version changes                          → Automate (upgrade scripts) + Testing (compat)
 *   - Location changes                         → Orchestrate (data path) + Automate (deploy targets)
 *   - Description-only                         → no downstream impact
 */
export function downstreamSectionsForPatch(
  patch: FindingPatch
): DownstreamSection[] {
  const sections: DownstreamSection[] = [];
  const seen = new Set<DownstreamPhase>();

  function add(section: DownstreamSection) {
    if (seen.has(section.phase)) return;
    seen.add(section.phase);
    sections.push(section);
  }

  if (isStructuralCorrection(patch)) {
    add({
      phase: "orchestrate",
      label: "Orchestrate plan",
      reason: "Priority / ordering would re-rank",
    });
    add({
      phase: "plan",
      label: "Transformation plan",
      reason: "Timeline & risk surface would refresh",
    });
  }

  if (patch.version !== undefined) {
    add({
      phase: "automate",
      label: "Automate scripts",
      reason: "Upgrade & migration scripts would re-validate",
    });
    add({
      phase: "testing",
      label: "Testing & validation",
      reason: "Version compatibility would re-check",
    });
  }

  if (patch.location !== undefined) {
    add({
      phase: "orchestrate",
      label: "Orchestrate plan",
      reason: "Data path / deployment topology would re-route",
    });
    add({
      phase: "automate",
      label: "Automate scripts",
      reason: "Deployment targets would update",
    });
  }

  // Description-only patches don't trigger downstream — they're context
  // annotations rather than structural changes.
  return sections;
}

/** Combine related-findings + downstream-sections into a single payload. */
export function computeCorrectionImpact(
  finding: DiscoveryFinding,
  dimension: DiscoveryDimension,
  patch: FindingPatch
): CorrectionImpact {
  return {
    relatedFindings: relatedFindings(finding, dimension),
    downstreamSections: downstreamSectionsForPatch(patch),
  };
}

// Re-exported from discovery-state but inlined here to avoid a "use client"
// boundary leak — this module is pure logic and can be imported anywhere.
const SUBJECT_STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "into",
  "database", "system", "systems", "service", "services",
  "platform", "platforms", "server", "servers",
  "middleware", "framework", "api", "apis",
]);

function subjectFromTitle(title: string): string | null {
  const tokens = title
    .split(/[^A-Za-z0-9]+/)
    .filter((t) => t.length >= 2);
  for (const t of tokens) {
    const lower = t.toLowerCase();
    if (lower.length < 3) continue;
    if (SUBJECT_STOPWORDS.has(lower)) continue;
    return lower;
  }
  return null;
}

function relatedFindings(
  finding: DiscoveryFinding,
  dimension: DiscoveryDimension
): RelatedFindingRef[] {
  const subject = subjectFromTitle(finding.title);
  if (!subject) return [];
  return dimension.findings
    .filter((f) => f.id !== finding.id)
    .filter((f) => {
      const hay = `${f.title} ${f.description}`.toLowerCase();
      return hay.includes(subject);
    })
    .map((f) => ({ id: f.id, title: f.title, dimensionId: dimension.id }));
}
