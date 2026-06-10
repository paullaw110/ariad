"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Check, Pencil, Send, Sparkles, X } from "lucide-react";

import { CorrectionImpactPreview } from "@/components/correction-impact-preview";
import { computeCorrectionImpact } from "@/lib/correction-impact";
import type {
  DiscoveryFinding,
  FindingPatch,
} from "@/lib/discovery";
import { useDiscoveryState } from "@/lib/discovery-state";
import { parseFeedbackToPatch, type ParsedFeedback } from "@/lib/feedback-parser";

const FIELD_LABELS: Record<keyof FindingPatch, string> = {
  title: "title",
  version: "version",
  location: "location",
  description: "description",
  category: "category",
  severity: "severity",
};

type Turn = { from: "user" | "ariad"; text: string };

const CLARIFIERS = [
  "Got it. Which part is off — the title, version, location, category, severity, or the description?",
  "A bit more would help. Can you name the field directly (e.g. “version 19c”, “moved to AWS”) or describe what's wrong in a different way?",
  "Still not sure I caught it. Want to just edit the fields directly instead?",
];

/**
 * Multi-turn Tell Ariad composer. The user types feedback; if Ariad can parse
 * a structured patch, the diff is shown for review. If the parse fails, Ariad
 * asks a clarifying question and the user replies — the running transcript is
 * re-parsed against the finding each round, and the full conversation is
 * persisted to the CorrectionEvent's userFeedback when applied.
 *
 * States — implicit in the data:
 *   - turns array empty, current input visible → composing first turn
 *   - parser succeeded → proposal panel + transcript above
 *   - parser failed → transcript + Ariad's clarifying question + reply input
 *   - 3 failed parses → suggest "edit fields manually" as the escape hatch
 */
