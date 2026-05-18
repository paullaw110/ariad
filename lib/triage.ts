import { COLLABORATION, type Role } from "./collaboration";
import { getDiscovery } from "./discovery";
import { getOutcome, OUTCOMES } from "./outcomes";

/** Single source of truth for the simulated logged-in user across the prototype. */
export const CURRENT_USER_ID = "sarah-chen";

export interface NeedsYouBreakdown {
  feedback: number;
  phases: number;
  findings: number;
}

export interface NeedsYouCount extends NeedsYouBreakdown {
  total: number;
}

/**
 * Returns whether the user has approver / owner standing on this outcome.
 * Lookups skip outcomes the user isn't part of (no count surfaced).
 */
function userRoleOn(outcomeId: string, userId: string): Role | undefined {
  const stakeholders = COLLABORATION[outcomeId]?.stakeholders;
  return stakeholders?.find((s) => s.id === userId)?.role;
}

/**
 * Counts items that need the current user's attention on a single outcome.
 *  - Pending feedback the user can decide (owner / approver standing)
 *  - Open Discovery findings on dimensions where the user is a contributor
 *
 * Returns zero for outcomes the user isn't a stakeholder on, and zero for
 * completed outcomes (nothing pending).
 */
export function getNeedsYouCount(outcomeId: string, userId: string = CURRENT_USER_ID): NeedsYouCount {
  const blank: NeedsYouCount = { total: 0, feedback: 0, phases: 0, findings: 0 };
  const outcome = getOutcome(outcomeId);
  if (!outcome) return blank;
  // Completed outcomes don't need anything.
  if (outcome.phasesApproved >= 5) return blank;

  const role = userRoleOn(outcomeId, userId);
  if (!role) return blank;

  const collab = COLLABORATION[outcomeId];

  // Feedback the user can decide on (owners + approvers gate feedback)
  const canDecide = role === "owner" || role === "approver";
  const feedback = canDecide
    ? collab?.feedback.filter((f) => f.status === "pending").length ?? 0
    : 0;

  // Open Discovery findings on dimensions where the user is a contributor.
  // (Owners are interested in everything; approvers are too. Contributors
  // only count their own dimension assignments.)
  const discovery = getDiscovery(outcomeId);
  let findings = 0;
  if (discovery) {
    for (const d of discovery.dimensions) {
      const isOnDimension =
        role === "owner" || role === "approver" || d.contributorIds.includes(userId);
      if (!isOnDimension) continue;
      findings += d.findings.filter(
        (f) => f.status === "open" && f.approval !== "rejected"
      ).length;
    }
  }

  // Phases ready for sign-off — only owners. The prototype doesn't yet model
  // phase-level "ready_for_approval" cleanly, so we count zero for now and
  // leave the field exposed for when that lands.
  const phases = 0;

  return {
    total: feedback + findings + phases,
    feedback,
    findings,
    phases,
  };
}

/** Returns counts for all outcomes the user touches, keyed by outcome id. */
export function getAllNeedsYouCounts(userId: string = CURRENT_USER_ID): Record<string, NeedsYouCount> {
  const out: Record<string, NeedsYouCount> = {};
  for (const o of OUTCOMES) {
    out[o.id] = getNeedsYouCount(o.id, userId);
  }
  return out;
}

/** Sum across all outcomes — drives the "X need you" metric tile. */
export function getTotalNeedsYou(userId: string = CURRENT_USER_ID): number {
  return Object.values(getAllNeedsYouCounts(userId)).reduce(
    (sum, c) => sum + c.total,
    0
  );
}
