"use client";

import {
  Award,
  Check,
  MessageSquare,
  ThumbsDown,
  User,
  X,
} from "lucide-react";

import { FindingExpandedDetail } from "@/components/finding-expanded-detail";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Stakeholder } from "@/lib/collaboration";
import type {
  DiscoveryFinding,
  StakeholderSkillLevel,
  StakeholderStance,
} from "@/lib/discovery";
import { useFindingHistory } from "@/lib/use-finding-history";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

import type { Confirmation } from "./dimension-findings-list";

const SKILL_TONE: Record<StakeholderSkillLevel, string> = {
  None: "bg-destructive/15 text-destructive",
  Basic: "bg-warning/15 text-warning",
  Intermediate: "bg-accent text-accent-foreground",
  Advanced: "bg-success/15 text-success",
};

const STANCE_META: Record<
  StakeholderStance,
  {
    label: string;
    className: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  Champion: {
    label: "Champion",
    className: "bg-success/15 text-success",
    Icon: Award,
  },
  Cautious: {
    label: "Cautious",
    className: "bg-warning/15 text-warning",
    Icon: User,
  },
  Neutral: {
    label: "Neutral",
    className: "bg-accent text-accent-foreground",
    Icon: User,
  },
  Resistant: {
    label: "Resistant",
    className: "bg-destructive/15 text-destructive",
    Icon: ThumbsDown,
  },
};

export function StakeholderCard({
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

  const skill = finding.stakeholderSkill;
  const stance = finding.stakeholderStance;

  const initials = finding.title
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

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
      title="Comment, tag a teammate, or start a thread on this person"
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
      data-stakeholder={finding.title}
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
      {/* Title row — clicking it (or anywhere on a collapsed card) expands. */}
      <div
        data-card-header
        className="flex w-full items-start gap-2 text-left"
      >
        <Avatar className="size-8 shrink-0 rounded-full bg-muted">
          <AvatarFallback className="bg-muted text-sm font-normal text-muted-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-w-0 items-baseline gap-1">
            <span className="truncate text-sm font-medium text-foreground">
              {finding.title}
            </span>
            {finding.stakeholderRole ? (
              <span className="truncate text-xs text-muted-foreground">
                {finding.stakeholderRole}
              </span>
            ) : null}
          </div>
          {finding.stakeholderDepartment ? (
            <span className="truncate text-xs text-muted-foreground">
              {finding.stakeholderDepartment}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {skill ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                SKILL_TONE[skill]
              )}
              title="Cloud-readiness self-assessment"
            >
              Cloud: {skill}
            </span>
          ) : null}
          {/* Stance is the informational badge — keep it visible regardless
              of confirm state. Status shows as a distinct circular marker
              beside it rather than replacing it. */}
          {stance ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                STANCE_META[stance].className
              )}
            >
              {STANCE_META[stance].label}
            </span>
          ) : null}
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
        </div>
      </div>

      {/* Description preview — always visible, single line. Full text +
          owned systems live in the panel. */}
      {finding.description ? (
        <p className="line-clamp-1 text-xs leading-relaxed text-muted-foreground">
          {finding.description}
        </p>
      ) : null}

          <footer className="flex items-center justify-end gap-2">
            <div className="flex items-center gap-2">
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
          </footer>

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
