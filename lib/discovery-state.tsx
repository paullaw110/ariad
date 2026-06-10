"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  // Per Khane on the May 15 mockup call: "we'll need to integrate with ADIO
  // [Entra ID]... GitHub... those services are going to fill in things like
  // people." Entra ID gives org structure + role/group memberships; GitHub
  // gives code ownership (proxy for Custom .NET APIs). CR + AI Interview
  // layer the stance / skill / formal-team context on top.
  people: ["Entra ID", "GitHub"],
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
 * Which AI interview question ids fan out into each dimension. Must stay in sync
 * with DIMENSION_QUESTIONS in lib/ariad-chat.ts. Used by dimensionCoverage to
 * factor interview completion into per-dimension confidence.
 */
export const INTERVIEW_BY_DIM: Record<DimensionId, string[]> = {
  technology: [
    "tech-openapi",
    "tech-runtime",
    "tech-mq",
    "tech-oracle-eos",
    "tech-integrations",
  ],
  data: [
    "data-warehouse-truth",
    "data-pii",
    "data-volume",
    "data-cdc",
    "data-quality",
  ],
  process: [
    "process-reconciliation",
    "process-handoffs",
    "process-volume",
    "process-sla",
    "process-owner",
  ],
  people: [
    "people-abap",
    "people-aws",
    "people-lead",
    "people-gap",
    "people-change",
  ],
  governance: [
    "gov-residency",
    "gov-change-control",
    "gov-audit",
    "gov-access",
    "gov-dr",
  ],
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
  /**
   * Ad-hoc connector sources the user attached to a dim via "Add Connector".
   * Layered on top of VENDOR_MAP[dim] to drive the connector card grid in
   * the empty state. Vendors must match Connector.vendor exactly.
   */
  adHocSources: Map<DimensionId, string[]>;

  // mutations
  syncConnector: (id: string) => void;
  setCrFindingState: (id: string, state: ItemConfirmation) => void;
  setFindingConfirmation: (id: string, state: ItemConfirmation) => void;
  saveInterviewAnswer: (questionId: string, body: string) => void;
  skipPrompt: (promptId: string) => void;
  unskipPrompt: (promptId: string) => void;
  correctFinding: (
    findingId: string,
    patch: FindingPatch,
    opts?: { userFeedback?: string }
  ) => void;
  approveCorrection: (eventId: string) => void;
  rejectCorrection: (eventId: string) => void;
  dismissRelatedFromCorrection: (eventId: string, findingId: string) => void;
  appendDiscoveredFindings: (
    dim: DimensionId,
    findings: DiscoveryFinding[]
  ) => void;
  addAdHocSource: (dim: DimensionId, vendor: string) => void;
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

interface PersistedConnectorOverride {
  status: ConnectorStatus;
  lastSyncRelative?: string;
  recordsIngestedLastRun?: number;
}

interface PersistedShape {
  v: 1;
  findingConfirmation?: Array<[string, ItemConfirmation]>;
  crConfirmation?: Array<[string, ItemConfirmation]>;
  interviewAnswers?: Array<[string, InterviewAnswer]>;
  skippedPromptIds?: string[];
  findingPatches?: Array<[string, FindingPatch]>;
  correctionLog?: CorrectionEvent[];
  discoveredFindings?: Array<[DimensionId, DiscoveryFinding[]]>;
  adHocSources?: Array<[DimensionId, string[]]>;
  connectorOverrides?: Array<[string, PersistedConnectorOverride]>;
}

export function DiscoveryStateProvider({
  children,
  outcomeId,
  initialConnectors,
  initialDimensions,
  initialCrFindings,
}: {
  children: React.ReactNode;
  /** Used as the localStorage key namespace so different outcomes don't
   *  clobber each other. When omitted, persistence is disabled. */
  outcomeId?: string;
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
  const [adHocSources, setAdHocSources] = useState<
    Map<DimensionId, string[]>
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
    (
      findingId: string,
      patch: FindingPatch,
      opts?: { userFeedback?: string }
    ) => {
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
        userFeedback: opts?.userFeedback,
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

  const addAdHocSource = useCallback(
    (dim: DimensionId, vendor: string) => {
      setAdHocSources((prev) => {
        const existing = prev.get(dim) ?? [];
        if (existing.includes(vendor)) return prev;
        const next = new Map(prev);
        next.set(dim, [...existing, vendor]);
        return next;
      });
    },
    []
  );

  // ── localStorage persistence ───────────────────────────────────────────
  // Hydrate from storage on mount; write on changes. Skip the first write so
  // mounting doesn't clobber storage with the empty initial state.
  const hydratedRef = useRef(false);
  const storageKey = outcomeId ? `ariad.discovery.${outcomeId}.v1` : null;

  useEffect(() => {
    if (!storageKey) {
      hydratedRef.current = true;
      return;
    }
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedShape;
        if (parsed?.v === 1) {
          if (parsed.findingConfirmation)
            setFindingConf(new Map(parsed.findingConfirmation));
          if (parsed.crConfirmation)
            setCrConfirmation(new Map(parsed.crConfirmation));
          if (parsed.interviewAnswers)
            setInterviewAnswers(new Map(parsed.interviewAnswers));
          if (parsed.skippedPromptIds)
            setSkipped(new Set(parsed.skippedPromptIds));
          if (parsed.findingPatches)
            setFindingPatches(new Map(parsed.findingPatches));
          if (parsed.correctionLog) setCorrectionLog(parsed.correctionLog);
          if (parsed.discoveredFindings)
            setDiscoveredFindings(new Map(parsed.discoveredFindings));
          if (parsed.adHocSources)
            setAdHocSources(new Map(parsed.adHocSources));
          if (parsed.connectorOverrides) {
            const overrides = new Map(parsed.connectorOverrides);
            setConnectors((prev) =>
              prev.map((c) => {
                const ov = overrides.get(c.id);
                if (!ov) return c;
                return {
                  ...c,
                  status: ov.status,
                  lastSyncRelative: ov.lastSyncRelative ?? c.lastSyncRelative,
                  recordsIngestedLastRun:
                    ov.recordsIngestedLastRun ?? c.recordsIngestedLastRun,
                };
              })
            );
          }
        }
      }
    } catch {
      // Corrupted entry — drop it and start fresh.
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        /* no-op */
      }
    }
    hydratedRef.current = true;
  // Hydrate exactly once per outcome.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (!storageKey) return;
    if (!hydratedRef.current) return;
    try {
      const connectorOverrides: Array<[string, PersistedConnectorOverride]> =
        [];
      for (let i = 0; i < connectors.length; i++) {
        const c = connectors[i];
        const seed = initialConnectors[i];
        if (
          !seed ||
          c.status !== seed.status ||
          c.lastSyncRelative !== seed.lastSyncRelative ||
          c.recordsIngestedLastRun !== seed.recordsIngestedLastRun
        ) {
          connectorOverrides.push([
            c.id,
            {
              status: c.status,
              lastSyncRelative: c.lastSyncRelative,
              recordsIngestedLastRun: c.recordsIngestedLastRun,
            },
          ]);
        }
      }
      const payload: PersistedShape = {
        v: 1,
        findingConfirmation: Array.from(findingConfirmation.entries()),
        crConfirmation: Array.from(crConfirmation.entries()),
        interviewAnswers: Array.from(interviewAnswers.entries()),
        skippedPromptIds: Array.from(skippedPromptIds),
        findingPatches: Array.from(findingPatches.entries()),
        correctionLog,
        discoveredFindings: Array.from(discoveredFindings.entries()),
        adHocSources: Array.from(adHocSources.entries()),
        connectorOverrides,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      /* quota or serialization error — skip this write */
    }
  }, [
    storageKey,
    connectors,
    initialConnectors,
    findingConfirmation,
    crConfirmation,
    interviewAnswers,
    skippedPromptIds,
    findingPatches,
    correctionLog,
    discoveredFindings,
    adHocSources,
  ]);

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
      adHocSources,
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
      addAdHocSource,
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
      adHocSources,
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
      addAdHocSource,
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
