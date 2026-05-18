"use client";

import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  DollarSign,
  Users as UsersIcon,
  Workflow,
} from "lucide-react";

import { ApprovalTriplet } from "@/components/approval-triplet";
import { InlineFeedbackThread } from "@/components/inline-feedback-thread";
import { TraceChip, type TraceTarget } from "@/components/trace-chip";
import type { ApprovalState } from "@/lib/approval";
import { useThread, type ThreadSeed } from "@/lib/feedback-threads-store";
import { cn } from "@/lib/utils";

export type RecommendationVariant = "phase" | "resource" | "gate";

export interface RecommendationMeta {
  /** e.g. "Phase 2", "Compute", "Compliance" */
  badge?: string;
  badgeTone?: "neutral" | "primary" | "success" | "warning";
  weeks?: number;
  oneTimeCostUSD?: number;
  monthlyCostUSD?: number;
  risk?: "low" | "medium" | "high";
}

const RISK_STYLE: Record<NonNullable<RecommendationMeta["risk"]>, string> = {
  low: "bg-success/15 text-success",
  medium: "bg-warning/15 text-warning",
  high: "bg-destructive/15 text-destructive",
};

const BADGE_TONE: Record<NonNullable<RecommendationMeta["badgeTone"]>, string> = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-primary/15 text-primary",
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
};

export function RecommendationCard({
  variant,
  title,
  description,
  meta,
  traceTargets = [],
  approval,
  onApprovalChange,
  threadSeed,
  children,
  footer,
}: {
  variant: RecommendationVariant;
  title: string;
  description?: string;
  meta?: RecommendationMeta;
  traceTargets?: TraceTarget[];
  approval: ApprovalState;
  onApprovalChange: (state: ApprovalState) => void;
  /** When provided, the card switches to store-backed mode: approval state and
   *  the feedback button toggle a shared in-session thread. `onApprovalChange`
   *  is ignored in this mode. */
  threadSeed?: ThreadSeed;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  if (threadSeed) {
    return (
      <StoreBackedRecommendationCard
        variant={variant}
        title={title}
        description={description}
        meta={meta}
        traceTargets={traceTargets}
        threadSeed={threadSeed}
        fallbackApproval={approval}
        footer={footer}
      >
        {children}
      </StoreBackedRecommendationCard>
    );
  }
  return (
    <article
      data-variant={variant}
      data-approval={approval}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-5 transition-colors",
        approval === "approved"
          ? "border-success/30"
          : approval === "rejected"
          ? "border-destructive/30 opacity-60"
          : approval === "in_thread"
          ? "border-primary/30"
          : "border-card-border"
      )}
    >
      <CardHeader
        meta={meta}
        title={title}
        description={description}
        traceTargets={traceTargets}
      />

      {children}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex items-center gap-2">{footer}</div>
        <ApprovalTriplet
          state={approval}
          size="sm"
          onApprove={() => onApprovalChange("approved")}
          onReject={() => onApprovalChange("rejected")}
          onFeedback={() => onApprovalChange("in_thread")}
        />
      </footer>
    </article>
  );
}

function StoreBackedRecommendationCard({
  variant,
  title,
  description,
  meta,
  traceTargets,
  threadSeed,
  fallbackApproval,
  children,
  footer,
}: {
  variant: RecommendationVariant;
  title: string;
  description?: string;
  meta?: RecommendationMeta;
  traceTargets: TraceTarget[];
  threadSeed: ThreadSeed;
  fallbackApproval: ApprovalState;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const thread = useThread(threadSeed, fallbackApproval);
  const state = thread.state;

  return (
    <article
      id={`thread-${threadSeed.itemId}`}
      data-variant={variant}
      data-thread-id={threadSeed.itemId}
      data-approval={state}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-5 transition-colors scroll-mt-32",
        state === "approved"
          ? "border-success/30"
          : state === "rejected"
          ? "border-destructive/30 opacity-60"
          : state === "in_thread"
          ? "border-primary/30"
          : "border-card-border"
      )}
    >
      <CardHeader
        meta={meta}
        title={title}
        description={description}
        traceTargets={traceTargets}
      />

      {children}

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex items-center gap-2">{footer}</div>
        <ApprovalTriplet
          state={state}
          isOpen={thread.isOpen}
          size="sm"
          onApprove={() => thread.setState("approved")}
          onReject={() => thread.setState("rejected")}
          onFeedback={() => thread.toggle()}
        />
      </footer>

      {thread.isOpen ? (
        <InlineFeedbackThread seed={threadSeed} fallbackApproval={fallbackApproval} />
      ) : null}
    </article>
  );
}

