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

import type { DiscoveryFinding, FindingPatch } from "./discovery";
import { useDiscoveryState } from "./discovery-state";
import { parseFeedbackToPatch } from "./feedback-parser";

export type MessageAuthorRole = "ariad" | "user" | "stakeholder";

export type ConversationChannel = "ariad" | "team";

export interface ConversationMessage {
  id: string;
  ts: number;
  /** Logical role of the author. */
  role: MessageAuthorRole;
  /** Stakeholder id when role === "stakeholder"; "you" for user; "ariad" for AI. */
  authorId: string;
  /** Display name for the chat bubble byline. */
  authorLabel: string;
  /** Who the user was addressing (only set on outgoing user messages). */
  channel?: ConversationChannel;
  kind: "text" | "patch-proposal" | "system";
  /** Plain message text. Always set for kind="text" and kind="system". */
  text?: string;
  /** Structured patch for kind="patch-proposal". */
  patch?: FindingPatch;
  /** Per-field reason Ariad detected this change (rendered next to diff). */
  rationale?: Partial<Record<keyof FindingPatch, string>>;
  /** Whether the user has resolved the patch. */
  patchState?: "pending" | "applied" | "discarded";
  /** When kind === "patch-proposal" — the running transcript that produced
   *  this patch. Persisted onto CorrectionEvent.userFeedback on Apply. */
  transcript?: string;
}

export interface FindingConversation {
  findingId: string;
  messages: ConversationMessage[];
}

interface StoreShape {
  conversations: Map<string, FindingConversation>;
  /** Append a message and return the resulting message id. */
  append: (findingId: string, msg: Omit<ConversationMessage, "id" | "ts">) => string;
  /** Mark a patch-proposal message applied or discarded. */
  resolvePatch: (
    findingId: string,
    messageId: string,
    next: "applied" | "discarded"
  ) => void;
  /**
   * High-level: user typed text addressed to a channel. Stores the user turn
   * and (when channel === "ariad") runs the parser + appends an Ariad reply
   * (either a clarifying question or a patch-proposal).
   */
  sendUserMessage: (
    finding: DiscoveryFinding,
    text: string,
    channel: ConversationChannel
  ) => void;
}

const Ctx = createContext<StoreShape | null>(null);

const CLARIFIERS = [
  "Got it. Which part is off — the title, version, location, category, severity, or the description?",
  "A bit more would help. Can you name the field directly (e.g. “version 19c”, “moved to AWS”) or describe what's wrong in a different way?",
  "Still not sure I caught it. You can also use Edit fields to set the values manually.",
];

