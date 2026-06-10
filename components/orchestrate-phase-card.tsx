"use client";

import {
  AlertTriangle,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  DollarSign,
  MessageSquare,
  Users as UsersIcon,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { InlineFeedbackThread } from "@/components/inline-feedback-thread";
import {
  OrchestratePhaseFlow,
  PhaseFlowLegend,
} from "@/components/orchestrate-phase-flow";
import { PersonnelChip } from "@/components/recommendation-card";
import { TraceChip, type TraceTarget } from "@/components/trace-chip";
import type { ApprovalState } from "@/lib/approval";
import {
  useFeedbackThreadActions,
  useThread,
  type ThreadSeed,
} from "@/lib/feedback-threads-store";
import type {
  OrchestrateAgent,
  OrchestratePhase,
} from "@/lib/recommendations";
import { cn } from "@/lib/utils";

export interface PhaseAgentInfo {
  agent: OrchestrateAgent;
  /** True when this phase is the first one the agent appears in. */
  isPrimary: boolean;
  /** Set when this is *not* primary — label of the phase where review lives. */
  primaryPhaseLabel?: string;
  /** Live approval state from the threads store. */
  state: ApprovalState;
  threadSeed: ThreadSeed;
  /** Sub-agents bundled inside this one (workflows / teams only). Each carries
   *  its own live state and thread seed so it can be individually reviewed,
   *  but approving the parent cascades approval to each one. */
  contained?: PhaseAgentInfo[];
}

export interface PhaseTaskInfo {
  /** Live approval state from the threads store, keyed by task id. */
  state: ApprovalState;
}

export function OrchestratePhaseCard({
  phase,
  agents,
  agentById,
  taskStateById,
  traceTargets,
  threadSeed,
  getTaskSeed,
  expanded,
  onExpandedChange,
  onApproved,
  onJumpToAgent,
}: {
  phase: OrchestratePhase;
  /** Agents to render in the chip row above the task flow, in display order. */
  agents: PhaseAgentInfo[];
  /** All agents keyed by id, used by the task flow for task→agent lookup. */
  agentById: Record<string, OrchestrateAgent>;
  /** Live task state keyed by task id, for roll-up computation. */
  taskStateById: Map<string, ApprovalState>;
  traceTargets: TraceTarget[];
  threadSeed: ThreadSeed;
  /** Builds the per-task thread seed; passed through to the task flow. */
  getTaskSeed: (taskId: string) => ThreadSeed;
  expanded: boolean;
  onExpandedChange: (next: boolean) => void;
  /** Called once after the phase transitions to "approved". */
  onApproved?: () => void;
  /** Called when a read-only agent chip is clicked. */
  onJumpToAgent?: (agentId: string) => void;
}) {
  const thread = useThread(threadSeed, phase.approval);
  const state = thread.state;

  const pendingAgentsCount = agents.filter(
    (a) => a.isPrimary && a.state === "pending"
  ).length;
  const rejectedAgentsCount = agents.filter(
    (a) => a.isPrimary && a.state === "rejected"
  ).length;
  const totalPrimaryAgents = agents.filter((a) => a.isPrimary).length;
  const reviewedPrimaryAgents = agents.filter(
    (a) =>
      a.isPrimary &&
      (a.state === "approved" ||
        a.state === "rejected" ||
        a.state === "in_thread")
  ).length;

  // Per-phase task roll-up.
  const taskStates = phase.tasks.map(
    (t) => taskStateById.get(t.id) ?? t.approval ?? "pending"
  );
  const totalTasks = phase.tasks.length;
  const reviewedTasks = taskStates.filter(
    (s) => s === "approved" || s === "rejected" || s === "in_thread"
  ).length;
  const pendingTasksCount = taskStates.filter((s) => s === "pending").length;
  const rejectedTasksCount = taskStates.filter((s) => s === "rejected").length;

  const rollupRows: RollupRow[] = [
    {
      id: "phase",
      label: "Phase",
      total: 1,
      reviewed: state === "pending" ? 0 : 1,
      approved: state === "approved" ? 1 : 0,
      rejected: state === "rejected" ? 1 : 0,
      inThread: state === "in_thread" ? 1 : 0,
    },
    {
      id: "tasks",
      label: "Tasks",
      total: totalTasks,
      reviewed: reviewedTasks,
      approved: taskStates.filter((s) => s === "approved").length,
      rejected: rejectedTasksCount,
      inThread: taskStates.filter((s) => s === "in_thread").length,
    },
    {
      id: "agents",
      label: "Agents",
      total: totalPrimaryAgents,
      reviewed: reviewedPrimaryAgents,
      approved: agents.filter((a) => a.isPrimary && a.state === "approved")
        .length,
      rejected: agents.filter((a) => a.isPrimary && a.state === "rejected")
        .length,
      inThread: agents.filter((a) => a.isPrimary && a.state === "in_thread")
        .length,
    },
  ];
  const rollupTotal = rollupRows.reduce((s, r) => s + r.total, 0);
  const rollupReviewed = rollupRows.reduce((s, r) => s + r.reviewed, 0);
  const rollupPct =
    rollupTotal === 0 ? 0 : Math.round((rollupReviewed / rollupTotal) * 100);

  const status: PhaseStatus = derivePhaseStatus({
    phaseState: state,
    reviewedPrimaryAgents,
    totalPrimaryAgents,
  });

  function approve() {
    thread.setState("approved");
    // Fire-and-forget — the parent listens via useAllLiveThreads anyway.
    onApproved?.();
  }
  function reject() {
    thread.setState("rejected");
  }
  function feedback() {
    thread.toggle();
  }

  return (
    <article
      id={`thread-${threadSeed.itemId}`}
      data-approval={state}
      className={cn(
        "scroll-mt-32 rounded-xl border bg-card transition-colors",
        state === "approved"
          ? "border-success/30"
          : state === "rejected"
          ? "border-destructive/30"
          : state === "in_thread"
          ? "border-primary/30"
          : "border-card-border"
      )}
    >
      <PhaseHeader
        phase={phase}
        status={status}
        expanded={expanded}
        onToggle={() => onExpandedChange(!expanded)}
        totalPrimaryAgents={totalPrimaryAgents}
      />

      {expanded ? (
        <div className="flex flex-col gap-4 px-5 pb-5 pt-1">
          <PhaseRollup
            rows={rollupRows}
            total={rollupTotal}
            reviewed={rollupReviewed}
            pct={rollupPct}
          />

          {phase.description ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {phase.description}
            </p>
          ) : null}

          {traceTargets.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {traceTargets.map((t, i) => (
                <TraceChip key={i} target={t} />
              ))}
            </div>
          ) : null}

          {agents.length > 0 ? (
            <AgentChipRow agents={agents} onJumpToAgent={onJumpToAgent} />
          ) : null}

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Task flow
              </span>
              <PhaseFlowLegend />
            </div>
            <OrchestratePhaseFlow
              tasks={phase.tasks}
              agentById={agentById}
              getTaskSeed={(t) => getTaskSeed(t.id)}
            />
          </div>

          {phase.personnel.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Personnel
              </span>
              <div className="flex flex-wrap gap-1.5">
                {phase.personnel.map((p) => (
                  <PersonnelChip key={p} label={p} />
                ))}
              </div>
            </div>
          ) : null}

          <PhaseActionBar
            state={state}
            pendingAgents={pendingAgentsCount}
            rejectedAgents={rejectedAgentsCount}
            pendingTasks={pendingTasksCount}
            rejectedTasks={rejectedTasksCount}
            threadOpen={thread.isOpen}
            onApprove={approve}
            onReject={reject}
            onFeedback={feedback}
          />

          {thread.isOpen ? (
            <InlineFeedbackThread
              seed={threadSeed}
              fallbackApproval={phase.approval}
            />
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

/* ---------- subcomponents ---------- */

type PhaseStatus =
  | "approved"
  | "rejected"
  | "in_feedback"
  | "agents_done_phase_pending"
  | "needs_review";

function derivePhaseStatus({
  phaseState,
  reviewedPrimaryAgents,
  totalPrimaryAgents,
}: {
  phaseState: ApprovalState;
  reviewedPrimaryAgents: number;
  totalPrimaryAgents: number;
}): PhaseStatus {
  if (phaseState === "approved") return "approved";
  if (phaseState === "rejected") return "rejected";
  if (phaseState === "in_thread") return "in_feedback";
  if (
    totalPrimaryAgents > 0 &&
    reviewedPrimaryAgents === totalPrimaryAgents
  ) {
    return "agents_done_phase_pending";
  }
  return "needs_review";
}

const STATUS_META: Record<
  PhaseStatus,
  { label: string; tone: string; Icon: LucideIcon }
> = {
  needs_review: {
    label: "Needs your review",
    tone: "bg-warning/15 text-warning",
    Icon: AlertTriangle,
  },
  agents_done_phase_pending: {
    label: "Agents reviewed · phase pending",
    tone: "bg-primary/15 text-primary",
    Icon: Check,
  },
  in_feedback: {
    label: "In feedback",
    tone: "bg-primary/15 text-primary",
    Icon: MessageSquare,
  },
  approved: {
    label: "Approved",
    tone: "bg-success/15 text-success",
    Icon: Check,
  },
  rejected: {
    label: "Rejected",
    tone: "bg-destructive/15 text-destructive",
    Icon: X,
  },
};

function PhaseHeader({
  phase,
  status,
  expanded,
  onToggle,
  totalPrimaryAgents,
}: {
  phase: OrchestratePhase;
  status: PhaseStatus;
  expanded: boolean;
  onToggle: () => void;
  totalPrimaryAgents: number;
}) {
  const meta = STATUS_META[status];
  const StatusIcon = meta.Icon;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      className="flex w-full items-center justify-between gap-3 rounded-xl px-5 py-4 text-left transition-colors hover:bg-accent/30"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-primary/10 text-base font-semibold text-primary">
          {phase.number}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="truncate text-sm font-semibold">{phase.title}</h3>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" />
              {phase.weeks} weeks
            </span>
            <span className="inline-flex items-center gap-1 font-mono">
              <DollarSign className="size-3" />
              {formatK(phase.oneTimeCostUSD)}
            </span>
            <RiskChip risk={phase.risk} />
            <span>
              {phase.tasks.length} {phase.tasks.length === 1 ? "task" : "tasks"}
            </span>
            <span>
              {totalPrimaryAgents}{" "}
              {totalPrimaryAgents === 1 ? "agent" : "agents"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
            meta.tone
          )}
        >
          <StatusIcon className="size-3" />
          {meta.label}
        </span>
        {expanded ? (
          <ChevronDown className="size-4 text-muted-foreground" />
        ) : (
          <ChevronRight className="size-4 text-muted-foreground" />
        )}
      </div>
    </button>
  );
}

function RiskChip({ risk }: { risk: "low" | "medium" | "high" }) {
  const tone =
    risk === "low"
      ? "bg-success/15 text-success"
      : risk === "medium"
      ? "bg-warning/15 text-warning"
      : "bg-destructive/15 text-destructive";
  const label =
    risk === "low" ? "Low risk" : risk === "medium" ? "Medium risk" : "High risk";
  return (
    <span className={cn("rounded-full px-1.5 text-[10px] font-medium", tone)}>
      {label}
    </span>
  );
}

function AgentChipRow({
  agents,
  onJumpToAgent,
}: {
  agents: PhaseAgentInfo[];
  onJumpToAgent?: (agentId: string) => void;
}) {
  const toReview = agents.filter((a) => a.isPrimary).length;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        Agents{toReview > 0 ? ` (${toReview} to review)` : ""}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {agents.map((a) => (
          <AgentChip
            key={a.agent.id}
            info={a}
            onJumpToAgent={onJumpToAgent}
          />
        ))}
      </div>
    </div>
  );
}

function AgentChip({
  info,
  onJumpToAgent,
}: {
  info: PhaseAgentInfo;
  onJumpToAgent?: (agentId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const Icon =
    info.agent.kind === "workflow"
      ? Workflow
      : info.agent.kind === "team"
      ? UsersIcon
      : Bot;

  if (!info.isPrimary) {
    return (
      <button
        type="button"
        onClick={() => onJumpToAgent?.(info.agent.id)}
        className="group inline-flex items-center gap-1.5 rounded-full border border-dashed border-border bg-background/30 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-card-border hover:bg-accent/30 hover:text-foreground"
      >
        <Icon className="size-3" />
        <span>{info.agent.name}</span>
        <span className="text-[10px] opacity-80">
          · {info.primaryPhaseLabel}
        </span>
      </button>
    );
  }

  const stateClasses =
    info.state === "approved"
      ? "border-success/40 bg-success/10 text-success"
      : info.state === "rejected"
      ? "border-destructive/40 bg-destructive/10 text-destructive line-through decoration-destructive/60"
      : info.state === "in_thread"
      ? "border-primary/40 bg-primary/10 text-primary"
      : "border-card-border bg-card/60 text-foreground";

  return (
    <PrimaryAgentChip
      info={info}
      Icon={Icon}
      open={open}
      onToggle={() => setOpen((v) => !v)}
      stateClasses={stateClasses}
    />
  );
}

function PrimaryAgentChip({
  info,
  Icon,
  open,
  onToggle,
  stateClasses,
}: {
  info: PhaseAgentInfo;
  Icon: LucideIcon;
  open: boolean;
  onToggle: () => void;
  stateClasses: string;
}) {
  const thread = useThread(info.threadSeed, info.agent.approval ?? "pending");
  const state = thread.state;
  const actions = useFeedbackThreadActions();

  const contained = info.contained ?? [];
  const hasContained = contained.length > 0;

  // When approving the parent workflow, cascade approval to every contained
  // agent. (Rejection does NOT cascade — rejecting a workflow means "rework",
  // it doesn't taint individual sub-agents.)
  function approveCascade() {
    thread.setState("approved");
    for (const c of contained) {
      actions.setState(c.agent.id, "approved");
    }
  }

  // Re-derive the visible state classes off the live state so the chip matches.
  const liveClasses =
    state === "approved"
      ? "border-success/40 bg-success/10 text-success"
      : state === "rejected"
      ? "border-destructive/40 bg-destructive/10 text-destructive line-through decoration-destructive/60"
      : state === "in_thread"
      ? "border-primary/40 bg-primary/10 text-primary"
      : "border-card-border bg-card/60 text-foreground";

  return (
    <div className="inline-flex flex-col items-stretch">
      <button
        type="button"
        onClick={onToggle}
        id={`agent-${info.agent.id}`}
        aria-expanded={open}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors scroll-mt-32",
          liveClasses
        )}
      >
        <Icon className="size-3" />
        <span>{info.agent.name}</span>
        {hasContained ? (
          <span className="rounded-full bg-current/10 px-1.5 text-[9px] font-medium opacity-80">
            {contained.length}
          </span>
        ) : null}
        {open ? (
          <ChevronDown className="size-3 opacity-70" />
        ) : (
          <ChevronRight className="size-3 opacity-70" />
        )}
      </button>

      {open ? (
        <div className="mt-1.5 flex w-full max-w-md flex-col gap-2 rounded-md border border-card-border bg-background/40 p-3">
          <p className="text-[11px] leading-snug text-muted-foreground">
            {info.agent.description}
          </p>

          {hasContained ? (
            <div className="flex flex-col gap-1.5 border-t border-border pt-2">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Contains {contained.length} sub-agent
                {contained.length === 1 ? "" : "s"} · approving the workflow
                approves all
              </span>
              <ul className="flex flex-col gap-1">
                {contained.map((sub) => (
                  <ContainedAgentRow key={sub.agent.id} info={sub} />
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Approval
            </span>
            <CompactTriplet
              state={state}
              onApprove={approveCascade}
              onReject={() => thread.setState("rejected")}
              onFeedback={() => thread.toggle()}
              threadOpen={thread.isOpen}
            />
          </div>
          {thread.isOpen ? (
            <InlineFeedbackThread
              seed={info.threadSeed}
              fallbackApproval={info.agent.approval ?? "pending"}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function ContainedAgentRow({ info }: { info: PhaseAgentInfo }) {
  const thread = useThread(info.threadSeed, info.agent.approval ?? "pending");
  const state = thread.state;
  const Icon =
    info.agent.kind === "workflow"
      ? Workflow
      : info.agent.kind === "team"
      ? UsersIcon
      : Bot;

  const rowClasses =
    state === "approved"
      ? "border-success/30 bg-success/5"
      : state === "rejected"
      ? "border-destructive/30 bg-destructive/5 opacity-80"
      : state === "in_thread"
      ? "border-primary/30 bg-primary/5"
      : "border-card-border";

  return (
    <li
      className={cn(
        "flex items-center justify-between gap-2 rounded-md border px-2 py-1.5",
        rowClasses
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        <Icon className="size-3 shrink-0 text-success" />
        <span className="truncate text-[11px] text-foreground/90">
          {info.agent.name}
        </span>
      </div>
      <CompactTriplet
        state={state}
        onApprove={() => thread.setState("approved")}
        onReject={() => thread.setState("rejected")}
        onFeedback={() => thread.toggle()}
        threadOpen={thread.isOpen}
      />
    </li>
  );
}

function CompactTriplet({
  state,
  onApprove,
  onReject,
  onFeedback,
  threadOpen,
}: {
  state: ApprovalState;
  onApprove: () => void;
  onReject: () => void;
  onFeedback: () => void;
  threadOpen: boolean;
}) {
  return (
    <div className="flex items-center gap-1">
      <CompactBtn
        Icon={Check}
        label="Approve"
        active={state === "approved"}
        tone="success"
        onClick={onApprove}
      />
      <CompactBtn
        Icon={X}
        label="Reject"
        active={state === "rejected"}
        tone="destructive"
        onClick={onReject}
      />
      <CompactBtn
        Icon={MessageSquare}
        label={threadOpen ? "Close thread" : "Feedback"}
        active={threadOpen || state === "in_thread"}
        tone="primary"
        onClick={onFeedback}
      />
    </div>
  );
}

function CompactBtn({
  Icon,
  label,
  active,
  tone,
  onClick,
}: {
  Icon: LucideIcon;
  label: string;
  active: boolean;
  tone: "success" | "destructive" | "primary";
  onClick: () => void;
}) {
  const styles =
    tone === "success"
      ? active
        ? "bg-success/15 text-success border-success/40"
        : "text-muted-foreground hover:text-success hover:bg-success/10"
      : tone === "destructive"
      ? active
        ? "bg-destructive/15 text-destructive border-destructive/40"
        : "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
      : active
      ? "bg-primary/15 text-primary border-primary/40"
      : "text-muted-foreground hover:text-primary hover:bg-primary/10";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-6 items-center justify-center rounded-md border border-transparent transition-colors",
        styles
      )}
    >
      <Icon className="size-3" />
    </button>
  );
}

function PhaseActionBar({
  state,
  pendingAgents,
  rejectedAgents,
  pendingTasks,
  rejectedTasks,
  threadOpen,
  onApprove,
  onReject,
  onFeedback,
}: {
  state: ApprovalState;
  pendingAgents: number;
  rejectedAgents: number;
  pendingTasks: number;
  rejectedTasks: number;
  threadOpen: boolean;
  onApprove: () => void;
  onReject: () => void;
  onFeedback: () => void;
}) {
  const warningParts: string[] = [];
  if (pendingTasks > 0)
    warningParts.push(
      `${pendingTasks} task${pendingTasks === 1 ? "" : "s"} still pending`
    );
  if (pendingAgents > 0)
    warningParts.push(
      `${pendingAgents} agent${pendingAgents === 1 ? "" : "s"} still pending`
    );
  if (rejectedTasks > 0)
    warningParts.push(
      `${rejectedTasks} task${rejectedTasks === 1 ? "" : "s"} rejected`
    );
  if (rejectedAgents > 0)
    warningParts.push(
      `${rejectedAgents} agent${rejectedAgents === 1 ? "" : "s"} rejected`
    );
  const showWarning = state !== "approved" && warningParts.length > 0;

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      {showWarning ? (
        <div className="flex items-center gap-1.5 text-[11px] text-warning">
          <AlertTriangle className="size-3" />
          <span>{warningParts.join(" · ")}</span>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onFeedback}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors",
            threadOpen || state === "in_thread"
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-card-border bg-card/40 text-muted-foreground hover:text-foreground"
          )}
        >
          <MessageSquare className="size-3" />
          {threadOpen ? "Close thread" : "Feedback"}
        </button>
        <button
          type="button"
          onClick={onReject}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors",
            state === "rejected"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-card-border bg-card/40 text-muted-foreground hover:text-destructive"
          )}
        >
          <X className="size-3" />
          Reject Phase
        </button>
        <button
          type="button"
          onClick={onApprove}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors",
            state === "approved"
              ? "bg-success/15 text-success"
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          <Check className="size-3" />
          {state === "approved" ? "Approved" : "Approve Phase"}
        </button>
      </div>
    </div>
  );
}

function formatK(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
  return `$${n.toLocaleString()}`;
}

interface RollupRow {
  id: string;
  label: string;
  total: number;
  reviewed: number;
  approved: number;
  rejected: number;
  inThread: number;
}

function PhaseRollup({
  rows,
  total,
  reviewed,
  pct,
}: {
  rows: RollupRow[];
  total: number;
  reviewed: number;
  pct: number;
}) {
  return (
    <div className="rounded-lg border border-card-border bg-background/30 p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          Phase progress
        </span>
        <span className="font-mono text-xs font-semibold tabular-nums">
          {reviewed} / {total}
          <span className="ml-1 text-[10px] font-normal text-muted-foreground">
            ({pct}%)
          </span>
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {rows.map((r) => (
          <RollupCell key={r.id} row={r} />
        ))}
      </div>
    </div>
  );
}

function RollupCell({ row }: { row: RollupRow }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-1">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
          {row.label}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {row.reviewed}/{row.total}
        </span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
        {row.total > 0 ? (
          <div className="flex h-full">
            <div
              className="h-full bg-success"
              style={{ width: `${(row.approved / row.total) * 100}%` }}
            />
            <div
              className="h-full bg-destructive"
              style={{ width: `${(row.rejected / row.total) * 100}%` }}
            />
            <div
              className="h-full bg-primary"
              style={{ width: `${(row.inThread / row.total) * 100}%` }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
