import type { DiscoveryFinding, FindingPatch } from "./discovery";

/**
 * Prototype-quality parser that turns free-text feedback into a proposed
 * FindingPatch. NOT real NLP — keyword matching only. Real Ariad would do
 * this with an LLM call; here we simulate the "AI takes it as input and
 * regenerates" behavior with deterministic rules so the demo works offline.
 *
 * Rules, in order:
 *   1. Version — matches "v?\d+(c|\.\d+)" + optional descriptor word after
 *   2. Location — matches DC-East / DC-West / on-premises / cloud / AWS / Azure / GCP
 *   3. Severity — escalation cues ("critical", "high risk") or de-escalation
 *      cues ("low risk", "no longer critical")
 *   4. Description — falls back to appending the feedback when nothing else
 *      matched, so the user's input is never lost
 */

const VERSION_PATTERNS: RegExp[] = [
  // "upgraded to 19c" / "upgraded to v2.4" / "moved to 19c Enterprise"
  /(?:upgraded|moved|migrated)\s+to\s+(v?\d+\w*(?:\s+\w+)?)/i,
  // "now on 19c" / "running 19c"
  /(?:now\s+on|running|currently)\s+(v?\d+\w*(?:\s+\w+)?)/i,
  // "version 19c"
  /version\s+(v?\d+[\w\.]*)/i,
  // bare standalone "19c", "v2.4", "12c Release 2"
  /\b(v?\d+\.?\d*(?:c|[A-Z])?\w*)\b/,
];

const LOCATION_HINTS: Array<{ match: RegExp; render: (m: RegExpMatchArray) => string }> = [
  { match: /DC[-\s]?East/i, render: () => "On-premises (DC-East)" },
  { match: /DC[-\s]?West/i, render: () => "On-premises (DC-West)" },
  { match: /\b(AWS|Amazon Web Services)\b/i, render: () => "AWS" },
  { match: /\b(Azure)\b/i, render: () => "Azure" },
  { match: /\b(GCP|Google Cloud)\b/i, render: () => "GCP" },
  { match: /\b(on[-\s]?prem(?:ises)?)\b/i, render: () => "On-premises" },
  { match: /\b(cloud)\b/i, render: () => "Cloud" },
];

const SEVERITY_ESCALATE = /\b(critical|high\s+risk|blocker|urgent|p0|p1)\b/i;
const SEVERITY_DESCALATE = /\b(low\s+risk|stable|not\s+(?:critical|urgent)|no\s+longer\s+critical)\b/i;

const DECOMMISSION = /\b(decommission(?:ed|ing)?|retired|removed|sunset)\b/i;

export interface ParsedFeedback {
  patch: FindingPatch;
  /** Per-key explanations Ariad would say. Display these in the proposal UI. */
  rationale: Partial<Record<keyof FindingPatch, string>>;
  /** True when at least one field changed. */
  hasChange: boolean;
  /** True when the only inferred change is the description-append fallback —
   *  Ariad couldn't identify a specific field. The conversational composer
   *  uses this to ask a clarifying question instead of jumping to a diff. */
  lowConfidence: boolean;
}

/** Parse free-text feedback against an existing finding, producing a proposed patch. */
export function parseFeedbackToPatch(
  text: string,
  finding: DiscoveryFinding
): ParsedFeedback {
  const trimmed = text.trim();
  const patch: FindingPatch = {};
  const rationale: ParsedFeedback["rationale"] = {};

  if (!trimmed) {
    return { patch, rationale, hasChange: false, lowConfidence: true };
  }

  // 1. Version
  for (const pat of VERSION_PATTERNS) {
    const m = trimmed.match(pat);
    if (m && m[1]) {
      const next = m[1].trim();
      if (next.toLowerCase() !== (finding.version ?? "").toLowerCase()) {
        patch.version = next;
        rationale.version = `Detected version reference "${next}"`;
        break;
      }
    }
  }

  // 2. Location
  for (const { match, render } of LOCATION_HINTS) {
    const m = trimmed.match(match);
    if (m) {
      const next = render(m);
      if (next.toLowerCase() !== (finding.location ?? "").toLowerCase()) {
        patch.location = next;
        rationale.location = `Detected location reference "${m[0]}"`;
        break;
      }
    }
  }

  // 3. Severity
  if (SEVERITY_ESCALATE.test(trimmed) && finding.severity !== "critical") {
    patch.severity = "critical";
    rationale.severity = "Escalation keyword detected";
  } else if (SEVERITY_DESCALATE.test(trimmed) && finding.severity === "critical") {
    patch.severity = "attention";
    rationale.severity = "De-escalation keyword detected";
  }

  // 4. Description fallback — only when nothing structural matched.
  const matchedAnything =
    patch.version !== undefined ||
    patch.location !== undefined ||
    patch.severity !== undefined;

  if (!matchedAnything) {
    // Don't blindly replace; append the note so the original description
    // survives. Truncate the existing description to keep things readable.
    const existing = finding.description.trim();
    const appended = existing
      ? `${existing}\n\nUser note: ${trimmed}`
      : trimmed;
    if (appended !== existing) {
      patch.description = appended;
      rationale.description = "Appended your note to the description";
    }
  }

  // Side-channel hints — surfaced in rationale but don't drive structural patches.
  if (DECOMMISSION.test(trimmed)) {
    rationale.description = (rationale.description ?? "") +
      (rationale.description ? " · " : "") +
      "Mentions decommissioning — you may also want to Reject this finding.";
  }

  // Low confidence when the ONLY field touched is the description fallback —
  // there was no structural detection (version/location/severity/etc.). The
  // composer treats this as "Ariad isn't sure" and asks for clarification.
  const onlyDescription =
    !matchedAnything && patch.description !== undefined &&
    Object.keys(patch).length === 1;

  return {
    patch,
    rationale,
    hasChange: Object.keys(patch).length > 0,
    lowConfidence: onlyDescription,
  };
}
