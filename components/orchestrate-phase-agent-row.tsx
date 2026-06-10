"use client";

import { Bot, Check, MessageSquare, Users as UsersIcon, Workflow, X, type LucideIcon } from "lucide-react";

import { useThread, type ThreadSeed } from "@/lib/feedback-threads-store";
import { InlineFeedbackThread } from "@/components/inline-feedback-thread";
import type { ApprovalState } from "@/lib/approval";
import type { OrchestrateAgent } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<OrchestrateAgent["kind"], string> = {
  agent: "Agent",
  workflow: "Workflow",
  team: "Team",
};

const KIND_ICON: Record<OrchestrateAgent["kind"], LucideIcon> = {
  agent: Bot,
  workflow: Workflow,
  team: UsersIcon,
};

const KIND_ACCENT: Record<OrchestrateAgent["kind"], string> = {
  agent: "text-success",
  workflow: "text-primary",
  team: "text-warning",
};

/**
 * Renders an agent inline inside a phase card.
 *
 * - If this phase is the agent's *first* appearance across all phases, the row is
 *   the primary review surface: it shows the approval triplet and the inline
 *   feedback thread.
 * - For subsequent appearances, the row is a read-only chip linking back to the
 *   phase where the agent is reviewed, with the current state badge.
 */
export function OrchestratePhaseAgentRow({
  agent,
  isPrimary,
  primaryPhaseLabel,
  threadSeed,
  onJumpToPrimary,
}: {
  agent: OrchestrateAgent;
  /** True when this row is the canonical place to approve/reject this agent. */
  isPrimary: boolean;
  /** Set when this row is *not* primary — the phase where review lives. */
  primaryPhaseLabel?: string;
  /** Seed used for the threaded feedback. Only used when isPrimary is true. */
  threadSeed?: ThreadSeed;
  onJumpToPrimary?: () => void;
}) {
  const Icon = KIND_ICON[agent.kind];

  if (!isPrimary) {
    return (
      <ReadOnlyAgentRow
        agent={agent}
        Icon={Icon}
        primaryPhaseLabel={primaryPhaseLabel}
        onJumpToPrimary={onJumpToPrimary}
      />
    );
  }

  return (
    <PrimaryAgentRow
      agent={agent}
      Icon={Icon}
      threadSeed={threadSeed!}
    />
  );
}

function PrimaryAgentRow({
  agent,
  Icon,
  threadSeed,
}: {
  agent: OrchestrateAgent;
  Icon: LucideIcon;
  threadSeed: ThreadSeed;
}) {
  const thread = useThread(threadSeed, agent.approval ?? "pending");
  const state = thread.state;

  return (
    <div
      id={`agent-${agent.id}`}
      className={cn(
        "flex flex-col gap-1.5 rounded-md border bg-background/30 px-2 py-1.5 scroll-mt-32 transition-colors",
        state === "approved"
          ? "border-success/30"
          : state === "rejected"
          ? "border-destructive/30 opacity-70"
          : state === "in_thread"
          ? "border-primary/30"
          : "border-border"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Icon className={cn("size-3 shrink-0", KIND_ACCENT[agent.kind])} />
          <span className="truncate text-xs text-foreground/90">
            {agent.name}
          </span>
          <span className="shrink-0 rounded-sm bg-muted px-1 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
            {KIND_LABEL[agent.kind]}
          </span>
        </div>
        <CompactTriplet
          state={state}
          isOpen={thread.isOpen}
          onApprove={() => thread.setState("approved")}
          onReject={() => thread.setState("rejected")}
          onFeedback={() => thread.toggle()}
        />
      </div>

      {thread.isOpen ? (
        <InlineFeedbackThread
          seed={threadSeed}
          fallbackApproval={agent.approval ?? "pending"}
        />
      ) : null}
    </div>
  );
}

function ReadOnlyAgentRow({
  agent,
  Icon,
  primaryPhaseLabel,
  onJumpToPrimary,
}: {
  agent: OrchestrateAgent;
  Icon: LucideIcon;
  primaryPhaseLabel?: string;
  onJumpToPrimary?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onJumpToPrimary}
      className="group flex items-center justify-between gap-2 rounded-md border border-dashed border-border bg-background/20 px-2 py-1.5 text-left transition-colors hover:border-card-border hover:bg-accent/30"
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <Icon className={cn("size-3 shrink-0", KIND_ACCENT[agent.kind])} />
        <span className="truncate text-xs text-muted-foreground group-hover:text-foreground">
          {agent.name}
        </span>
      </div>
      {primaryPhaseLabel ? (
        <span className="shrink-0 text-[10px] text-muted-foreground/80">
          Reviewed in {primaryPhaseLabel}
        </span>
      ) : null}
    </button>
  );
}

function CompactTriplet({
  state,
  isOpen,
  onApprove,
  onReject,
  onFeedback,
}: {
  state: ApprovalState;
  isOpen: boolean;
  onApprove: () => void;
  onReject: () => void;
  onFeedback: () => void;
}) {
  const decided = state === "approved" || state === "rejected";
  return (
    <div className="flex shrink-0 items-center gap-0.5">
      <CompactButton
        active={state === "approved"}
        Icon={Check}
        label="Approve"
        tone="success"
        onClick={onApprove}
      />
      <CompactButton
        active={state === "rejected"}
        Icon={X}
        label="Reject"
        tone="destructive"
        onClick={onReject}
      />
      <CompactButton
        active={isOpen || state === "in_thread"}
        Icon={MessageSquare}
        label={isOpen ? "Close thread" : "Feedback"}
        tone="primary"
        onClick={onFeedback}
      />
      {decided ? (
        <span
          className={cn(
            "ml-1 hidden rounded-sm px-1 text-[9px] font-medium uppercase tracking-wide sm:inline",
            state === "approved"
              ? "bg-success/15 text-success"
              : "bg-destructive/15 text-destructive"
          )}
        >
          {state}
        </span>
      ) : null}
    </div>
  );
}

const TONE_STYLES: Record<string, { active: string; idle: string }> = {
  success: {
    active: "bg-success/15 text-success border-success/40",
    idle: "text-muted-foreground hover:text-success hover:bg-success/10",
  },
  destructive: {
    active: "bg-destructive/15 text-destructive border-destructive/40",
    idle: "text-muted-foreground hover:text-destructive hover:bg-destructive/10",
  },
  primary: {
    active: "bg-primary/15 text-primary border-primary/40",
    idle: "text-muted-foreground hover:text-primary hover:bg-primary/10",
  },
};

function CompactButton({
  active,
  Icon,
  label,
  tone,
  onClick,
}: {
  active: boolean;
  Icon: LucideIcon;
  label: string;
  tone: "success" | "destructive" | "primary";
  onClick: () => void;
}) {
  const s = TONE_STYLES[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-6 items-center justify-center rounded-md border border-transparent transition-colors",
        active ? s.active : s.idle
      )}
    >
      <Icon className="size-3" />
    </button>
  );
}