function CardHeader({
  meta,
  title,
  description,
  traceTargets,
}: {
  meta?: RecommendationMeta;
  title: string;
  description?: string;
  traceTargets: TraceTarget[];
}) {
  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            {meta?.badge ? (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                  BADGE_TONE[meta.badgeTone ?? "neutral"]
                )}
              >
                {meta.badge}
              </span>
            ) : null}
            <h3 className="text-sm font-semibold">{title}</h3>
          </div>
          {description ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        <MetaBar meta={meta} />
      </header>

      {traceTargets.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {traceTargets.map((t, i) => (
            <TraceChip key={i} target={t} />
          ))}
        </div>
      ) : null}
    </>
  );
}

function MetaBar({ meta }: { meta?: RecommendationMeta }) {
  if (!meta) return null;
  return (
    <div className="flex shrink-0 items-center gap-3 text-xs">
      {meta.weeks ? (
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Clock className="size-3" />
          {meta.weeks} weeks
        </span>
      ) : null}
      {meta.oneTimeCostUSD ? (
        <span className="inline-flex items-center gap-1 font-mono text-foreground">
          <DollarSign className="size-3" />
          {formatK(meta.oneTimeCostUSD)}
        </span>
      ) : null}
      {meta.monthlyCostUSD ? (
        <span className="inline-flex items-center gap-1 font-mono text-foreground">
          <DollarSign className="size-3" />
          {formatK(meta.monthlyCostUSD)}/mo
        </span>
      ) : null}
      {meta.risk ? (
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[10px] font-medium",
            RISK_STYLE[meta.risk]
          )}
        >
          {meta.risk === "low" ? "Low risk" : meta.risk === "medium" ? "Medium risk" : "High risk"}
        </span>
      ) : null}
    </div>
  );
}

function formatK(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n.toLocaleString()}`;
}

/** Reusable agent/personnel chip used inside phase / gate / resource bodies. */
export function PersonnelChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-card-border bg-background/40 px-1.5 py-0.5 text-[10px] text-muted-foreground">
      <UsersIcon className="size-2.5" />
      {label}
    </span>
  );
}

export function AgentChip({ label, kind }: { label: string; kind: "agent" | "workflow" | "team" }) {
  const Icon = kind === "workflow" ? Workflow : kind === "team" ? UsersIcon : Bot;
  const tone =
    kind === "workflow"
      ? "bg-primary/10 text-primary"
      : kind === "team"
      ? "bg-warning/10 text-warning"
      : "bg-success/10 text-success";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium",
        tone
      )}
    >
      <Icon className="size-2.5" />
      {label}
    </span>
  );
}

export function TaskRow({
  title,
  agentLabel,
  automated,
}: {
  title: string;
  agentLabel?: string;
  automated: boolean;
}) {
  return (
    <li className="flex items-center justify-between gap-2 rounded-md border border-border bg-background/30 px-2 py-1.5">
      <span className="flex items-center gap-1.5 text-xs">
        {automated ? (
          <Bot className="size-3 text-success" />
        ) : (
          <UsersIcon className="size-3 text-muted-foreground" />
        )}
        <span className="text-foreground/90">{title}</span>
      </span>
      {agentLabel ? (
        <span className="text-[10px] text-muted-foreground">{agentLabel}</span>
      ) : null}
    </li>
  );
}

// Re-export so the orchestrate page can use a single import surface.
export { AlertTriangle, CheckCircle2 };
