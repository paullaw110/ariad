"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ApprovalState } from "./approval";
import type { FeedbackItem, FeedbackImpact, Role } from "./collaboration";
import { getPhaseIndex, type PhaseId } from "./phases";
import type { ThreadMessage } from "@/components/feedback-thread";

export type ThreadAnchor =
  | "discovery.gap.row"
  | "discovery.gap.scope"
  | "discovery.finding"
  | "orchestrate.recommendation"
  | "automate.recommendation"
  | "testing.recommendation"
  | "plan.recommendation"
  | "transformation.recommendation";

export interface ThreadSeed {
  /** Stable id of the underlying field — gap row id, scope item id, finding id, etc. */
  itemId: string;
  anchor: ThreadAnchor;
  /** Display title shown in the seeded synthetic FeedbackItem. */
  summary: string;
  currentValue: string;
  proposedValue: string;
  /** e.g. "discovery.governance" — matches inspector section filter. */
  section: string;
  /** e.g. "Discovery → Governance" */
  targetStepLabel: string;
  targetStep: string;
  targetSection: string;
  downstreamImpact?: FeedbackImpact[];
}

export interface LiveThread {
  itemId: string;
  anchor: ThreadAnchor;
  state: ApprovalState;
  messages: ThreadMessage[];
  /** True while the inline thread UI is expanded. State persists even when collapsed. */
  open: boolean;
  seed: ThreadSeed;
}

type ToastKind = "accepted" | "rejected";
interface ToastShape {
  id: number;
  kind: ToastKind;
  title: string;
  body: string;
}

export type FeedbackDecisionState = "accepted" | "rejected";

export interface FeedbackDecision {
  state: FeedbackDecisionState;
  by: string;
  /** Display string for the row footer — "just now" today, can grow into real timestamps. */
  atRelative: string;
}

interface FeedbackThreadsContextValue {
  threads: Map<string, LiveThread>;
  currentUser: { name: string; role: Role };
  open: (seed: ThreadSeed) => void;
  close: (itemId: string) => void;
  toggle: (seed: ThreadSeed) => void;
  setState: (itemId: string, next: ApprovalState) => void;
  appendMessage: (itemId: string, body: string) => void;
  /** Used by Inspector deep-link — opens the thread for `itemId` if it exists, otherwise no-op. */
  reopenById: (itemId: string) => void;
  /** Client-side override of `outcome.phasesApproved` — bumped when the user
   *  signs off on a section like Orchestrate. Keyed by outcome id. */
  phasesApprovedOverride: Map<string, number>;
  /** Bump the override to at least `getPhaseIndex(phaseId) + 1`. No-op when
   *  the override is already at or above that value. */
  signOffOutcomePhase: (outcomeId: string, phaseId: PhaseId) => void;
  /** Client-side decisions on server-seeded FeedbackItem rows. Overlays the
   *  pending/decided split in the rail without touching the seed. */
  feedbackDecisions: Map<string, FeedbackDecision>;
  decideFeedback: (
    itemId: string,
    state: FeedbackDecisionState,
    item?: { summary?: string; submittedBy?: string }
  ) => void;
  toast: ToastShape | null;
  dismissToast: () => void;
}

const Ctx = createContext<FeedbackThreadsContextValue | null>(null);

