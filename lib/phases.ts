export type PhaseId =
  | "discovery"
  | "orchestrate"
  | "automate"
  | "testing"
  | "plan";

export interface PhaseDef {
  id: PhaseId;
  label: string;
  /** Url path segment after /outcomes/[id]/ */
  path: string;
}

export const PHASES: PhaseDef[] = [
  { id: "discovery", label: "Discovery", path: "discovery" },
  { id: "orchestrate", label: "Orchestrate", path: "orchestrate" },
  { id: "automate", label: "Automate", path: "automate" },
  { id: "testing", label: "Testing & Validation", path: "testing" },
  { id: "plan", label: "Transformation Plan", path: "plan" },
];

export const PHASE_COUNT = PHASES.length;

/** 5-phase MVP math: phasesApproved × 20%. */
export function phaseProgressPercent(phasesApproved: number): number {
  const clamped = Math.max(0, Math.min(PHASE_COUNT, phasesApproved));
  return Math.round((clamped / PHASE_COUNT) * 100);
}

export function getPhase(id: PhaseId): PhaseDef | undefined {
  return PHASES.find((p) => p.id === id);
}

export function getPhaseIndex(id: PhaseId): number {
  return PHASES.findIndex((p) => p.id === id);
}

/**
 * The phase the user is "on" right now. If they're navigated to a specific
 * phase, that wins. Otherwise it's the first unapproved phase. If all are
 * approved, returns the last phase.
 */
export function activePhase(
  phasesApproved: number,
  navigated?: PhaseId
): PhaseId {
  if (navigated) return navigated;
  if (phasesApproved >= PHASE_COUNT) return PHASES[PHASE_COUNT - 1].id;
  return PHASES[Math.max(0, phasesApproved)].id;
}

/** Drives the outcomes list status pill. */
export type OutcomeLifecycle = "planning" | "active" | "completed";

export function outcomeLifecycle(phasesApproved: number): OutcomeLifecycle {
  if (phasesApproved <= 0) return "planning";
  if (phasesApproved >= PHASE_COUNT) return "completed";
  return "active";
}
