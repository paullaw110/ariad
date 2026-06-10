"use client";

import { Bot, Plug, User } from "lucide-react";

import { ApprovalTriplet } from "@/components/approval-triplet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ConfidenceMeter, confidenceFromPercent } from "@/components/confidence-meter";
import { InlineFeedbackThread } from "@/components/inline-feedback-thread";
import type { Stakeholder } from "@/lib/collaboration";
import {
  findingApproval,
  findingOrigin,
  type DiscoveryFinding,
  type FindingOrigin,
} from "@/lib/discovery";
import { useThread, type ThreadSeed } from "@/lib/feedback-threads-store";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const ORIGIN_STYLE: Record<
  FindingOrigin,
  { label: string; Icon: React.ComponentType<{ className?: string }>; className: string }
> = {
  connector: {
    label: "Connector",
    Icon: Plug,
    className: "bg-muted text-muted-foreground",
  },
  ai: {
    label: "AI",
    Icon: Bot,
    className: "bg-primary/15 text-primary",
  },
  "ai-corrected": {
    label: "AI · corrected",
    Icon: Bot,
    className: "bg-primary/15 text-primary",
  },
  human: {
    label: "Human",
    Icon: User,
    className: "bg-success/15 text-success",
  },
};

export function FindingCard({
  finding,
  stakeholders,
  confidencePct,
  dimensionId,
  dimensionLabel,
}: {
  finding: DiscoveryFinding;
  stakeholders: Stakeholder[];
  /** Confidence for this finding 0-100. Approved = 100, pending = 50, rejected/in_thread = 25. */
  confidencePct?: number;
  /** Optional dimension context — wires the thread to the right discovery section. */
  dimensionId?: DimensionId;
  dimensionLabel?: string;
}) {
  const fallback = findingApproval(finding);
  const seed: ThreadSeed = {
    itemId: finding.id,
    anchor: "discovery.finding",
    summary: finding.title,
    currentValue: finding.description,
    proposedValue: finding.description,
    section: dimensionId ? `discovery.${dimensionId}` : "discovery",
    targetStep: "discovery",
    targetStepLabel: dimensionLabel
      ? `Discovery → ${dimensionLabel}`
      : "Discovery",
    targetSection: finding.title,
  };
  const thread = useThread(seed, fallback);
  const state = thread.state;
  const origin = findingOrigin(finding);
  const originConf = ORIGIN_STYLE[origin];
  const OriginIcon = originConf.Icon;
  const contributors = stakeholders.filter((s) =>
    finding.contributorIds.includes(s.id)
  );

  const derivedPct =
    confidencePct ??
    (state === "approved" ? 95 : state === "rejected" ? 20 : state === "in_thread" ? 50 : 60);
  const confLevel = confidenceFromPercent(derivedPct);

  return (
    <article
      id={`thread-${finding.id}`}
      data-finding={finding.id}
      data-thread-id={finding.id}
      data-approval={state}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors scroll-mt-32",
        state === "approved"
          ? "border-success/30"
          : state === "rejected"
          ? "border-destructive/30 opacity-60"
          : state === "in_thread"
          ? "border-primary/30"
          : "border-card-border"
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
              originConf.className
            )}
          >
            <OriginIcon className="size-3" />
            {originConf.label}
          </span>
          <ConfidenceMeter level={confLevel} />
          <span className="text-[10px] text-muted-foreground">
            Updated {finding.updatedRelative}
          </span>
        </div>
        {contributors.length > 0 ? (
          <div className="flex items-center gap-1">
            {contributors.map((c) => (
              <Avatar key={c.id} size="sm" className="size-5">
                <AvatarFallback
                  style={{ backgroundColor: `hsl(${c.avatarHue}, 35%, 30%)` }}
                  className="text-foreground text-[9px]"
                >
                  {c.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)}
                </AvatarFallback>
              </Avatar>
            ))}
          </div>
        ) : null}
      </header>

      <h3 className="text-sm font-semibold">{finding.title}</h3>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {finding.description}
      </p>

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
        <InlineFeedbackThread seed={seed} fallbackApproval={fallback} />
      ) : null}
    </article>
  );
}
