"use client";

import { type LucideIcon } from "lucide-react";

import {
  type BatchCounts,
} from "@/components/approval-batch-bar";
import { cn } from "@/lib/utils";

export interface ApprovalProgressRow {
  id: string;
  label: string;
  Icon: LucideIcon;
  /** Tailwind class for the icon color, e.g. "text-success". */
  tone: string;
  counts: BatchCounts;
}

export function ApprovalProgress({
  rows,
  primaryAction,
}: {
  rows: ApprovalProgressRow[];
  /** Optional escape-hatch button rendered in the footer. */
  primaryAction?: { label: string; onClick: () => void };
}) {
  const total = rows.reduce((s, r) => s + r.counts.total, 0);
  const approved = rows.reduce((s, r) => s + r.counts.approved, 0);
  const rejected = rows.reduce((s, r) => s + r.counts.rejected, 0);
  const inThread = rows.reduce((s, r) => s + r.counts.inThread, 0);
  const touched = approved + rejected + inThread;
  const pending = total - touched;
  const overallPct = total === 0 ? 0 : Math.round((touched / total) * 100);

  return (
    <section className="rounded-2xl border border-card-border bg-card p-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold">Approval Progress</h3>
          <span
            className={cn(
              "inline-block size-2 rounded-full",
              touched === 0
                ? "bg-muted"
                : touched === total
                ? "bg-success"
                : "bg-success/70"
            )}
            aria-hidden
          />
        </div>
        <span className="font-mono text-xl font-semibold tabular-nums">
          {overallPct}%
        </span>
      </header>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        {total > 0 ? (
          <div className="flex h-full">
            <div
              className="h-full bg-success"
              style={{ width: `${(approved / total) * 100}%` }}
            />
            <div
              className="h-full bg-destructive"
              style={{ width: `${(rejected / total) * 100}%` }}
            />
            <div
              className="h-full bg-primary"
              style={{ width: `${(inThread / total) * 100}%` }}
            />
          </div>
        ) : null}
      </div>

      <div
        className={cn(
          "mt-4 grid grid-cols-1 gap-3",
          rows.length === 2
            ? "sm:grid-cols-2"
            : rows.length === 3
            ? "sm:grid-cols-3"
            : "sm:grid-cols-2 lg:grid-cols-4"
        )}
      >
        {rows.map((row) => (
          <ApprovalProgressColumn key={row.id} row={row} />
        ))}
      </div>

      <footer className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-[11px]">
        <SummaryStat n={approved} label="approved" tone="text-success" />
        <SummaryStat n={rejected} label="rejected" tone="text-destructive" />
        <SummaryStat n={inThread} label="feedback" tone="text-warning" />
        <SummaryStat n={pending} label="pending" tone="text-muted-foreground" />
        <span className="ml-auto flex items-center gap-3 text-muted-foreground">
          <span>
            {total} total {total === 1 ? "item" : "items"}
          </span>
          {primaryAction ? (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {primaryAction.label}
            </button>
          ) : null}
        </span>
      </footer>
    </section>
  );
}

function ApprovalProgressColumn({ row }: { row: ApprovalProgressRow }) {
  const { counts, Icon, label, tone } = row;
  const touched = counts.approved + counts.rejected + counts.inThread;
  const reviewedPct =
    counts.total === 0 ? 0 : Math.round((touched / counts.total) * 100);

  // Status chip wording
  let statusLabel: string;
  let statusTone: string;
  if (counts.total === 0) {
    statusLabel = "none";
    statusTone = "bg-muted text-muted-foreground";
  } else if (counts.inThread > 0) {
    statusLabel = `${counts.inThread} in feedback`;
    statusTone = "bg-warning/15 text-warning";
  } else if (counts.pending === counts.total) {
    statusLabel = `${counts.pending} pending`;
    statusTone = "bg-muted text-muted-foreground";
  } else if (touched === counts.total) {
    statusLabel = "all reviewed";
    statusTone = "bg-success/15 text-success";
  } else {
    statusLabel = `${counts.pending} pending`;
    statusTone = "bg-muted text-muted-foreground";
  }

  return (
    <div className="rounded-xl border border-card-border bg-background/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className={cn("size-4", tone)} />
          <span className="text-sm font-medium">{label}</span>
        </div>
        <span className="font-mono text-base font-semibold tabular-nums text-muted-foreground">
          {counts.total}
        </span>
      </div>

      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
        {counts.total > 0 ? (
          <div className="flex h-full">
            <div
              className="h-full bg-success"
              style={{ width: `${(counts.approved / counts.total) * 100}%` }}
            />
            <div
              className="h-full bg-destructive"
              style={{ width: `${(counts.rejected / counts.total) * 100}%` }}
            />
            <div
              className="h-full bg-primary"
              style={{ width: `${(counts.inThread / counts.total) * 100}%` }}
            />
          </div>
        ) : null}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium",
            statusTone
          )}
        >
          {statusLabel}
        </span>
        <span className="text-[10px] text-muted-foreground">
          {reviewedPct}% reviewed
        </span>
      </div>
    </div>
  );
}

function SummaryStat({
  n,
  label,
  tone,
}: {
  n: number;
  label: string;
  tone: string;
}) {
  return (
    <span className={cn("font-medium", tone)}>
      <span className="font-mono tabular-nums">{n}</span>{" "}
      <span className="font-normal opacity-80">{label}</span>
    </span>
  );
}
