import { Check, CircleAlert, Lock, MessageSquare } from "lucide-react";

import type { SectionStatus } from "@/lib/section-state";
import { cn } from "@/lib/utils";

export function ApprovalCard({
  status,
  sectionLabel,
  nextSectionLabel,
}: {
  status: SectionStatus;
  sectionLabel: string;
  nextSectionLabel?: string;
}) {
  if (status.state === "ready" || status.state === "approved") return null;

  if (status.state === "needs_you") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
          <CircleAlert className="size-4" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm font-semibold">
            {status.count} item{status.count === 1 ? "" : "s"} need your input
          </p>
          <p className="text-xs text-muted-foreground">
            Resolve open findings to move {sectionLabel} toward approval. You
            can keep editing without affecting downstream sections until the
            ball is in an approver&apos;s court.
          </p>
        </div>
      </div>
    );
  }

  if (status.state === "ready_for_approval") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Check className="size-4" />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div>
            <p className="text-sm font-semibold">
              {sectionLabel} is ready for approval
            </p>
            <p className="text-xs text-muted-foreground">
              All findings are confirmed. Approving will generate
              {nextSectionLabel ? ` ${nextSectionLabel}` : " downstream"} recommendations.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Check className="size-3.5" />
              Approve &amp; generate{nextSectionLabel ? ` ${nextSectionLabel}` : ""}
            </button>
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <MessageSquare className="size-3.5" />
              Request changes
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status.state === "in_review") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-card-border bg-card p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Lock className="size-4" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm font-semibold">{sectionLabel} is in review</p>
          <p className="text-xs text-muted-foreground">
            Waiting on an approver. You can still browse and comment, but the
            content is locked from edits.
          </p>
        </div>
      </div>
    );
  }

  if (status.state === "awaiting_upstream") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-card-border bg-card p-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Lock className="size-4" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-sm font-semibold">
            {sectionLabel} is waiting on upstream approval
          </p>
          <p className="text-xs text-muted-foreground">
            This is a draft preview. Recommendations regenerate once Discovery
            is approved.
          </p>
        </div>
      </div>
    );
  }

  return null;
}
