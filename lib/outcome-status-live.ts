"use client";

import { getDiscovery } from "./discovery";
import { useDiscoveryState } from "./discovery-state";
import { useEffectivePhasesApproved } from "./feedback-threads-store";
import { getOutcome } from "./outcomes";
import { getPhaseIndex, PHASES, type PhaseId } from "./phases";
import {
  DISCOVERY_DIMENSIONS,
  type SectionStatus,
} from "./section-state";

/**
 * Client-side counterpart to getSectionStatus that overlays both
 * `useEffectivePhasesApproved` (sign-off advances) and the in-session
 * `findingConfirmation` map. Without this, the rail/approval card would only
 * reflect server-seed status — so confirming items in-session wouldn't move
 * the needle until a hard reload.
 */
export function useEffectiveSectionStatus(
  outcomeId: string,
  sectionId: string
): SectionStatus {
  const outcome = getOutcome(outcomeId);
  const serverApproved = outcome?.phasesApproved ?? 0;
  const phasesApproved = useEffectivePhasesApproved(outcomeId, serverApproved);
  const discovery = getDiscovery(outcomeId);
  const { findingConfirmation } = useDiscoveryState();

  if (
    sectionId === "overview" ||
    sectionId === "summary" ||
    sectionId === "discovery.connectors" ||
    sectionId === "discovery.gap"
  ) {
    return { state: "ready" };
  }

  function openIn(dimFindings: { id: string; status: string }[]): number {
    return dimFindings.filter((f) => {
      const conf = findingConfirmation.get(f.id);
      if (conf === "confirmed" || conf === "rejected") return false;
      return f.status === "open";
    }).length;
  }

  if (sectionId.startsWith("discovery.")) {
    const dimId = sectionId.split(".")[1];
    if (!DISCOVERY_DIMENSIONS.some((d) => d.id === dimId)) {
      return { state: "ready" };
    }
    const dim = discovery?.dimensions.find((d) => d.id === dimId);
    if (!dim) return { state: "ready" };
    const open = openIn(dim.findings);
    if (open === 0) return { state: "approved" };
    return { state: "needs_you", count: open };
  }

  if (sectionId === "discovery") {
    const open =
      discovery?.dimensions.reduce((n, d) => n + openIn(d.findings), 0) ?? 0;
    if (phasesApproved >= 1) {
      return open === 0
        ? { state: "approved" }
        : { state: "needs_you", count: open };
    }
    if (open === 0) return { state: "ready_for_approval" };
    return { state: "needs_you", count: open };
  }

  const phaseIds: PhaseId[] = ["orchestrate", "automate", "testing", "plan"];
  if (phaseIds.includes(sectionId as PhaseId)) {
    const idx = getPhaseIndex(sectionId as PhaseId);
    if (idx < phasesApproved) return { state: "approved" };
    if (idx === phasesApproved) return { state: "ready_for_approval" };
    return { state: "awaiting_upstream" };
  }

  return { state: "ready" };
}

export function nextPhaseAfter(phaseId: PhaseId): PhaseId | null {
  const idx = getPhaseIndex(phaseId);
  if (idx < 0 || idx >= PHASES.length - 1) return null;
  return PHASES[idx + 1].id;
}
