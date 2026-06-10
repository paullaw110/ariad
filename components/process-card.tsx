"use client";

import { Check, MessageSquare, Workflow, X } from "lucide-react";

import { FindingExpandedDetail } from "@/components/finding-expanded-detail";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Stakeholder } from "@/lib/collaboration";
import type { DiscoveryFinding } from "@/lib/discovery";
import { useFindingHistory } from "@/lib/use-finding-history";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

import type { Confirmation } from "./dimension-findings-list";

/** Compact Process-dimension row — expands its detail inline on click. */
export function ProcessCard({
  finding,
  stakeholders,
  dimensionId,
  dimensionLabel,
  status,
  onStatusChange,
  expanded,
  onToggle,
  autoOpenComments,
  onOpenComments,
}: {
  finding: DiscoveryFinding;
  stakeholders: Stakeholder[];
  dimensionId: DimensionId;
  dimensionLabel: string;
  status: Confirmation;
  onStatusChange: (next: Confirmation) => void;
  expanded: boolean;
  onToggle: () => void;
  autoOpenComments: boolean;
  onOpenComments: () => void;
}) {
  const history = useFindingHistory(finding.id);
  const contributors = stakeholders.filter((s) =>
    finding.contributorIds.includes(s.id)
  );
  const isConfirmed = status === "confirmed";
  const isRejected = status === "rejected";

  const stepCount = finding.processSteps?.length ?? 0;
  const issueCount = finding.processIssues?.length ?? 0;
  const metaParts = [
    finding.processThroughput,
    finding.processAvgDuration,
    stepCount > 0 ? `${stepCount} steps` : undefined,
  ].filter(Boolean) as string[];

  function onRowClick(e: React.MouseEvent<HTMLElement>) {
    const target = e.target as HTMLElement;
    if (target.closest("button, input, textarea, select, a, label")) return;
    if (expanded && !target.closest("[data-card-header]")) return;
    onToggle();
  }

  // Collapsed-only comment entry, placed between Reject and Approve to match
  // the product-wide Reject · Comment · Approve order.
  const commentButton = !expanded ? (
    <button
      type="button"
      onClick={onOpenComments}
      title="Comment, tag a teammate, or start a thread on this finding"
      aria-label="Comment on this finding"
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2.5 text-xs font-medium transition-colors hover:bg-accent hover:text-foreground",
        history.pendingCorrections > 0 ? "text-warning" : "text-muted-foreground"
      )}
    >
      <MessageSquare className="size-3.5" />
      {history.total > 0 ? (
        <span>
          {history.total}
          {history.pendingCorrections > 0 ? " · Pending" : ""}
        </span>
      ) : (
        <span>Comment</span>
      )}
      {history.total > 0 && contributors[0] ? (
        <Avatar size="sm" className="size-5">
          <AvatarFallback
            style={{ backgroundColor: `hsl(${contributors[0].avatarHue}, 35%, 30%)` }}
            className="text-foreground text-[9px]"
          >
            {contributors[0].name
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)}
          </AvatarFallback>
        </Avatar>
      ) : null}
    </button>
  ) : null;

  return (
    <article
      data-finding={finding.id}
      data-status={status}
      onClick={onRowClick}
      className={cn(
        "flex flex-col gap-3 rounded-lg border bg-card px-4 py-3 transition-colors",
        !expanded ? "cursor-pointer hover:border-primary/30" : null,
        expanded
          ? "border-primary/40"
          : isConfirmed
          ? "border-success/40"
          : isRejected
          ? "border-card-border opacity-60"
          : "border-card-border"
      )}
    >
      <div data-card-header className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-card-border bg-background/40 text-primary">
            <Workflow className="size-4" />
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-semibold leading-tight">
                {finding.title}
              </h3>
              {finding.category ? (
                <span className="text-xs text-muted-foreground">
                  {finding.category}
                </span>
              ) : null}
              {/* Status marker sits beside the info badge, never replacing it. */}
              {isConfirmed ? (
                <span
                  title="Approved"
                  className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-success/15 text-success"
                >
                  <Check className="size-2.5" />
                </span>
              ) : isRejected ? (
                <span
                  title="Rejected"
                  className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive"
                >
                  <X className="size-2.5" />
                </span>
              ) : null}
              {issueCount > 0 ? (
                <Badge
                  label={`${issueCount} ${issueCount === 1 ? "issue" : "issues"}`}
                  className="border-warning/40 bg-warning/10 text-warning"
                />
              ) : null}
            </div>
            {metaParts.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {metaParts.map((part, i) => (
                  <span key={i} className="flex items-center gap-2">
                    {i > 0 ? (
                      <span className="h-2.5 w-px bg-border" aria-hidden />
                    ) : null}
                    {part}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Verdict cluster — Reject · Comment · Approve. */}
          {isConfirmed || isRejected ? (
            <>
              {commentButton}
              <button
                type="button"
                onClick={() => onStatusChange("pending")}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                Undo
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onStatusChange("rejected")}
                className="inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-3.5" />
                Reject
              </button>
              {commentButton}
              <button
                type="button"
                onClick={() => onStatusChange("confirmed")}
                className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Check className="size-3.5" />
                Approve
              </button>
            </>
          )}
          {expanded ? (
            <button
              type="button"
              onClick={onToggle}
              aria-label="Close"
              title="Close"
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {expanded ? (
        <div className="-mx-4">
          <FindingExpandedDetail
            finding={finding}
            stakeholders={stakeholders}
            dimensionId={dimensionId}
            dimensionLabel={dimensionLabel}
            autoOpenComments={autoOpenComments}
          />
        </div>
      ) : null}
    </article>
  );
}

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium",
        className
      )}
    >
      {label}
    </span>
  );
}
