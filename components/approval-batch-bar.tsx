"use client";

import { Check, ListChecks, X } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ApprovalState } from "@/lib/approval";

export interface BatchCounts {
  total: number;
  approved: number;
  rejected: number;
  inThread: number;
  pending: number;
}

export function summarizeApprovalStates(states: ApprovalState[]): BatchCounts {
  const counts: BatchCounts = {
    total: states.length,
    approved: 0,
    rejected: 0,
    inThread: 0,
    pending: 0,
  };
  for (const s of states) {
    if (s === "approved") counts.approved += 1;
    else if (s === "rejected") counts.rejected += 1;
    else if (s === "in_thread") counts.inThread += 1;
    else counts.pending += 1;
  }
  return counts;
}

export function ApprovalBatchBar({
  counts,
  label = "items",
  onApproveAll,
  onRejectAll,
}: {
  counts: BatchCounts;
  label?: string;
  onApproveAll?: () => void;
  onRejectAll?: () => void;
}) {
  const allDecided = counts.pending + counts.inThread === 0;

  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-card-border bg-card px-4 py-3">
      <div className="flex items-center gap-3">
        <ListChecks className="size-4 text-muted-foreground" />
        <div className="flex flex-col">
          <span className="text-sm font-medium">
            {counts.approved} of {counts.total} approved
            <span className="ml-2 text-xs text-muted-foreground">
              ({Math.round((counts.approved / Math.max(1, counts.total)) * 100)}%)
            </span>
          </span>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            {counts.pending > 0 ? `${counts.pending} pending` : null}
            {counts.pending > 0 && counts.inThread > 0 ? " · " : null}
            {counts.inThread > 0 ? `${counts.inThread} in discussion` : null}
            {counts.rejected > 0
              ? `${counts.pending > 0 || counts.inThread > 0 ? " · " : ""}${counts.rejected} rejected`
              : null}
            {allDecided ? `All ${label} decided` : null}
          </span>
        </div>
      </div>

      <div className="h-2 flex-1 max-w-md overflow-hidden rounded-full bg-muted">
        {counts.total > 0 ? (
          <div className="flex h-full">
            <div
              className={cn("h-full bg-success")}
              style={{ width: `${(counts.approved / counts.total) * 100}%` }}
            />
            <div
              className={cn("h-full bg-destructive")}
              style={{ width: `${(counts.rejected / counts.total) * 100}%` }}
            />
            <div
              className={cn("h-full bg-primary")}
              style={{ width: `${(counts.inThread / counts.total) * 100}%` }}
            />
          </div>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onRejectAll}
          disabled={counts.pending === 0}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="size-3" />
          Reject all pending
        </button>
        <button
          type="button"
          onClick={onApproveAll}
          disabled={counts.pending === 0}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check className="size-3" />
          Approve all pending
        </button>
      </div>
    </div>
  );
}
