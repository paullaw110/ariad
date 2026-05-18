"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

export type AriadChatRole = "user" | "ariad";

export interface AriadChatMessage {
  id: string;
  role: AriadChatRole;
  text: string;
  ts: number;
}

type Threads = Record<string, AriadChatMessage[]>;

interface AriadChatContextValue {
  threads: Threads;
  append: (key: string, msg: Omit<AriadChatMessage, "id" | "ts">) => void;
}

const Ctx = createContext<AriadChatContextValue | null>(null);

function threadKey(outcomeId: string, section: string) {
  return `${outcomeId}::${section}`;
}

export function AriadChatProvider({ children }: { children: React.ReactNode }) {
  const [threads, setThreads] = useState<Threads>({});

  const append = useCallback(
    (key: string, msg: Omit<AriadChatMessage, "id" | "ts">) => {
      setThreads((prev) => {
        const existing = prev[key] ?? [];
        const next: AriadChatMessage = {
          ...msg,
          id: `${key}-${existing.length}-${Date.now()}`,
          ts: Date.now(),
        };
        return { ...prev, [key]: [...existing, next] };
      });
    },
    []
  );

  const value = useMemo<AriadChatContextValue>(
    () => ({ threads, append }),
    [threads, append]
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
  const appendUser = useCallback(
    (text: string) => store.append(key, { role: "user", text }),
    [store, key]
  );
  const appendAriad = useCallback(
    (text: string) => store.append(key, { role: "ariad", text }),
    [store, key]
  );
  return { messages, appendUser, appendAriad };
}
