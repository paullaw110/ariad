"use client";

import { AlertCircle, Check, FileWarning, ShieldQuestion } from "lucide-react";

import { ApprovalTriplet } from "@/components/approval-triplet";
import { InlineFeedbackThread } from "@/components/inline-feedback-thread";
import { useThread, type ThreadSeed } from "@/lib/feedback-threads-store";
import type { ScopeItem } from "@/lib/gap";
import { cn } from "@/lib/utils";

const DIMENSION_LABEL: Record<string, string> = {
  technology: "Technology",
  data: "Data",
  process: "Process",
  people: "People",
  governance: "Governance",
};

export function ScopeCard({ item }: { item: ScopeItem }) {
  const dimensionLabel = DIMENSION_LABEL[item.dimension] ?? item.dimension;
  const seed: ThreadSeed = {
    itemId: item.id,
    anchor: "discovery.gap.scope",
    summary: item.title,
    currentValue: item.summary,
    proposedValue: item.whyNeeded,
    section: `discovery.${item.dimension}`,
    targetStep: "discovery",
    targetStepLabel: `Discovery → Scope · ${dimensionLabel}`,
    targetSection: item.title,
  };
  const thread = useThread(seed, item.approval);
  const state = thread.state;

  return (
    <article
      id={`thread-${item.id}`}
      data-scope={item.id}
      data-thread-id={item.id}
      data-approval={state}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-5 transition-colors scroll-mt-32",
        state === "approved"
          ? "border-success/30"
          : state === "rejected"
          ? "border-destructive/30 opacity-60"
          : state === "in_thread"
          ? "border-primary/30"
          : item.exceedsScope
          ? "border-warning/30"
          : "border-card-border"
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">{item.title}</h3>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {dimensionLabel}
        </span>
        <span className="font-mono text-xs text-muted-foreground">
          ${(item.oneTimeCostUSD / 1000).toFixed(0)}K · {item.effortWeeks} weeks
        </span>
        {item.exceedsScope ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-medium text-warning">
            <AlertCircle className="size-2.5" />
            Exceeds scope
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-medium text-success">
            <Check className="size-2.5" />
            In scope
          </span>
        )}
      </header>

      <p className="text-xs text-muted-foreground">{item.summary}</p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Section
          icon={<ShieldQuestion className="size-3 text-primary" />}
          title="Why it's needed"
          body={item.whyNeeded}
        />
        {item.whyOutOfScope ? (
          <Section
            icon={<AlertCircle className="size-3 text-warning" />}
            title="Why out of scope"
            body={item.whyOutOfScope}
          />
        ) : (
          <Section
            icon={<Check className="size-3 text-success" />}
            title="Why it fits"
            body="Within the originally defined budget and schedule. No trade-off required."
          />
        )}
        <Section
          icon={<FileWarning className="size-3 text-destructive" />}
          title="If not included"
          body={item.ifNotIncluded}
        />
      </div>

      <footer className="flex items-center justify-end gap-3 border-t border-border pt-3">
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
        <InlineFeedbackThread seed={seed} fallbackApproval={item.approval} />
      ) : null}
    </article>
  );
}

function Section({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-background/40 p-3">
      <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {icon}
        {title}
      </span>
      <p className="text-[11px] leading-snug text-foreground/80">{body}</p>
    </div>
  );
}