export function TellAriadComposer({
  finding,
  onClose,
  onEscapeToFields,
  docked = false,
}: {
  finding: DiscoveryFinding;
  onClose: () => void;
  /** Optional handoff to the structural editor (the demoted pencil). When
   *  Ariad gives up after a few rounds, the user can drop straight in. */
  onEscapeToFields?: () => void;
  /** Docked variant — rendered as a persistent bottom bar, so the composing
   *  state drops the dismiss (X) affordance. */
  docked?: boolean;
}) {
  const state = useDiscoveryState();
  const { correctFinding } = state;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [proposal, setProposal] = useState<ParsedFeedback | null>(null);
  const [failedParseCount, setFailedParseCount] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Find the dimension this finding belongs to so we can compute impact.
  const dimension = useMemo(
    () =>
      state.dimensions.find((d) =>
        d.findings.some((f) => f.id === finding.id)
      ),
    [state.dimensions, finding.id]
  );

  const impact = useMemo(() => {
    if (!proposal || !proposal.hasChange || !dimension) return null;
    return computeCorrectionImpact(finding, dimension, proposal.patch);
  }, [proposal, dimension, finding]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [turns.length]);

  /** Concatenation of every user turn — what the parser actually sees. */
  function transcriptForParser(allTurns: Turn[]): string {
    return allTurns
      .filter((t) => t.from === "user")
      .map((t) => t.text)
      .join(" ");
  }

  /** Pretty transcript saved to the CorrectionEvent — keeps Ariad's
   *  clarifying questions visible so the log reads like a conversation. */
  function transcriptForLog(allTurns: Turn[]): string {
    return allTurns
      .map((t) => (t.from === "user" ? t.text : `Ariad: ${t.text}`))
      .join(" → ");
  }

  function submit() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const next: Turn[] = [...turns, { from: "user", text: trimmed }];
    const parsed = parseFeedbackToPatch(transcriptForParser(next), finding);

    // Treat low-confidence (description-only fallback) the same as a parse
    // failure for the multi-turn flow — Ariad wasn't sure, so it asks.
    if (parsed.hasChange && !parsed.lowConfidence) {
      // Lock in the user turn (no Ariad turn — proposal panel takes over).
      setTurns(next);
      setDraft("");
      setProposal(parsed);
      return;
    }

    // Parser couldn't infer cleanly — Ariad asks a clarifying question. The
    // question index advances per failure, capping at the "edit fields"
    // suggestion.
    const nextFailCount = failedParseCount + 1;
    const clarifierIdx = Math.min(nextFailCount - 1, CLARIFIERS.length - 1);
    const ariadTurn: Turn = { from: "ariad", text: CLARIFIERS[clarifierIdx] };
    setTurns([...next, ariadTurn]);
    setDraft("");
    setFailedParseCount(nextFailCount);
  }

  function apply() {
    if (!proposal || !proposal.hasChange) return;
    correctFinding(finding.id, proposal.patch, {
      userFeedback: transcriptForLog(turns),
    });
    reset();
    onClose();
  }

  function reset() {
    setTurns([]);
    setDraft("");
    setProposal(null);
    setFailedParseCount(0);
  }

  function backFromProposal() {
    setProposal(null);
    // Keep the conversation — the user may want to amend their feedback.
  }

  const showEscapeToFields =
    failedParseCount >= CLARIFIERS.length && Boolean(onEscapeToFields);

  // ─── PROPOSAL STATE ──────────────────────────────────────────────────────
  if (proposal) {
    return (
      <div className="flex flex-col gap-2 rounded-lg border border-primary/40 bg-primary/[0.06] p-3">
        <header className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
            <Sparkles className="size-3" />
            Ariad&apos;s proposed update
          </span>
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
            }}
            className="inline-flex size-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Close"
          >
            <X className="size-3" />
          </button>
        </header>

        <Transcript turns={turns} />

        <div className="flex flex-col gap-1.5 rounded-md border border-primary/15 bg-background/40 px-2.5 py-2">
          <p className="text-[10px] uppercase tracking-wide text-primary/80">
            I&apos;ll update
          </p>
          <ul className="flex flex-col gap-0.5">
            {(Object.keys(proposal.patch) as Array<keyof FindingPatch>).map(
              (key) => (
                <li
                  key={key}
                  className="font-mono text-[10px] leading-snug text-muted-foreground"
                >
                  <span className="text-muted-foreground/70">
                    {FIELD_LABELS[key]}:
                  </span>{" "}
                  <span className="text-destructive/80 line-through">
                    {String(finding[key] ?? "—").slice(0, 40)}
                  </span>{" "}
                  →{" "}
                  <span className="text-success">
                    {String(proposal.patch[key] ?? "—").slice(0, 60)}
                  </span>
                </li>
              )
            )}
          </ul>
          {Object.values(proposal.rationale).filter(Boolean).length > 0 ? (
            <p className="text-[10px] italic text-muted-foreground/80">
              {Object.values(proposal.rationale).filter(Boolean).join(" · ")}
            </p>
          ) : null}
        </div>

        {impact ? <CorrectionImpactPreview impact={impact} /> : null}

        <footer className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={backFromProposal}
            className="inline-flex h-6 items-center gap-1 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            Keep talking
          </button>
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
            }}
            className="inline-flex h-6 items-center gap-1 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <X className="size-3" />
            Discard
          </button>
          <button
            type="button"
            onClick={apply}
            className="inline-flex h-6 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Check className="size-3" />
            Apply
          </button>
        </footer>
      </div>
    );
  }

  // ─── COMPOSING / CONVERSATION STATE ──────────────────────────────────────
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/[0.04] p-3">
      <header className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
          <Sparkles className="size-3" />
          Tell Ariad
        </span>
        {docked ? null : (
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
            }}
            className="inline-flex size-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Close composer"
          >
            <X className="size-3" />
          </button>
        )}
      </header>

      <Transcript turns={turns} />

      <textarea
        ref={textareaRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            submit();
          }
        }}
        rows={2}
        placeholder={
          turns.length === 0
            ? "What's actually true about this? Ariad will propose a structured update."
            : "Your reply…"
        }
        className="w-full resize-none rounded-md border border-input bg-card/40 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />

      <footer className="flex items-center justify-between gap-2">
        {showEscapeToFields ? (
          <button
            type="button"
            onClick={() => {
              reset();
              onClose();
              onEscapeToFields?.();
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Pencil className="size-3" />
            Edit fields instead
          </button>
        ) : (
          <span className="text-[10px] text-muted-foreground/70">
            ⌘↵ to send
          </span>
        )}
        <button
          type="button"
          onClick={submit}
          disabled={!draft.trim()}
          className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="size-3" />
          {turns.length === 0 ? "Send to Ariad" : "Send reply"}
        </button>
      </footer>
    </div>
  );
}

function Transcript({ turns }: { turns: Turn[] }) {
  if (turns.length === 0) return null;
  return (
    <ol className="flex flex-col gap-1.5">
      {turns.map((t, i) => (
        <li
          key={i}
          className={
            t.from === "user"
              ? "ml-auto max-w-[85%] rounded-md rounded-br-sm border border-card-border bg-card/60 px-2.5 py-1.5"
              : "mr-auto flex max-w-[85%] items-start gap-1.5 rounded-md rounded-bl-sm border border-primary/20 bg-background/40 px-2.5 py-1.5"
          }
        >
          {t.from === "ariad" ? (
            <Bot className="mt-0.5 size-3 shrink-0 text-primary" />
          ) : null}
          <span className="text-xs leading-snug text-foreground/90">
            {t.text}
          </span>
        </li>
      ))}
    </ol>
  );
}
