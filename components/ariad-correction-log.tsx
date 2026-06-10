"use client";

import {
  Activity,
  Bot,
  Check,
  Flag,
  Link2,
  Quote,
  ShieldCheck,
  Sparkles,
  Workflow,
  X,
  Zap,
} from "lucide-react";

import { downstreamSectionsForPatch, type DownstreamPhase } from "@/lib/correction-impact";
import type { CorrectionEvent, FindingPatch } from "@/lib/discovery";
import { useDiscoveryState } from "@/lib/discovery-state";
import { scrollToFinding } from "@/lib/scroll-helpers";
import { cn } from "@/lib/utils";

const PHASE_ICON: Record<
  DownstreamPhase,
  React.ComponentType<{ className?: string }>
> = {
  orchestrate: Workflow,
  automate: Activity,
  testing: ShieldCheck,
  plan: Flag,
};

const FIELD_LABELS: Record<keyof FindingPatch, string> = {
  title: "title",
  version: "version",
  location: "location",
  description: "description",
  category: "category",
  severity: "severity",
};

const STRUCTURAL_KEYS: Array<keyof FindingPatch> = ["severity", "category"];

function isStructuralKey(key: keyof FindingPatch): boolean {
  return STRUCTURAL_KEYS.includes(key);
}

/**
 * Ariad's acknowledgement of recent corrections, scoped to a single dimension.
 * Renders as a stack of "Ariad noted" bubbles above the findings list. Reads
 * from the in-session correctionLog so it appears the moment the user clicks
 * Save correction.
 */