function nowId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function FindingConversationProvider({
  outcomeId,
  children,
}: {
  outcomeId?: string;
  children: React.ReactNode;
}) {
  const [conversations, setConversations] = useState<
    Map<string, FindingConversation>
  >(() => new Map());
  const discovery = useDiscoveryState();
  const hydratedRef = useRef(false);
  const storageKey = outcomeId
    ? `ariad.findingConversations.${outcomeId}.v1`
    : null;

  // Hydrate on mount.
  useEffect(() => {
    if (!storageKey) {
      hydratedRef.current = true;
      return;
    }
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          v: 1;
          conversations: Array<[string, FindingConversation]>;
        };
        if (parsed?.v === 1 && parsed.conversations) {
          setConversations(new Map(parsed.conversations));
        }
      }
    } catch {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        /* no-op */
      }
    }
    hydratedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  // Persist on changes.
  useEffect(() => {
    if (!storageKey || !hydratedRef.current) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          v: 1 as const,
          conversations: Array.from(conversations.entries()),
        })
      );
    } catch {
      /* quota / serialization — skip */
    }
  }, [storageKey, conversations]);

  const append = useCallback(
    (
      findingId: string,
      msg: Omit<ConversationMessage, "id" | "ts">
    ): string => {
      const id = nowId(msg.kind === "patch-proposal" ? "pp" : "m");
      setConversations((prev) => {
        const next = new Map(prev);
        const existing = next.get(findingId) ?? {
          findingId,
          messages: [],
        };
        const message: ConversationMessage = {
          ...msg,
          id,
          ts: Date.now(),
        };
        next.set(findingId, {
          findingId,
          messages: [...existing.messages, message],
        });
        return next;
      });
      return id;
    },
    []
  );

  const resolvePatch = useCallback(
    (
      findingId: string,
      messageId: string,
      nextState: "applied" | "discarded"
    ) => {
      setConversations((prev) => {
        const existing = prev.get(findingId);
        if (!existing) return prev;
        const next = new Map(prev);
        next.set(findingId, {
          findingId,
          messages: existing.messages.map((m) =>
            m.id === messageId ? { ...m, patchState: nextState } : m
          ),
        });
        return next;
      });
    },
    []
  );

  const sendUserMessage = useCallback(
    (finding: DiscoveryFinding, text: string, channel: ConversationChannel) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      append(finding.id, {
        role: "user",
        authorId: "you",
        authorLabel: "You",
        channel,
        kind: "text",
        text: trimmed,
      });

      if (channel === "team") {
        // Just a note in the feed — no AI processing. Real product would
        // surface this in the stakeholder's inbox; we stop here.
        return;
      }

      // Build the running transcript across this conversation's user turns to
      // feed the parser — multi-turn refinement.
      const allUserTexts = (() => {
        const existing = conversations.get(finding.id)?.messages ?? [];
        const userOnly = existing
          .filter((m) => m.role === "user" && m.kind === "text" && m.text)
          .map((m) => m.text as string);
        return [...userOnly, trimmed].join(" ");
      })();

      const parsed = parseFeedbackToPatch(allUserTexts, finding);

      if (parsed.hasChange && !parsed.lowConfidence) {
        // Ariad acks then drops a structured proposal.
        append(finding.id, {
          role: "ariad",
          authorId: "ariad",
          authorLabel: "Ariad",
          kind: "patch-proposal",
          text: "Here's what I'm picking up — review and apply when ready.",
          patch: parsed.patch,
          rationale: parsed.rationale,
          patchState: "pending",
          transcript: allUserTexts,
        });
        return;
      }

      // Couldn't infer cleanly — ask a clarifying question, advancing through
      // the clarifier list per round.
      const existingClarifierCount = (() => {
        const existing = conversations.get(finding.id)?.messages ?? [];
        return existing.filter(
          (m) => m.role === "ariad" && m.kind === "text" && m.authorId === "ariad-clarifier"
        ).length;
      })();
      const idx = Math.min(existingClarifierCount, CLARIFIERS.length - 1);
      append(finding.id, {
        role: "ariad",
        authorId: "ariad-clarifier",
        authorLabel: "Ariad",
        kind: "text",
        text: CLARIFIERS[idx],
      });
    },
    [append, conversations]
  );

  // Wire up the apply-patch path: mark message applied + call correctFinding
  // on the discovery state with the transcript as userFeedback.
  const resolvePatchAndApply = useCallback(
    (
      findingId: string,
      messageId: string,
      nextState: "applied" | "discarded"
    ) => {
      if (nextState === "applied") {
        const convo = conversations.get(findingId);
        const msg = convo?.messages.find((m) => m.id === messageId);
        if (msg && msg.kind === "patch-proposal" && msg.patch) {
          discovery.correctFinding(findingId, msg.patch, {
            userFeedback: msg.transcript,
          });
        }
      }
      resolvePatch(findingId, messageId, nextState);
    },
    [conversations, discovery, resolvePatch]
  );

  const value = useMemo<StoreShape>(
    () => ({
      conversations,
      append,
      resolvePatch: resolvePatchAndApply,
      sendUserMessage,
    }),
    [conversations, append, resolvePatchAndApply, sendUserMessage]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFindingConversations(): StoreShape {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error(
      "useFindingConversations must be used inside <FindingConversationProvider>"
    );
  }
  return v;
}

export function useFindingConversation(
  findingId: string | null
): FindingConversation | null {
  const { conversations } = useFindingConversations();
  if (!findingId) return null;
  return conversations.get(findingId) ?? { findingId, messages: [] };
}

/** Aggregate message count + per-source breakdown for a finding card pill. */
export function useFindingMessageCounts(findingId: string): {
  total: number;
  fromAriad: number;
  fromTeam: number;
  fromUser: number;
  unresolvedPatch: boolean;
} {
  const convo = useFindingConversation(findingId);
  if (!convo)
    return {
      total: 0,
      fromAriad: 0,
      fromTeam: 0,
      fromUser: 0,
      unresolvedPatch: false,
    };
  const total = convo.messages.length;
  const fromAriad = convo.messages.filter((m) => m.role === "ariad").length;
  const fromTeam = convo.messages.filter((m) => m.role === "stakeholder").length;
  const fromUser = convo.messages.filter((m) => m.role === "user").length;
  const unresolvedPatch = convo.messages.some(
    (m) => m.kind === "patch-proposal" && (m.patchState ?? "pending") === "pending"
  );
  return { total, fromAriad, fromTeam, fromUser, unresolvedPatch };
}
