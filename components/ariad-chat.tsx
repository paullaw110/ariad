"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Send, Sparkles, Wand2 } from "lucide-react";

import type { CopilotFindingItem } from "@/lib/copilot-findings";
import {
  answerReply,
  dimensionCompletionLine,
  freeformReply,
  getAriadChatSeed,
  type AriadQuestion,
} from "@/lib/ariad-chat";
import type { ChatActionCard } from "@/lib/ariad-chat-store";
import { useAriadThread } from "@/lib/ariad-chat-store";
import {
  dimensionCoverage,
  useDiscoveryState,
} from "@/lib/discovery-state";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const DISCOVERY_DIMS: DimensionId[] = [
  "technology",
  "data",
  "process",
  "people",
  "governance",
];

function dimFromSection(section: string): DimensionId | null {
  if (!section.startsWith("discovery.")) return null;
  const dim = section.split(".")[1] as DimensionId;
  return DISCOVERY_DIMS.includes(dim) ? dim : null;
}

export function AriadChat({
  outcomeId,
  section,
  aiFindings,
}: {
  outcomeId: string;
  section: string;
  aiFindings: CopilotFindingItem[];
}) {
  const discovery = useDiscoveryState();
  const dim = dimFromSection(section);
  // Live in-session confidence for this dimension — moves as answers land.
  const liveConfidence = dim ? dimensionCoverage(dim, discovery) : null;
  const seed = useMemo(
    () => getAriadChatSeed(section, { outcomeId, liveConfidence }),
    [section, outcomeId, liveConfidence]
  );
  const {
    messages,
    isInterviewStarted,
    appendUser,
    appendAriad,
    appendSystem,
    hasEvent,
    startInterview,
  } = useAriadThread(outcomeId, section);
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

  // Questions can be gated: dims show a "Start interview" card and only
  // surface chip-led questions once the user opts in.
  const questionsUnlocked = !seed.gateQuestionsOnStart || isInterviewStarted;
  const totalQuestions = seed.questions.length;
  const answeredCount = seed.questions.filter((q) =>
    answeredIds.has(q.id)
  ).length;
  // Sequential interview: surface only the next unanswered question.
  const remainingQuestions = questionsUnlocked
    ? seed.questions.filter((q) => !answeredIds.has(q.id))
    : [];
  const activeQuestion = remainingQuestions[0] ?? null;
  const isComplete =
    questionsUnlocked && totalQuestions > 0 && remainingQuestions.length === 0;

  // When the interview finishes, post a one-time conversational wrap-up plus a
  // muted telemetry line. Deduped by eventId so re-renders don't repeat it.
  const completionLine = dimensionCompletionLine(section, liveConfidence);
  useEffect(() => {
    if (!isComplete || !completionLine) return;
    const eid = `${outcomeId}::${section}::interview-complete`;
    if (hasEvent(eid)) return;
    appendAriad(completionLine, { eventId: eid });
    if (dim) {
      appendSystem(
        `${capitalize(dim)} confidence raised to ${liveConfidence ?? "—"}%`,
        { eventId: `${eid}::sys` }
      );
    }
  }, [
    isComplete,
    completionLine,
    outcomeId,
    section,
    dim,
    liveConfidence,
    hasEvent,
    appendAriad,
    appendSystem,
  ]);

  function handleStartCard(card: ChatActionCard) {
    if (card.kind === "start-interview") {
      startInterview();
    }
  }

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
    // Persist into discovery state so dimensionCoverage() — and the on-page
    // confidence meter — move as the interview progresses.
    if (dim) {
      discovery.saveInterviewAnswer(q.id, answer);
    }
    // On the final question of a dimension interview, skip the per-answer ack —
    // the completion wrap-up serves as the acknowledgement instead. Non-dimension
    // prompts (no completion line) still get a normal ack.
    const wasLast = remainingQuestions.length <= 1 && completionLine != null;
    if (wasLast) return;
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
            {seed.startCard && !isInterviewStarted ? (
              <div className="mt-2">
                <ChatActionCardView
                  card={seed.startCard}
                  onActivate={handleStartCard}
                />
              </div>
            ) : null}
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

          {/* Conversation history */}
          {messages.map((m) => {
            if (m.role === "user") {
              return <UserBubble key={m.id}>{m.text}</UserBubble>;
            }
            if (m.role === "system") {
              return <SystemLine key={m.id}>{m.text}</SystemLine>;
            }
            return (
              <AriadBubble key={m.id}>
                <p className="text-xs leading-snug">{m.text}</p>
                {m.card ? (
                  <div className="mt-2">
                    <ChatActionCardView
                      card={m.card}
                      onActivate={handleStartCard}
                    />
                  </div>
                ) : null}
              </AriadBubble>
            );
          })}

          {pending ? (
            <AriadBubble>
              <p className="text-xs italic text-muted-foreground">Drafting…</p>
            </AriadBubble>
          ) : null}

          {/* Active interview question — one at a time, with progress. Hidden
              while Ariad is acknowledging the previous answer. */}
          {activeQuestion && !pending ? (
            <AriadBubble>
              {totalQuestions > 1 ? (
                <InterviewProgress
                  answered={answeredCount}
                  total={totalQuestions}
                />
              ) : null}
              <p className="text-xs leading-snug">{activeQuestion.q}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activeQuestion.answers.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => answerQuestion(activeQuestion, a)}
                    className="rounded-full border border-primary/30 bg-background/60 px-2 py-0.5 text-[10px] font-medium text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                  >
                    {a}
                  </button>
                ))}
              </div>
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

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Thin "Question N of M" header + progress bar shown above the active
 *  interview question. */
function InterviewProgress({
  answered,
  total,
}: {
  answered: number;
  total: number;
}) {
  const pct = total === 0 ? 0 : Math.round((answered / total) * 100);
  return (
    <div className="mb-1.5 flex flex-col gap-1">
      <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground/80">
        Question {Math.min(answered + 1, total)} of {total}
      </span>
      <div className="h-1 w-full overflow-hidden rounded-full bg-primary/15">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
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

/**
 * Subtle muted action-log line — used for confirmations from the event bridge
 * (connector synced, CR confirmed, interview answer logged). No avatar, no
 * bubble background, just a centered hairline so it reads as system telemetry
 * rather than conversation.
 */
function SystemLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center px-2 py-0.5">
      <span className="text-[10px] leading-snug text-muted-foreground/80">
        {children}
      </span>
    </div>
  );
}

/**
 * Action card embedded inside an Ariad bubble (e.g. "Get a guided walkthrough
 * with AI Interview"). The primary CTA fires the parent's onActivate; what
 * it actually does is decided by the card.kind.
 */
function ChatActionCardView({
  card,
  onActivate,
}: {
  card: ChatActionCard;
  onActivate: (card: ChatActionCard) => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-primary/30 bg-background/60 p-2.5">
      <div className="flex items-start gap-2">
        <Wand2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
        <div className="flex flex-col">
          <span className="text-xs font-semibold leading-tight">
            {card.title}
          </span>
          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
            {card.body}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onActivate(card)}
        className="self-start rounded-md bg-primary px-3 py-1 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        {card.ctaLabel}
      </button>
    </div>
  );
}