export function FeedbackThreadsProvider({
  children,
  currentUser = { name: "Sarah Chen", role: "owner" },
}: {
  children: React.ReactNode;
  currentUser?: { name: string; role: Role };
}) {
  const [threads, setThreads] = useState<Map<string, LiveThread>>(
    () => new Map()
  );
  const [phasesApprovedOverride, setPhasesApprovedOverride] = useState<
    Map<string, number>
  >(() => new Map());
  const [feedbackDecisions, setFeedbackDecisions] = useState<
    Map<string, FeedbackDecision>
  >(() => new Map());
  const [toast, setToast] = useState<ToastShape | null>(null);

  const decideFeedback = useCallback(
    (
      itemId: string,
      state: FeedbackDecisionState,
      item?: { summary?: string; submittedBy?: string }
    ) => {
      setFeedbackDecisions((prev) => {
        const next = new Map(prev);
        next.set(itemId, {
          state,
          by: currentUser.name,
          atRelative: "just now",
        });
        return next;
      });
      // Mirror the existing thread-decision toast pattern.
      setToast({
        id: Date.now(),
        kind: state,
        title: state === "accepted" ? "Feedback accepted" : "Feedback rejected",
        body: item?.summary
          ? `“${item.summary}”${item.submittedBy ? ` — ${item.submittedBy}` : ""}`
          : item?.submittedBy
          ? `From ${item.submittedBy}`
          : "Moved to Recent decisions.",
      });
    },
    [currentUser]
  );

  const signOffOutcomePhase = useCallback(
    (outcomeId: string, phaseId: PhaseId) => {
      const target = getPhaseIndex(phaseId) + 1;
      setPhasesApprovedOverride((prev) => {
        const current = prev.get(outcomeId) ?? 0;
        if (target <= current) return prev;
        const next = new Map(prev);
        next.set(outcomeId, target);
        return next;
      });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const open = useCallback((seed: ThreadSeed) => {
    setThreads((prev) => {
      const next = new Map(prev);
      const existing = next.get(seed.itemId);
      // "Start new thread" semantics: if the existing thread is resolved,
      // reset state and messages. Otherwise preserve the in-flight messages
      // and just refresh the seed metadata.
      const isResolved =
        existing?.state === "approved" || existing?.state === "rejected";
      next.set(seed.itemId, {
        itemId: seed.itemId,
        anchor: seed.anchor,
        state: "in_thread",
        messages: isResolved ? [] : existing?.messages ?? [],
        open: true,
        seed,
      });
      return next;
    });
  }, []);

  const close = useCallback((itemId: string) => {
    setThreads((prev) => {
      const existing = prev.get(itemId);
      if (!existing) return prev;
      const next = new Map(prev);
      next.set(itemId, { ...existing, open: false });
      return next;
    });
  }, []);

  const toggle = useCallback((seed: ThreadSeed) => {
    setThreads((prev) => {
      const next = new Map(prev);
      const existing = next.get(seed.itemId);
      if (existing && existing.open) {
        next.set(seed.itemId, { ...existing, open: false });
      } else if (existing) {
        next.set(seed.itemId, { ...existing, open: true, seed });
      } else {
        next.set(seed.itemId, {
          itemId: seed.itemId,
          anchor: seed.anchor,
          state: "in_thread",
          messages: [],
          open: true,
          seed,
        });
      }
      return next;
    });
  }, []);

  const setState = useCallback(
    (itemId: string, nextState: ApprovalState) => {
      setThreads((prev) => {
        const next = new Map(prev);
        const existing = next.get(itemId);
        const seed = existing?.seed;
        if (existing) {
          // Resolution (approved/rejected) collapses but keeps the thread.
          const collapsing =
            nextState === "approved" || nextState === "rejected";
          next.set(itemId, {
            ...existing,
            state: nextState,
            open: collapsing ? false : existing.open,
          });
        } else {
          // Approve/reject without ever opening a thread is still tracked.
          next.set(itemId, {
            itemId,
            anchor: "discovery.gap.row",
            state: nextState,
            messages: [],
            open: false,
            seed: {
              itemId,
              anchor: "discovery.gap.row",
              summary: "",
              currentValue: "",
              proposedValue: "",
              section: "",
              targetStep: "",
              targetStepLabel: "",
              targetSection: "",
            },
          });
        }

        if (nextState === "approved" && seed) {
          setToast({
            id: Date.now(),
            kind: "accepted",
            title: "Accepted — downstream sections flagged for re-approval",
            body: seed.summary || "Scoped regeneration queued.",
          });
        } else if (nextState === "rejected" && seed) {
          setToast({
            id: Date.now(),
            kind: "rejected",
            title: "Rejected",
            body: seed.summary || "Sent back for revision.",
          });
        }

        return next;
      });
    },
    []
  );

  const appendMessage = useCallback(
    (itemId: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      setThreads((prev) => {
        const existing = prev.get(itemId);
        if (!existing) return prev;
        const msg: ThreadMessage = {
          id: `${itemId}-msg-${existing.messages.length}`,
          author: currentUser.name,
          role: currentUser.role,
          relative: "just now",
          body: trimmed,
        };
        const next = new Map(prev);
        next.set(itemId, {
          ...existing,
          messages: [...existing.messages, msg],
        });
        return next;
      });
    },
    [currentUser]
  );

  const reopenById = useCallback((itemId: string) => {
    setThreads((prev) => {
      const existing = prev.get(itemId);
      if (!existing) return prev;
      const next = new Map(prev);
      next.set(itemId, { ...existing, open: true });
      return next;
    });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const value = useMemo<FeedbackThreadsContextValue>(
    () => ({
      threads,
      currentUser,
      open,
      close,
      toggle,
      setState,
      appendMessage,
      reopenById,
      phasesApprovedOverride,
      signOffOutcomePhase,
      feedbackDecisions,
      decideFeedback,
      toast,
      dismissToast,
    }),
    [
      threads,
      currentUser,
      open,
      close,
      toggle,
      setState,
      appendMessage,
      reopenById,
      phasesApprovedOverride,
      signOffOutcomePhase,
      feedbackDecisions,
      decideFeedback,
      toast,
      dismissToast,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function useStore(): FeedbackThreadsContextValue {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error(
      "useFeedbackThreads must be used inside <FeedbackThreadsProvider>"
    );
  }
  return v;
}

/**
 * Per-item hook. Pass the seed describing this field — used when the thread
 * is first opened. `fallbackState` is the persisted approval shipped with the
 * data (e.g. row.approval) used when no thread has been touched yet.
 */
export function useThread(seed: ThreadSeed, fallbackState: ApprovalState) {
  const store = useStore();
  const live = store.threads.get(seed.itemId);
  const state = live?.state ?? fallbackState;
  const isOpen = live?.open ?? false;
  const messages = live?.messages ?? [];

  return {
    state,
    isOpen,
    messages,
    seed,
    currentUser: store.currentUser,
    toast: store.toast,
    open: () => store.open(seed),
    close: () => store.close(seed.itemId),
    toggle: () => store.toggle(seed),
    setState: (next: ApprovalState) => store.setState(seed.itemId, next),
    appendMessage: (body: string) => store.appendMessage(seed.itemId, body),
  };
}

/** All live threads, used by Inspector to render section-scoped lists. */
export function useAllLiveThreads(): LiveThread[] {
  const store = useStore();
  return Array.from(store.threads.values());
}

/** Imperative reopen (used by Inspector deep-link). */
export function useReopenThread() {
  return useStore().reopenById;
}

/** Read the effective state for an item, falling back to the data-shipped approval. */
export function useThreadState(itemId: string, fallback: ApprovalState): ApprovalState {
  const store = useStore();
  return store.threads.get(itemId)?.state ?? fallback;
}

/** Imperative actions for batch operations that don't have a seed handy. */
export function useFeedbackThreadActions() {
  const store = useStore();
  return {
    setState: store.setState,
    open: store.open,
    close: store.close,
    appendMessage: store.appendMessage,
    reopenById: store.reopenById,
    signOffOutcomePhase: store.signOffOutcomePhase,
    decideFeedback: store.decideFeedback,
  };
}

/** Read the in-session decisions on server-seeded FeedbackItem rows. */
export function useFeedbackDecisions(): Map<string, FeedbackDecision> {
  return useStore().feedbackDecisions;
}

/**
 * Resolve the effective `phasesApproved` for an outcome — the max of the
 * server-shipped value and any client-side sign-off override. Reactive: the
 * caller re-renders when the override changes.
 */
export function useEffectivePhasesApproved(
  outcomeId: string,
  serverValue: number
): number {
  const store = useStore();
  const override = store.phasesApprovedOverride.get(outcomeId) ?? 0;
  return Math.max(serverValue, override);
}

/** Toast surfacing for in-page accept/reject confirmation. */
export function useThreadToast() {
  const store = useStore();
  return { toast: store.toast, dismiss: store.dismissToast };
}

/**
 * Convert a LiveThread into the FeedbackItem shape used by FeedbackThread and
 * the inspector list.
 */
export function liveThreadToFeedbackItem(
  thread: LiveThread,
  currentUser: { name: string; role: Role }
): FeedbackItem {
  const status =
    thread.state === "approved"
      ? "accepted"
      : thread.state === "rejected"
      ? "rejected"
      : "pending";
  return {
    id: thread.itemId,
    submittedBy: currentUser.name,
    submittedByRole: currentUser.role,
    submittedRelative: "just now",
    status,
    targetStep: thread.seed.targetStep as never,
    targetStepLabel: thread.seed.targetStepLabel,
    targetSection: thread.seed.targetSection,
    section: thread.seed.section,
    summary: thread.seed.summary,
    currentValue: thread.seed.currentValue,
    proposedValue: thread.seed.proposedValue,
    rationale: "",
    downstreamImpact: thread.seed.downstreamImpact ?? [],
  };
}
