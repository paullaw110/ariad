import type { FindingPatch } from "./discovery";

/**
 * Classify whether a correction is "structural" (changes the kind of system or
 * its risk posture) vs "trivial" (typo, version bump, location text). Trivial
 * corrections apply immediately; structural corrections create an approval
 * thread that an approver must sign off on before the finding updates.
 *
 * Rule, kept deliberately simple so it's easy to tune in one place:
 *   - severity change → structural (risk posture)
 *   - category change → structural (kind of system)
 *   - everything else → trivial
 */
export function isStructuralCorrection(patch: FindingPatch): boolean {
  if (patch.severity !== undefined) return true;
  if (patch.category !== undefined) return true;
  return false;
}

export type CorrectionStatus = "applied" | "pending" | "approved" | "rejected";
