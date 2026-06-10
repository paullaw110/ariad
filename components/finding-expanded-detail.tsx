"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bot,
  ChevronDown,
  MessageSquare,
  Plug,
  Sparkles,
  Workflow,
} from "lucide-react";

import { CommentComposer } from "@/components/comment-composer";
import { FindingThreadBlock } from "@/components/finding-thread-block";
import { TellAriadComposer } from "@/components/tell-ariad-composer";
import type { Stakeholder } from "@/lib/collaboration";
import type { DiscoveryFinding, FindingPatch, ProcessAutomation } from "@/lib/discovery";
import { effectiveFinding, useDiscoveryState } from "@/lib/discovery-state";
import { useAllLiveThreads } from "@/lib/feedback-threads-store";
import { requestEditFinding } from "@/lib/finding-events";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

/**
 * Per-item detail, expanded inline in the main content (per the Cain-style
 * card). Shows the description + connected-systems chips, then two entry
 * points — Tell Assistant (correct this item) and a Comment count (team) —
 * each revealing its composer / thread inline. Confirm/Reject live in the
 * card header above.
 */
export function FindingExpandedDetail({
  finding,
  stakeholders,
  dimensionId,
  dimensionLabel,
  autoOpenComments = false,
}: {
  finding: DiscoveryFinding;
  stakeholders: Stakeholder[];
  dimensionId: DimensionId;
  dimensionLabel: string;
  /** When the detail is mounted via the card-level Comment button, open the
   *  comment composer immediately instead of the default collapsed state. */
  autoOpenComments?: boolean;
}) {
  const discovery = useDiscoveryState();
  const live = effectiveFinding(finding, discovery);
  const corrections = discovery.correctionLog.filter(
    (e) => e.findingId === finding.id
  );
  const liveThreads = useAllLiveThreads();
  const thread = liveThreads.find((t) => t.itemId === finding.id);
  const hasActiveThread =
    thread?.state === "in_thread" || thread?.state === "pending";
  const commentCount = thread?.messages.length ?? 0;

  const [assistantOpen, setAssistantOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(autoOpenComments);

  // When the detail mounts with comments pre-opened (card "Comment" button or
  // the Inspector's "Open thread →"), bring the thread into view. `nearest`
  // means an already-visible card barely moves; a card revealed from the
  // Inspector scrolls up into the viewport.
  useEffect(() => {
    if (!autoOpenComments) return;
    const el =
      document.getElementById(`thread-${finding.id}`) ??
      document.querySelector(`[data-finding="${finding.id}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [autoOpenComments, finding.id]);

  const isProcess = Boolean(live.processSteps && live.processSteps.length > 0);
  const chips = live.ownedSystems ?? [];

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 pt-1">
      {/* Content box — description + connected systems. */}
      <div className="flex flex-col gap-2 rounded-md border border-border bg-background/40 px-3 py-2.5">
        {live.description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {live.description}
          </p>
        ) : null}
        {chips.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Plug className="size-3.5 shrink-0 text-muted-foreground" />
            {chips.map((c) => (
              <span
                key={c}
                className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                {c}
              </span>
            ))}
          </div>
        ) : null}
        {isProcess ? (
          <div className="flex flex-col gap-3 pt-1">
            <ProcessFlow
              steps={live.processSteps!}
              throughput={live.processThroughput}
              avgDuration={live.processAvgDuration}
            />
            {live.processIssues && live.processIssues.length > 0 ? (
              <IdentifiedIssues issues={live.processIssues} />
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Action row — Tell Assistant + Comment. */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setAssistantOpen((v) => !v);
            setCommentsOpen(false);
          }}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
            assistantOpen
              ? "bg-secondary/80 text-secondary-foreground"
              : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
          )}
        >
          <Sparkles className="size-3.5" />
          Tell Assistant
        </button>
        <button
          type="button"
          onClick={() => {
            setCommentsOpen((v) => !v);
            setAssistantOpen(false);
          }}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors",
            commentsOpen
              ? "border-primary/40 bg-primary/[0.06] text-foreground"
              : "border-input bg-card/40 text-foreground hover:bg-accent"
          )}
        >
          <MessageSquare className="size-3.5" />
          {commentCount > 0 ? commentCount : "Comment"}
        </button>
      </div>

      {/* Tell Assistant composer (inline). */}
      {assistantOpen ? (
        <TellAriadComposer
          finding={finding}
          docked
          onClose={() => setAssistantOpen(false)}
          onEscapeToFields={() => requestEditFinding({ findingId: finding.id })}
        />
      ) : null}

      {/* Comment thread (inline). When there's no thread yet, the composer
          opens directly — no intermediate "Ask the team" step. */}
      {commentsOpen ? (
        <div className="flex flex-col gap-2">
          <FindingThreadBlock findingId={finding.id} />
          {!hasActiveThread ? (
            <CommentComposer
              finding={finding}
              dimensionId={dimensionId}
              dimensionLabel={dimensionLabel}
              stakeholders={stakeholders}
              onClose={() => setCommentsOpen(false)}
            />
          ) : null}
        </div>
      ) : null}

      {/* Mini audit trail of approved changes. */}
      {corrections.length > 0 ? (
        <AuditTrail
          rows={corrections.map((c) => ({
            id: c.id,
            atRelative: c.atRelative,
            status: c.status,
            patch: c.patch,
            previous: c.previous,
            userFeedback: c.userFeedback,
          }))}
        />
      ) : null}
    </div>
  );
}

// ── Process detail ──────────────────────────────────────────────────────────

const AUTOMATION_BADGE: Record<
  ProcessAutomation,
  { label: string; className: string }
> = {
  manual: { label: "Manual", className: "border-destructive/40 bg-destructive/10 text-destructive" },
  automated: { label: "Automated", className: "border-success/40 bg-success/10 text-success" },
  "semi-auto": { label: "Semi-auto", className: "border-warning/40 bg-warning/10 text-warning" },
};

function ProcessFlow({
  steps,
  throughput,
  avgDuration,
}: {
  steps: NonNullable<DiscoveryFinding["processSteps"]>;
  throughput?: string;
  avgDuration?: string;
}) {
  const meta = [throughput, avgDuration, `${steps.length} steps`].filter(
    Boolean
  ) as string[];
  return (
    <section className="flex flex-col gap-2">
      <header className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground/70">
        <Workflow className="size-3" />
        Process Flow
      </header>
      {meta.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
          {meta.map((m, i) => (
            <span key={i} className="flex items-center gap-2">
              {i > 0 ? <span className="h-2.5 w-px bg-border" aria-hidden /> : null}
              {m}
            </span>
          ))}
        </div>
      ) : null}
      <ol className="flex flex-col">
        {steps.map((step, i) => {
          const badge = AUTOMATION_BADGE[step.automation];
          const sub = [step.owner, step.duration].filter(Boolean).join(" · ");
          return (
            <li key={i} className="flex gap-2.5">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "mt-1 size-2 shrink-0 rounded-full",
                    step.flagged
                      ? "bg-destructive"
                      : step.automation === "automated"
                      ? "bg-success"
                      : "bg-primary/60"
                  )}
                />
                {i < steps.length - 1 ? (
                  <span className="my-0.5 w-px flex-1 bg-border" />
                ) : null}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 pb-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium leading-tight">{step.name}</span>
                  <div className="flex shrink-0 items-center gap-1">
                    {step.flagged ? (
                      <AlertTriangle className="size-3 text-destructive" />
                    ) : null}
                    <span
                      className={cn(
                        "inline-flex items-center rounded-md border px-1.5 py-0 text-[9px] font-medium",
                        badge.className
                      )}
                    >
                      {badge.label}
                    </span>
                  </div>
                </div>
                {sub ? (
                  <span className="text-[10px] text-muted-foreground">{sub}</span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function IdentifiedIssues({ issues }: { issues: string[] }) {
  return (
    <section className="flex flex-col gap-2">
      <header className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-warning/90">
        <AlertTriangle className="size-3" />
        Identified Issues
      </header>
      <ul className="flex flex-col gap-1.5">
        {issues.map((issue, i) => (
          <li
            key={i}
            className="flex items-start gap-2 rounded-md border border-warning/25 bg-warning/[0.05] px-2.5 py-1.5 text-[11px] leading-snug text-foreground/90"
          >
            <AlertTriangle className="mt-0.5 size-3 shrink-0 text-warning" />
            <span>{issue}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── Audit trail ─────────────────────────────────────────────────────────────

const FIELD_LABELS: Record<keyof FindingPatch, string> = {
  title: "title",
  version: "version",
  location: "location",
  description: "description",
  category: "category",
  severity: "severity",
};

interface AuditRow {
  id: string;
  atRelative: string;
  status: "pending" | "applied" | "approved" | "rejected";
  patch: FindingPatch;
  previous: FindingPatch;
  userFeedback?: string;
}

function AuditTrail({ rows }: { rows: AuditRow[] }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-primary/80 transition-colors hover:opacity-80"
      >
        <Sparkles className="size-3" />
        Audit Trail
        <span className="rounded-full bg-muted/60 px-1.5 text-[9px] font-semibold normal-case tracking-normal text-muted-foreground">
          {rows.length}
        </span>
        <ChevronDown
          className={cn("ml-auto size-3 transition-transform", open ? "" : "-rotate-90")}
        />
      </button>
      {open ? (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-1.5 rounded-md border border-primary/15 bg-card/60 p-2"
            >
              <header className="flex items-center gap-1.5 text-[10px] text-muted-foreground/80">
                <Bot className="size-2.5 text-primary" />
                <span className="font-medium text-foreground/85">Ariad</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[9px] font-medium",
                    r.status === "rejected"
                      ? "bg-destructive/15 text-destructive"
                      : r.status === "pending"
                      ? "bg-warning/15 text-warning"
                      : "bg-success/15 text-success"
                  )}
                >
                  {r.status === "pending"
                    ? "Pending"
                    : r.status === "rejected"
                    ? "Rejected"
                    : r.status === "approved"
                    ? "Approved"
                    : "Applied"}
                </span>
                <span className="ml-auto text-[10px] text-muted-foreground/70">
                  {r.atRelative}
                </span>
              </header>
              {r.userFeedback ? (
                <blockquote className="border-l-2 border-primary/40 bg-background/40 px-2 py-1 text-[11px] italic leading-snug text-foreground/80">
                  &ldquo;{r.userFeedback}&rdquo;
                </blockquote>
              ) : null}
              <ul className="flex flex-col gap-0.5">
                {(Object.keys(r.patch) as Array<keyof FindingPatch>).map((k) => (
                  <li
                    key={k}
                    className="font-mono text-[10px] leading-snug text-muted-foreground"
                  >
                    <span className="text-muted-foreground/70">{FIELD_LABELS[k]}:</span>{" "}
                    <span className="text-destructive/80 line-through">
                      {String(r.previous[k] ?? "—").slice(0, 30)}
                    </span>{" "}
                    →{" "}
                    <span className="text-success">
                      {String(r.patch[k] ?? "—").slice(0, 40)}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
