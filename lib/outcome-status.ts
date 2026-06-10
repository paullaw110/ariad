import { getDiscovery } from "./discovery";
import { getOutcome } from "./outcomes";
import { getPhaseIndex, PHASES, type PhaseId } from "./phases";
import {
  DISCOVERY_DIMENSIONS,
  type SectionStatus,
} from "./section-state";

/**
 * Returns a 3-state status for a rail item: needs_you / waiting / done (mapped
 * onto the richer SectionState union for finer-grained copy in the approval
 * card).
 */
export function getSectionStatus(
  outcomeId: string,
  sectionId: string,
  /** Optional client-side override of phasesApproved. When greater than the
   *  server value, it wins. Used by client components that read live sign-off
   *  state from the feedback-threads store. */
  phasesApprovedOverride?: number
): SectionStatus {
  const outcome = getOutcome(outcomeId);
  const serverValue = outcome?.phasesApproved ?? 0;
  const phasesApproved = Math.max(
    serverValue,
    phasesApprovedOverride ?? 0
  );
  const discovery = getDiscovery(outcomeId);

  // Read-only / configuration surfaces are always ready.
  if (
    sectionId === "overview" ||
    sectionId === "summary" ||
    sectionId === "discovery.connectors" ||
    sectionId === "discovery.gap"
  ) {
    return { state: "ready" };
  }

  // Per-dimension status: derive from findings. Rejected items don't count
  // toward "needs you" — they're explicitly out of scope.
  if (sectionId.startsWith("discovery.")) {
    const dimId = sectionId.split(".")[1];
    if (!DISCOVERY_DIMENSIONS.some((d) => d.id === dimId)) {
      return { state: "ready" };
    }
    const dim = discovery?.dimensions.find((d) => d.id === dimId);
    if (!dim) return { state: "ready" };
    const open = dim.findings.filter(
      (f) => f.status === "open" && f.approval !== "rejected"
    ).length;
    if (open === 0) return { state: "approved" };
    return { state: "needs_you", count: open };
  }

  // Discovery hub: rollup of dimensions + phase approval state.
  if (sectionId === "discovery") {
    const open =
      discovery?.dimensions.reduce(
        (n, d) =>
          n +
          d.findings.filter(
            (f) => f.status === "open" && f.approval !== "rejected"
          ).length,
        0
      ) ?? 0;
    if (phasesApproved >= 1) {
      // Phase signed off. Open findings (if any) are new arrivals; surface as needs_you.
      return open === 0 ? { state: "approved" } : { state: "needs_you", count: open };
    }
    if (open === 0) return { state: "ready_for_approval" };
    return { state: "needs_you", count: open };
  }

  // Recommendation + plan phases.
  const phaseIds: PhaseId[] = ["orchestrate", "automate", "testing", "plan"];
  if (phaseIds.includes(sectionId as PhaseId)) {
    const idx = getPhaseIndex(sectionId as PhaseId);
    if (idx < phasesApproved) return { state: "approved" };
    if (idx === phasesApproved) return { state: "needs_you" };
    return { state: "awaiting_upstream" };
  }

  return { state: "ready" };
}

/** The phase the project is currently working on (data-driven, not URL-driven). */
export function getProjectPhase(outcomeId: string): PhaseId {
  const outcome = getOutcome(outcomeId);
  const approved = outcome?.phasesApproved ?? 0;
  if (approved >= PHASES.length) return PHASES[PHASES.length - 1].id;
  return PHASES[approved].id;
}
