"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import type { Connector, ConnectorStatus } from "./connectors";
import { isStructuralCorrection } from "./correction-classification";
import type { CRFinding } from "./cr-findings";
import {
  applyFindingPatch,
  type CorrectionEvent,
  type DiscoveryDimension,
  type DiscoveryFinding,
  type FindingPatch,
  type RelatedFindingRef,
} from "./discovery";
import type { DimensionId } from "./section-state";

/**
 * Which connector vendors feed each dimension. Drives the dimension coverage %
 * (synced vendors / recommended vendors) and the per-dimension connector badge
 * row. Vendor strings must match Connector.vendor exactly.
 */
export const VENDOR_MAP: Record<DimensionId, string[]> = {
  technology: ["Azure", "AWS", "SAP", "GitHub"],
  data: ["Oracle", "SQL Server"],
  process: ["Jira / ServiceNow"],
  // People is a stakeholder map — there is no realistic connector source for
  // stance / cloud skill / system ownership. Comes from Customer Relations
  // (formal team) + the AI Interview / workshop. Entra ID stays on governance
  // where directory data (users, groups, policies) actually belongs.
  people: [],
  governance: ["Entra ID"],
};

/**
 * Dimensions whose confidence is primarily driven by connector sync. For other
 * dimensions, connectors are a secondary signal and the empty state should not
 * read as a nag — evidence comes mostly from interviews, CR review, and human
 * input. See <DimensionConnectorBadges> for the rendered consequence.
 */
export const CONNECTOR_PRIMARY_DIMENSIONS: DimensionId[] = [
  "technology",
  "data",
];

export function isConnectorPrimary(dim: DimensionId): boolean {
  return CONNECTOR_PRIMARY_DIMENSIONS.includes(dim);
}

/**
 * Which AI interview question ids fan out into each dimension. Empty by default
 * — prototype state. Used by dimensionCoverage to factor interview completion.
 */
export const INTERVIEW_BY_DIM: Record<DimensionId, string[]> = {
  technology: [],
  data: [],
  process: [],
  people: [],
  governance: [],
};

/**
 * In-session state for the guided Discovery workflow. Owns connector sync
 * status, per-finding confirmation state (CR + scan), interview answers, and
 * skipped prompt ids. Survives navigation within an outcome; resets on full
 * reload.
 */

export type ItemConfirmation = "pending" | "confirmed" | "rejected";

export interface InterviewAnswer {
  questionId: string;
  body: string;
  /** Future: timestamp / author. */
}

interface DiscoveryStateValue {
  connectors: Connector[];
  /** Dimension findings, mutable so confirm-scan prompts can flip state. */
  dimensions: DiscoveryDimension[];
  /** CR-inherited findings + their confirmation state. */
  crFindings: CRFinding[];
  crConfirmation: Map<string, ItemConfirmation>;
  /** Per-discovery-finding confirmation state, overlayed on top of seed. */
  findingConfirmation: Map<string, ItemConfirmation>;
  /** Map of questionId → answer text. */
  interviewAnswers: Map<string, InterviewAnswer>;
  /** Prompt ids the user has explicitly skipped. They re-appear at the bottom. */
  skippedPromptIds: Set<string>;
  /** Per-finding correction patches, applied on top of the seed. */
  findingPatches: Map<string, FindingPatch>;
  /** Global log of correction events, most recent first. Powers the Ariad ack feed. */
  correctionLog: CorrectionEvent[];
  /**
   * In-session findings produced by an empty-state flow (connector scan,
   * confirmed CR rows, or AI Interview answers). Merged into the dim's
   * server-side findings on the client so the empty state transitions to the
   * populated layout as flows complete.
   */
  discoveredFindings: Map<DimensionId, DiscoveryFinding[]>;

  // mutations
  syncConnector: (id: string) => void;
  setCrFindingState: (id: string, state: ItemConfirmation) => void;
  setFindingConfirmation: (id: string, state: ItemConfirmation) => void;
  saveInterviewAnswer: (questionId: string, body: string) => void;
  skipPrompt: (promptId: string) => void;
  unskipPrompt: (promptId: string) => void;
  correctFinding: (findingId: string, patch: FindingPatch) => void;
  approveCorrection: (eventId: string) => void;
  rejectCorrection: (eventId: string) => void;
  dismissRelatedFromCorrection: (eventId: string, findingId: string) => void;
  appendDiscoveredFindings: (
    dim: DimensionId,
    findings: DiscoveryFinding[]
  ) => void;
}

/** Mock approver name shown on pending structural corrections. */
const MOCK_APPROVER = "David Park";

