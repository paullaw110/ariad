"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";

import type { CopilotFindingItem } from "@/lib/copilot-findings";
import {
  answerReply,
  freeformReply,
  getAriadChatSeed,
  type AriadQuestion,
} from "@/lib/ariad-chat";
import { useAriadThread } from "@/lib/ariad-chat-store";
import { cn } from "@/lib/utils";

export function AriadChat({
  outcomeId,
  section,
  aiFindings,
}: {
  outcomeId: string;
  section: string;
  aiFindings: CopilotFindingItem[];
}) {
  const seed = useMemo(
    () => getAriadChatSeed(section, { outcomeId }),
    [section, outcomeId]
  );
  const { messages, appendUser, appendAriad } = useAriadThread(
    outcomeId,
    section
  );
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  /** Question IDs the user has already answered (chip-clicked) in this
   *  session for this section. */
  const [answeredIds, setAnsweredIds] = useState<Set<string>>(new Set());
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages.length, pending]);

  const remainingQuestions = seed.questions.filter(
    (q) => !answeredIds.has(q.id)
  );

  function sendFreeform(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    appendUser(trimmed);
    setDraft("");
    setPending(true);
    window.setTimeout(() => {
      appendAriad(freeformReply(section, trimmed));
      setPending(false);
    }, 450);
  }

  function answerQuestion(q: AriadQuestion, answer: string) {
    appendUser(`${q.q}\n→ ${answer}`);
    setAnsweredIds((prev) => {
      const next = new Set(prev);
      next.add(q.id);
      return next;
    });
    setPending(true);
    window.setTimeout(() => {
      appendAriad(answerReply(section));
      setPending(false);
    }, 450);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scrollRef} className="flex-1 overflow-y-auto pr-0.5">
        <div className="flex flex-col gap-3">
          {/* Opening Ariad message: intro + flagged findings */}
          <AriadBubble>
            <p className="text-xs leading-snug">{seed.intro}</p>
            {aiFindings.length > 0 ? (
              <div className="mt-2 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground/80">
                  <Sparkles className="size-3 text-primary" />
                  I&apos;ve flagged
                  <span className="rounded-full bg-primary/15 px-1.5 py-0 text-[10px] font-medium normal-case text-primary">
                    {aiFindings.length}{" "}
                    {aiFindings.length === 1 ? "thing" : "things"}
                  </span>
                </div>
                <ul className="flex flex-col gap-1.5">
                  {aiFindings.map(
                    ({ finding, dimensionLabel, dimensionId }) => (
                      <li
                        key={finding.id}
                        className="flex flex-col gap-1 rounded-md border border-primary/25 bg-background/60 p-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] font-medium text-primary">
                            <Bot className="size-2.5" />
                            {dimensionLabel}
                          </span>
                          <span className="text-[9px] text-muted-foreground">
                            {finding.updatedRelative}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium leading-snug">
                          {finding.title}
                        </p>
                        <p className="line-clamp-2 text-[10px] text-muted-foreground">
                          {finding.description}
                        </p>
                        <Link
                          href={`/outcomes/${outcomeId}/discovery/${dimensionId}`}
                          className="self-end rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                          Open in {dimensionLabel} →
                        </Link>
                      </li>
                    )
                  )}
                </ul>
              </div>
            ) : null}
          </AriadBubble>

          {/* AI-led interview questions, one bubble each, with answer chips */}
          {remainingQuestions.map((q) => (
            <AriadBubble key={q.id}>
              <p className="text-xs leading-snug">{q.q}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {q.answers.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => answerQuestion(q, a)}
                    disabled={pending}
                    className="rounded-full border border-primary/30 bg-background/60 px-2 py-0.5 text-[10px] font-medium text-foreground transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {a}
                  </button>
                ))}
              </div>
            </AriadBubble>
          ))}

          {/* Conversation history */}
          {messages.map((m) =>
            m.role === "user" ? (
              <UserBubble key={m.id}>{m.text}</UserBubble>
            ) : (
              <AriadBubble key={m.id}>
                <p className="text-xs leading-snug">{m.text}</p>
              </AriadBubble>
            )
          )}

          {pending ? (
            <AriadBubble>
              <p className="text-xs italic text-muted-foreground">Drafting…</p>
            </AriadBubble>
          ) : null}
        </div>
      </div>

      <form
        className="mt-3 flex items-end gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          sendFreeform(draft);
        }}
      >
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendFreeform(draft);
            }
          }}
          placeholder="Ask Ariad about this tab…"
          rows={2}
          className="flex-1 resize-none rounded-md border border-input bg-background/60 px-2 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        />
        <button
          type="submit"
          disabled={!draft.trim() || pending}
          className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="size-3" />
        </button>
      </form>
    </div>
  );
}

function AriadBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-1.5">
      <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Bot className="size-3.5" />
      </div>
      <div className="flex-1 rounded-lg rounded-tl-sm border border-primary/20 bg-primary/[0.06] px-2.5 py-2">
        {children}
      </div>
    </div>
  );
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-end gap-1.5">
      <div
        className={cn(
          "max-w-[85%] whitespace-pre-line rounded-lg rounded-tr-sm bg-accent px-2.5 py-1.5 text-xs leading-snug text-foreground"
        )}
      >
        {children}
      </div>
    </div>
  );
}
