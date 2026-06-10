"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

export type AriadChatRole = "user" | "ariad" | "system";

/**
 * Optional structured card embedded in an Ariad message. Renders below the
 * message text. Extend with new `kind` variants as needed.
 */
export type ChatActionCard = {
  kind: "start-interview";
  title: string;
  body: string;
  ctaLabel: string;
  dimensionId: string;
};

export interface AriadChatMessage {
  id: string;
  role: AriadChatRole;
  text: string;
  ts: number;
  /** Stable id from the caller — when present, used as the persisted id so
   *  bridges can dedupe action-events that re-fire on re-render. */
  eventId?: string;
  /** Optional action card rendered with the message (Ariad role only). */
  card?: ChatActionCard;
}

type Threads = Record<string, AriadChatMessage[]>;
type StartedGate = Set<string>;

interface AppendInput {
  role: AriadChatRole;
  text: string;
  eventId?: string;
  card?: ChatActionCard;
}

interface AriadChatContextValue {
  threads: Threads;
  append: (key: string, msg: AppendInput) => void;
  hasEvent: (key: string, eventId: string) => boolean;
  startedKeys: StartedGate;
  startInterview: (key: string) => void;
}

const Ctx = createContext<AriadChatContextValue | null>(null);

function threadKey(outcomeId: string, section: string) {
  return `${outcomeId}::${section}`;
}

export function AriadChatProvider({ children }: { children: React.ReactNode }) {
  const [threads, setThreads] = useState<Threads>({});
  const [startedKeys, setStartedKeys] = useState<StartedGate>(() => new Set());

  const append = useCallback((key: string, msg: AppendInput) => {
    setThreads((prev) => {
      const existing = prev[key] ?? [];
      // Dedupe by stable eventId when provided — re-fires from effects don't
      // duplicate.
      if (msg.eventId && existing.some((m) => m.eventId === msg.eventId)) {
        return prev;
      }
      const next: AriadChatMessage = {
        id: msg.eventId ?? `${key}-${existing.length}-${Date.now()}`,
        role: msg.role,
        text: msg.text,
        eventId: msg.eventId,
        card: msg.card,
        ts: Date.now(),
      };
      return { ...prev, [key]: [...existing, next] };
    });
  }, []);

  const hasEvent = useCallback(
    (key: string, eventId: string) => {
      const list = threads[key];
      if (!list) return false;
      return list.some((m) => m.eventId === eventId);
    },
    [threads]
  );

  const startInterview = useCallback((key: string) => {
    setStartedKeys((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }, []);

  const value = useMemo<AriadChatContextValue>(
    () => ({ threads, append, hasEvent, startedKeys, startInterview }),
    [threads, append, hasEvent, startedKeys, startInterview]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function useStore(): AriadChatContextValue {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error(
      "useAriadChat must be used inside <AriadChatProvider>"
    );
  }
  return v;
}

export function useAriadThread(outcomeId: string, section: string) {
  const store = useStore();
  const key = threadKey(outcomeId, section);
  const messages = store.threads[key] ?? [];
  const isInterviewStarted = store.startedKeys.has(key);

  const appendUser = useCallback(
    (text: string) => store.append(key, { role: "user", text }),
    [store, key]
  );
  const appendAriad = useCallback(
    (text: string, opts?: { eventId?: string; card?: ChatActionCard }) =>
      store.append(key, {
        role: "ariad",
        text,
        eventId: opts?.eventId,
        card: opts?.card,
      }),
    [store, key]
  );
  /** Subtle muted "log line" rendering — used for action confirmations
   *  (e.g. "Connected to Entra ID"). */
  const appendSystem = useCallback(
    (text: string, opts?: { eventId?: string }) =>
      store.append(key, { role: "system", text, eventId: opts?.eventId }),
    [store, key]
  );
  const hasEvent = useCallback(
    (eventId: string) => store.hasEvent(key, eventId),
    [store, key]
  );
  const startInterview = useCallback(
    () => store.startInterview(key),
    [store, key]
  );

  return {
    messages,
    isInterviewStarted,
    appendUser,
    appendAriad,
    appendSystem,
    hasEvent,
    startInterview,
  };
}