/**
 * Tokens we don't treat as meaningful when extracting a "subject term" from a
 * finding's title — generic words that match too many other findings.
 */
const SUBJECT_STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "into",
  "database", "system", "systems", "service", "services",
  "platform", "platforms", "server", "servers",
  "middleware", "framework", "api", "apis",
]);

/**
 * Pull a likely subject from a finding's title — first non-stopword token of
 * length >= 3, lowercased. "Oracle Database" → "oracle"; "Middleware (IBM MQ)"
 * → "ibm". Returns null when nothing useful surfaces.
 */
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

/**
 * Other findings in the same dimension that reference the corrected one (by
 * subject term in title or description). Excludes the corrected finding itself.
 */
function relatedFindingsForCorrection(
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

const Ctx = createContext<DiscoveryStateValue | null>(null);

export function DiscoveryStateProvider({
  children,
  initialConnectors,
  initialDimensions,
  initialCrFindings,
}: {
  children: React.ReactNode;
  initialConnectors: Connector[];
  initialDimensions: DiscoveryDimension[];
  initialCrFindings: CRFinding[];
}) {
  const [connectors, setConnectors] = useState<Connector[]>(initialConnectors);
  // dimensions don't need to mutate in MVP — finding state lives in maps.
  const [dimensions] = useState<DiscoveryDimension[]>(initialDimensions);
  const [crFindings] = useState<CRFinding[]>(initialCrFindings);
  const [crConfirmation, setCrConfirmation] = useState<
    Map<string, ItemConfirmation>
  >(() => new Map());
  const [findingConfirmation, setFindingConf] = useState<
    Map<string, ItemConfirmation>
  >(() => new Map());
  const [interviewAnswers, setInterviewAnswers] = useState<
    Map<string, InterviewAnswer>
  >(() => new Map());
  const [skippedPromptIds, setSkipped] = useState<Set<string>>(
    () => new Set()
  );
  const [findingPatches, setFindingPatches] = useState<
    Map<string, FindingPatch>
  >(() => new Map());
  const [correctionLog, setCorrectionLog] = useState<CorrectionEvent[]>(() => []);
  const [discoveredFindings, setDiscoveredFindings] = useState<
    Map<DimensionId, DiscoveryFinding[]>
  >(() => new Map());

  const syncConnector = useCallback((id: string) => {
    setConnectors((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              status: "synced" as ConnectorStatus,
              lastSyncRelative: "just now",
              recordsIngestedLastRun:
                (c.recordsIngestedLastRun ?? 0) + 24,
            }
          : c
      )
    );
  }, []);

  const setCrFindingState = useCallback(
    (id: string, state: ItemConfirmation) => {
      setCrConfirmation((prev) => {
        const next = new Map(prev);
        next.set(id, state);
        return next;
      });
    },
    []
  );

  const setFindingConfirmation = useCallback(
    (id: string, state: ItemConfirmation) => {
      setFindingConf((prev) => {
        const next = new Map(prev);
        next.set(id, state);
        return next;
      });
    },
    []
  );

  const saveInterviewAnswer = useCallback(
    (questionId: string, body: string) => {
      const trimmed = body.trim();
      setInterviewAnswers((prev) => {
        const next = new Map(prev);
        if (!trimmed) {
          next.delete(questionId);
        } else {
          next.set(questionId, { questionId, body: trimmed });
        }
        return next;
      });
    },
    []
  );

  const skipPrompt = useCallback((promptId: string) => {
    setSkipped((prev) => {
      if (prev.has(promptId)) return prev;
      const next = new Set(prev);
      next.add(promptId);
      return next;
    });
  }, []);

  const unskipPrompt = useCallback((promptId: string) => {
    setSkipped((prev) => {
      if (!prev.has(promptId)) return prev;
      const next = new Set(prev);
      next.delete(promptId);
      return next;
    });
  }, []);

  const correctFinding = useCallback(
    (findingId: string, patch: FindingPatch) => {
      // Build patch + previous snapshot. Look up the finding (with any prior
      // patch already applied) to capture pre-values for the keys being
      // changed.
      let resolvedDimensionId: string | undefined;
      let resolvedDimension: DiscoveryDimension | undefined;
      let resolvedFinding: DiscoveryFinding | undefined;
      let findingTitle = "";
      let previous: FindingPatch = {};

      setDimensionsAndCompute: {
        for (const dim of dimensions) {
          const seed = dim.findings.find((f) => f.id === findingId);
          if (!seed) continue;
          resolvedDimensionId = dim.id;
          resolvedDimension = dim;
          const current = applyFindingPatch(seed, findingPatches.get(findingId));
          resolvedFinding = current;
          findingTitle = current.title;
          for (const key of Object.keys(patch) as Array<keyof FindingPatch>) {
            // @ts-expect-error — heterogeneous keys are fine for a copy.
            previous[key] = current[key];
          }
          break setDimensionsAndCompute;
        }
      }

      if (!resolvedDimensionId || !resolvedDimension || !resolvedFinding) return;

      // Strip no-op fields from the patch.
      const cleanedPatch: FindingPatch = {};
      for (const key of Object.keys(patch) as Array<keyof FindingPatch>) {
        const next = patch[key];
        const prev = previous[key];
        if (next === prev || next === undefined) continue;
        // @ts-expect-error — heterogeneous keys.
        cleanedPatch[key] = next;
      }
      if (Object.keys(cleanedPatch).length === 0) return;

      const structural = isStructuralCorrection(cleanedPatch);

      // Trivial: apply the patch to findingPatches immediately so the finding
      // reflects the change. Structural: do NOT apply yet — wait for approval.
      if (!structural) {
        setFindingPatches((prevMap) => {
          const merged = new Map(prevMap);
          const existing = merged.get(findingId) ?? {};
          merged.set(findingId, { ...existing, ...cleanedPatch });
          return merged;
        });
      }

      const relatedFindings = relatedFindingsForCorrection(
        resolvedFinding,
        resolvedDimension
      );

      const event: CorrectionEvent = {
        id: `corr-${findingId}-${Date.now()}`,
        findingId,
        findingTitle,
        dimensionId: resolvedDimensionId,
        patch: cleanedPatch,
        previous,
        atRelative: "just now",
        status: structural ? "pending" : "applied",
        approverName: structural ? MOCK_APPROVER : undefined,
        relatedFindings,
        dismissedRelated: [],
      };
      setCorrectionLog((prev) => [event, ...prev]);
    },
    [dimensions, findingPatches]
  );

  const dismissRelatedFromCorrection = useCallback(
    (eventId: string, findingId: string) => {
      setCorrectionLog((prev) =>
        prev.map((e) =>
          e.id === eventId
            ? {
                ...e,
                dismissedRelated: e.dismissedRelated.includes(findingId)
                  ? e.dismissedRelated
                  : [...e.dismissedRelated, findingId],
              }
            : e
        )
      );
    },
    []
  );

  const approveCorrection = useCallback((eventId: string) => {
    setCorrectionLog((prev) => {
      const event = prev.find((e) => e.id === eventId);
      if (!event || event.status !== "pending") return prev;
      // Apply the patch now.
      setFindingPatches((prevMap) => {
        const merged = new Map(prevMap);
        const existing = merged.get(event.findingId) ?? {};
        merged.set(event.findingId, { ...existing, ...event.patch });
        return merged;
      });
      return prev.map((e) =>
        e.id === eventId
          ? { ...e, status: "approved", decidedBy: MOCK_APPROVER }
          : e
      );
    });
  }, []);

  const rejectCorrection = useCallback((eventId: string) => {
    setCorrectionLog((prev) =>
      prev.map((e) =>
        e.id === eventId && e.status === "pending"
          ? { ...e, status: "rejected", decidedBy: MOCK_APPROVER }
          : e
      )
    );
  }, []);

  const appendDiscoveredFindings = useCallback(
    (dim: DimensionId, findings: DiscoveryFinding[]) => {
      if (findings.length === 0) return;
      setDiscoveredFindings((prev) => {
        const next = new Map(prev);
        const existing = next.get(dim) ?? [];
        // De-dup by id so re-running a flow doesn't double up.
        const existingIds = new Set(existing.map((f) => f.id));
        const merged = [
          ...existing,
          ...findings.filter((f) => !existingIds.has(f.id)),
        ];
        next.set(dim, merged);
        return next;
      });
    },
    []
  );

  const value = useMemo<DiscoveryStateValue>(
    () => ({
      connectors,
      dimensions,
      crFindings,
      crConfirmation,
      findingConfirmation,
      interviewAnswers,
      skippedPromptIds,
      findingPatches,
      correctionLog,
      discoveredFindings,
      syncConnector,
      setCrFindingState,
      setFindingConfirmation,
      saveInterviewAnswer,
      skipPrompt,
      unskipPrompt,
      correctFinding,
      approveCorrection,
      rejectCorrection,
      dismissRelatedFromCorrection,
      appendDiscoveredFindings,
    }),
    [
      connectors,
      dimensions,
      crFindings,
      crConfirmation,
      findingConfirmation,
      interviewAnswers,
      skippedPromptIds,
      findingPatches,
      correctionLog,
      discoveredFindings,
      syncConnector,
      setCrFindingState,
      setFindingConfirmation,
      saveInterviewAnswer,
      skipPrompt,
      unskipPrompt,
      correctFinding,
      approveCorrection,
      rejectCorrection,
      dismissRelatedFromCorrection,
      appendDiscoveredFindings,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDiscoveryState(): DiscoveryStateValue {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error(
      "useDiscoveryState must be used inside <DiscoveryStateProvider>"
    );
  }
  return v;
}

/** Synced connectors that contribute findings to this dimension. */
export function connectorsForDimension(
  dim: DimensionId,
  state: DiscoveryStateValue
): Connector[] {
  const vendors = VENDOR_MAP[dim] ?? [];
  return state.connectors.filter(
    (c) => c.status === "synced" && vendors.includes(c.vendor)
  );
}

/** Effective per-dim coverage 0–100 driven by connectors + CR + interview state. */
export function dimensionCoverage(
  dim: DimensionId,
  state: DiscoveryStateValue,
  vendorMap: Record<DimensionId, string[]> = VENDOR_MAP,
  interviewByDim: Record<DimensionId, string[]> = INTERVIEW_BY_DIM
): number {
  const dimension = state.dimensions.find((d) => d.id === dim);
  const dimFindings = dimension?.findings ?? [];

  // Connector contribution — proportion of recommended vendors synced.
  const vendors = vendorMap[dim] ?? [];
  const syncedVendors = state.connectors.filter(
    (c) => c.status === "synced" && vendors.includes(c.vendor)
  );
  const vendorScore =
    vendors.length === 0 ? 1 : syncedVendors.length / vendors.length;

  // CR contribution — proportion of CR findings for this dim that are confirmed.
  const crForDim = state.crFindings.filter((c) => c.dimension === dim);
  const crConfirmed = crForDim.filter(
    (c) => state.crConfirmation.get(c.id) === "confirmed"
  ).length;
  const crScore =
    crForDim.length === 0 ? 1 : crConfirmed / crForDim.length;

  // Scan-finding confirmation — proportion of dim.findings confirmed.
  const scanConfirmed = dimFindings.filter(
    (f) => state.findingConfirmation.get(f.id) === "confirmed"
  ).length;
  const scanScore =
    dimFindings.length === 0 ? 0 : scanConfirmed / dimFindings.length;

  // Interview contribution — proportion of dim's interview questions answered.
  const questions = interviewByDim[dim] ?? [];
  const answered = questions.filter((q) => state.interviewAnswers.has(q)).length;
  const interviewScore =
    questions.length === 0 ? 1 : answered / questions.length;

  // Weighted: connectors and CR matter most where they apply; interview fills the rest.
  // Simple average across the four channels; channels with nothing to do return 1.
  const score =
    (vendorScore + crScore + scanScore + interviewScore) / 4;

  return Math.round(score * 100);
}

/** Overall confidence across all five dimensions. */
export function overallConfidence(
  state: DiscoveryStateValue,
  vendorMap: Record<DimensionId, string[]> = VENDOR_MAP,
  interviewByDim: Record<DimensionId, string[]> = INTERVIEW_BY_DIM
): number {
  const dims = state.dimensions.map((d) =>
    dimensionCoverage(d.id, state, vendorMap, interviewByDim)
  );
  if (dims.length === 0) return 0;
  return Math.round(dims.reduce((s, n) => s + n, 0) / dims.length);
}

/** Apply correction patch + bump origin when present. */
export function effectiveFinding(
  finding: DiscoveryFinding,
  state: DiscoveryStateValue
): DiscoveryFinding {
  const patch = state.findingPatches.get(finding.id);
  if (!patch) return finding;
  const merged = applyFindingPatch(finding, patch);
  // If the finding was AI-surfaced and we have a patch, it's now AI-corrected.
  if (merged.aiSurfaced && (!merged.origin || merged.origin === "ai")) {
    return { ...merged, origin: "ai-corrected" };
  }
  return merged;
}

/** Cheap helper for findings list with confirmation overlay AND correction overlay. */
export function findingsWithConfirmation(
  dim: DiscoveryDimension,
  state: DiscoveryStateValue
): Array<DiscoveryFinding & { effectiveConfirmation: ItemConfirmation }> {
  return dim.findings.map((f) => {
    const effective = effectiveFinding(f, state);
    return {
      ...effective,
      effectiveConfirmation:
        state.findingConfirmation.get(f.id) ??
        (f.status === "confirmed" ? "confirmed" : "pending"),
    };
  });
}