export function AriadCorrectionLog({
  dimensionId,
  limit = 4,
}: {
  dimensionId: string;
  limit?: number;
}) {
  const {
    correctionLog,
    approveCorrection,
    rejectCorrection,
    dismissRelatedFromCorrection,
  } = useDiscoveryState();
  const scoped = correctionLog
    .filter((c) => c.dimensionId === dimensionId)
    .slice(0, limit);

  if (scoped.length === 0) return null;

  return (
    <section
      aria-label="Recent corrections"
      className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/[0.04] p-4"
    >
      <header className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-primary/80">
        <Sparkles className="size-3" />
        Ariad noted
      </header>
      <ul className="flex flex-col gap-2">
        {scoped.map((event) => (
          <li key={event.id}>
            <CorrectionBubble
              event={event}
              onApprove={() => approveCorrection(event.id)}
              onReject={() => rejectCorrection(event.id)}
              onDismissRelated={(findingId) =>
                dismissRelatedFromCorrection(event.id, findingId)
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function CorrectionBubble({
  event,
  onApprove,
  onReject,
  onDismissRelated,
}: {
  event: CorrectionEvent;
  onApprove: () => void;
  onReject: () => void;
  onDismissRelated: (findingId: string) => void;
}) {
  const changedFields = Object.keys(event.patch) as Array<keyof FindingPatch>;
  const isPending = event.status === "pending";
  const isApproved = event.status === "approved";
  const isRejected = event.status === "rejected";

  return (
    <div className="flex items-start gap-2">
      <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
        <Bot className="size-3.5" />
      </div>
      <div
        className={cn(
          "flex-1 rounded-lg rounded-tl-sm border px-3 py-2",
          isPending
            ? "border-warning/40 bg-warning/[0.06]"
            : isRejected
            ? "border-destructive/30 bg-background/40 opacity-70"
            : "border-primary/20 bg-background/40"
        )}
      >
        <p className="text-xs leading-snug">
          {isPending ? (
            <>
              <span className="font-medium text-warning">
                Awaiting approval —
              </span>{" "}
              proposed update to{" "}
              <span className="font-semibold">{event.findingTitle}</span>.
            </>
          ) : isApproved ? (
            <>
              <span className="font-medium text-success">Approved —</span>{" "}
              updated <span className="font-semibold">{event.findingTitle}</span>
              .
            </>
          ) : isRejected ? (
            <>
              <span className="font-medium text-destructive">Rejected —</span>{" "}
              proposed update to{" "}
              <span className="font-semibold">{event.findingTitle}</span>{" "}
              was not applied.
            </>
          ) : (
            <>
              Got it — updated{" "}
              <span className="font-semibold">{event.findingTitle}</span>.
            </>
          )}
        </p>
        {event.userFeedback ? (
          <blockquote className="mt-1.5 flex items-start gap-1.5 border-l-2 border-primary/40 bg-background/40 px-2 py-1">
            <Quote className="mt-0.5 size-3 shrink-0 text-primary/60" />
            <p className="text-[11px] italic leading-snug text-foreground/80">
              &ldquo;{event.userFeedback}&rdquo;
              {event.byStakeholderName ? (
                <span className="not-italic text-muted-foreground/80">
                  {" "}
                  — {event.byStakeholderName}
                </span>
              ) : null}
            </p>
          </blockquote>
        ) : null}
        {changedFields.length > 0 ? (
          <ul className="mt-1.5 flex flex-col gap-0.5">
            {changedFields.map((key) => (
              <li
                key={key}
                className="font-mono text-[10px] leading-snug text-muted-foreground"
              >
                <span className="text-muted-foreground/70">
                  {FIELD_LABELS[key]}:
                </span>{" "}
                <span className="text-destructive/80 line-through">
                  {String(event.previous[key] ?? "—")}
                </span>{" "}
                →{" "}
                <span
                  className={cn(
                    isStructuralKey(key) ? "text-warning" : "text-success"
                  )}
                >
                  {String(event.patch[key] ?? "—")}
                </span>
                {isStructuralKey(key) ? (
                  <span className="ml-1 rounded-sm bg-warning/20 px-1 text-[9px] uppercase tracking-wide text-warning">
                    structural
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        {isPending ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] italic text-muted-foreground/80">
              Needs sign-off from{" "}
              <span className="font-medium not-italic text-foreground/80">
                {event.approverName ?? "an approver"}
              </span>{" "}
              before applying.
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onReject}
                className="inline-flex h-6 items-center gap-1 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-3" />
                Reject
              </button>
              <button
                type="button"
                onClick={onApprove}
                className="inline-flex h-6 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Check className="size-3" />
                Approve
              </button>
            </div>
          </div>
        ) : isApproved ? (
          <p className="mt-1.5 text-[10px] italic text-muted-foreground/80">
            Approved by{" "}
            <span className="font-medium not-italic text-foreground/80">
              {event.decidedBy ?? "an approver"}
            </span>
            .
          </p>
        ) : isRejected ? (
          <p className="mt-1.5 text-[10px] italic text-muted-foreground/80">
            Rejected by{" "}
            <span className="font-medium not-italic text-foreground/80">
              {event.decidedBy ?? "an approver"}
            </span>
            .
          </p>
        ) : null}

        {/* Cascade suggestions — only when the correction is live (applied or approved). */}
        {(event.status === "applied" || event.status === "approved") &&
        event.relatedFindings.filter(
          (r) => !event.dismissedRelated.includes(r.id)
        ).length > 0 ? (
          <div className="mt-2 flex flex-col gap-1.5 rounded-md border border-primary/15 bg-background/40 px-2.5 py-2">
            <p className="text-[10px] leading-snug text-muted-foreground">
              <span className="font-medium text-foreground/80">
                {
                  event.relatedFindings.filter(
                    (r) => !event.dismissedRelated.includes(r.id)
                  ).length
                }{" "}
                related finding
                {event.relatedFindings.filter(
                  (r) => !event.dismissedRelated.includes(r.id)
                ).length === 1
                  ? ""
                  : "s"}
              </span>{" "}
              may need review based on this correction.
            </p>
            <ul className="flex flex-wrap gap-1">
              {event.relatedFindings
                .filter((r) => !event.dismissedRelated.includes(r.id))
                .map((r) => (
                  <li key={r.id} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => scrollToFinding(r.id)}
                      className="inline-flex items-center gap-1 rounded-l-md border border-r-0 border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary/20"
                    >
                      <Link2 className="size-2.5" />
                      {r.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissRelated(r.id)}
                      title="Dismiss this suggestion"
                      className="inline-flex h-[22px] items-center justify-center rounded-r-md border border-primary/30 bg-primary/5 px-1 text-primary/70 transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <X className="size-2.5" />
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}

        {/* Downstream sections — phases that consume this finding and would
            re-validate / regenerate. Computed from the patch. */}
        {(event.status === "applied" || event.status === "approved") &&
        (() => {
          const downstream = downstreamSectionsForPatch(event.patch);
          if (downstream.length === 0) return null;
          return (
            <div className="mt-2 flex flex-col gap-1.5 rounded-md border border-success/25 bg-success/[0.04] px-2.5 py-2">
              <p className="text-[10px] leading-snug text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-medium text-success/90">
                  <Zap className="size-2.5" />
                  {downstream.length} downstream section
                  {downstream.length === 1 ? "" : "s"}
                </span>{" "}
                queued to re-validate.
              </p>
              <ul className="flex flex-col gap-0.5">
                {downstream.map((s) => {
                  const Icon = PHASE_ICON[s.phase];
                  return (
                    <li
                      key={s.phase + s.label}
                      className="flex items-start gap-1.5 text-[10px] leading-snug text-muted-foreground"
                    >
                      <Icon className="mt-0.5 size-3 shrink-0 text-success/80" />
                      <span>
                        <span className="font-medium text-foreground/80">
                          {s.label}
                        </span>{" "}
                        — {s.reason}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })()}
      </div>
      <span className="shrink-0 self-center text-[9px] uppercase tracking-wide text-muted-foreground/70">
        {event.atRelative}
      </span>
    </div>
  );
}
