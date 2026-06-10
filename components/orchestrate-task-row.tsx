"use client";

import {
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  MessageSquare,
  Plug,
  Settings2,
  Users as UsersIcon,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import { useId, useState } from "react";

import { InlineFeedbackThread } from "@/components/inline-feedback-thread";
import type { ApprovalState } from "@/lib/approval";
import {
  useThread,
  type ThreadSeed,
} from "@/lib/feedback-threads-store";
import type {
  OrchestrateAgent,
  OrchestrateTask,
} from "@/lib/recommendations";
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

export function OrchestrateTaskRow({
  task,
  agent,
  threadSeed,
}: {
  task: OrchestrateTask;
  agent?: OrchestrateAgent;
  /** When provided, the row renders the inline approval triplet wired to the
   *  feedback-threads store. Required for task-level approval. */
  threadSeed?: ThreadSeed;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const hasDetail =
    !!task.description || !!task.integrations?.length || !!task.config;

  const thread = useThread(threadSeed ?? FALLBACK_SEED, task.approval ?? "pending");
  const state = threadSeed ? thread.state : "pending";
  const threadOpen = threadSeed ? thread.isOpen : false;

  return (
    <li
      id={threadSeed ? `thread-${threadSeed.itemId}` : undefined}
      className={cn(
        "rounded-md border bg-background/30 transition-colors",
        state === "approved"
          ? "border-success/30"
          : state === "rejected"
          ? "border-destructive/30 opacity-70"
          : state === "in_thread"
          ? "border-primary/30"
          : open
          ? "border-primary/40"
          : "border-border"
      )}
    >
      <div className="flex items-center justify-between gap-2 px-2 py-1.5">
        <button
          type="button"
          onClick={hasDetail ? () => setOpen((v) => !v) : undefined}
          aria-expanded={hasDetail ? open : undefined}
          aria-controls={hasDetail ? panelId : undefined}
          disabled={!hasDetail}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs",
            hasDetail
              ? "cursor-pointer hover:text-foreground"
              : "cursor-default"
          )}
        >
          {task.automated ? (
            <Bot className="size-3 shrink-0 text-success" />
          ) : (
            <UsersIcon className="size-3 shrink-0 text-muted-foreground" />
          )}
          <span className="truncate text-foreground/90">{task.title}</span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {agent ? (
            <span className="hidden text-[10px] text-muted-foreground sm:inline">
              {agent.name}
            </span>
          ) : null}
          {threadSeed ? (
            <CompactTriplet
              state={state}
              threadOpen={threadOpen}
              onApprove={() => thread.setState("approved")}
              onReject={() => thread.setState("rejected")}
              onFeedback={() => thread.toggle()}
            />
          ) : null}
          {hasDetail ? (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Collapse details" : "Expand details"}
              className="inline-flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent/30 hover:text-foreground"
            >
              {open ? (
                <ChevronDown className="size-3" />
              ) : (
                <ChevronRight className="size-3" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {open && hasDetail ? (
        <div
          id={panelId}
          className="flex flex-col gap-3 border-t border-border px-3 py-3"
        >
          {task.description ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              {task.description}
            </p>
          ) : null}

          {agent ? <AgentSummary agent={agent} /> : null}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {task.integrations?.length ? (
              <DetailColumn
                Icon={Plug}
                label="Integrations"
                items={task.integrations.map((i) => ({ label: i }))}
              />
            ) : null}
            {task.config ? (
              <DetailColumn
                Icon={Settings2}
                label="Configuration"
                items={configToItems(task.config)}
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {threadSeed && thread.isOpen ? (
        <div className="border-t border-border px-3 py-3">
          <InlineFeedbackThread
            seed={threadSeed}
            fallbackApproval={task.approval ?? "pending"}
          />
        </div>
      ) : null}
    </li>
  );
}

const FALLBACK_SEED: ThreadSeed = {
  itemId: "_noop",
  anchor: "orchestrate.recommendation",
  summary: "",
  currentValue: "",
  proposedValue: "",
  section: "orchestrate",
  targetStep: "orchestrate",
  targetStepLabel: "",
  targetSection: "",
};

function CompactTriplet({
  state,
  threadOpen,
  onApprove,
  onReject,
  onFeedback,
}: {
  state: ApprovalState;
  threadOpen: boolean;
  onApprove: () => void;
  onReject: () => void;
  onFeedback: () => void;
}) {
  return (
    <div className="flex items-center gap-0.5">
      <CompactBtn
        Icon={Check}
        label="Approve task"
        active={state === "approved"}
        tone="success"
        onClick={onApprove}
      />
      <CompactBtn
        Icon={X}
        label="Reject task"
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
        "inline-flex size-5 items-center justify-center rounded-md border border-transparent transition-colors",
        styles
      )}
    >
      <Icon className="size-2.5" />
    </button>
  );
}

function AgentSummary({ agent }: { agent: OrchestrateAgent }) {
  const Icon = KIND_ICON[agent.kind];
  return (
    <div className="flex items-start gap-2 rounded-md border border-card-border bg-card/40 px-2.5 py-2">
      <Icon className="mt-0.5 size-3.5 shrink-0 text-success" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold">{agent.name}</span>
          <span className="rounded-sm bg-muted px-1 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
            {KIND_LABEL[agent.kind]}
          </span>
        </div>
        <p className="text-[11px] leading-snug text-muted-foreground">
          {agent.description}
        </p>
      </div>
    </div>
  );
}

function DetailColumn({
  Icon,
  label,
  items,
}: {
  Icon: LucideIcon;
  label: string;
  items: { label: string; value?: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <Icon className="size-3 text-muted-foreground" />
        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
      </div>
      <ul className="flex flex-col gap-1">
        {items.map((it, idx) => (
          <li
            key={idx}
            className="flex items-baseline gap-1.5 text-[11px] leading-snug"
          >
            {it.value !== undefined ? (
              <>
                <span className="font-medium text-foreground/90">
                  {it.label}:
                </span>
                <span className="text-muted-foreground">{it.value}</span>
              </>
            ) : (
              <span className="text-muted-foreground">{it.label}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function configToItems(
  cfg: NonNullable<OrchestrateTask["config"]>
): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  if (cfg.trigger) out.push({ label: "Trigger", value: cfg.trigger });
  if (cfg.retryPolicy) out.push({ label: "Retry", value: cfg.retryPolicy });
  if (cfg.timeout) out.push({ label: "Timeout", value: cfg.timeout });
  if (cfg.escalation) out.push({ label: "Escalation", value: cfg.escalation });
  return out;
}
