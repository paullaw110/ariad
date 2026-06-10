"use client";

import {
  Bot,
  GitBranch,
  Play,
  Square,
  Users as UsersIcon,
  type LucideIcon,
} from "lucide-react";

import { OrchestrateTaskRow } from "@/components/orchestrate-task-row";
import type { ThreadSeed } from "@/lib/feedback-threads-store";
import type {
  OrchestrateAgent,
  OrchestrateTask,
} from "@/lib/recommendations";
import { cn } from "@/lib/utils";

type Step =
  | { kind: "task"; task: OrchestrateTask }
  | { kind: "decision"; task: OrchestrateTask }
  | { kind: "parallel"; groupId: string; tasks: OrchestrateTask[] };

export function OrchestratePhaseFlow({
  tasks,
  agentById,
  getTaskSeed,
}: {
  tasks: OrchestrateTask[];
  agentById: Record<string, OrchestrateAgent>;
  /** Build the per-task thread seed. When omitted, tasks render without the
   *  approval triplet (legacy mode). */
  getTaskSeed?: (task: OrchestrateTask) => ThreadSeed;
}) {
  const steps = groupTasksIntoSteps(tasks);

  return (
    <div className="flex flex-col">
      <Bookend label="Start Phase" Icon={Play} tone="success" />

      {steps.map((step, idx) => (
        <StepRow
          key={stepKey(step, idx)}
          step={step}
          agentById={agentById}
          getTaskSeed={getTaskSeed}
        />
      ))}

      <Bookend label="Phase Complete" Icon={Square} tone="primary" last />
    </div>
  );
}

function StepRow({
  step,
  agentById,
  getTaskSeed,
}: {
  step: Step;
  agentById: Record<string, OrchestrateAgent>;
  getTaskSeed?: (task: OrchestrateTask) => ThreadSeed;
}) {
  if (step.kind === "parallel") {
    return (
      <FlowSegment>
        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-primary/40 bg-primary/[0.03] p-3">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-primary/80">
            <GitBranch className="size-3" />
            Parallel Execution
            <span className="font-normal text-muted-foreground/80">
              ({step.tasks.length} concurrent tasks)
            </span>
          </div>
          <ul className="flex flex-col gap-1.5">
            {step.tasks.map((t) => (
              <OrchestrateTaskRow
                key={t.id}
                task={t}
                agent={t.agentId ? agentById[t.agentId] : undefined}
                threadSeed={getTaskSeed?.(t)}
              />
            ))}
          </ul>
        </div>
      </FlowSegment>
    );
  }

  const task = step.task;
  const agent = task.agentId ? agentById[task.agentId] : undefined;

  return (
    <FlowSegment kind={step.kind === "decision" ? "decision" : "task"}>
      <OrchestrateTaskRow
        task={task}
        agent={agent}
        threadSeed={getTaskSeed?.(task)}
      />
    </FlowSegment>
  );
}

/**
 * Wraps a single row in the flow with the left-edge connector line. The
 * connector is drawn by a vertical line at left:18px that runs through every
 * segment between the two Bookends.
 */
function FlowSegment({
  kind = "task",
  children,
}: {
  kind?: "task" | "decision";
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex items-stretch gap-3 pb-2 pl-9 last:pb-0">
      {/* connector line */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-[18px] top-0 bottom-0 -ml-px w-px bg-border"
      />
      {/* per-row marker (only for decision — otherwise the bookend / connector is enough) */}
      {kind === "decision" ? (
        <span
          aria-hidden
          className="absolute left-[8px] top-[10px] flex size-5 items-center justify-center rounded-sm border border-warning/60 bg-background text-warning"
          style={{ transform: "rotate(45deg)" }}
          title="Decision"
        >
          <span
            className="size-1.5 rounded-sm bg-warning"
            style={{ transform: "rotate(-45deg)" }}
          />
        </span>
      ) : null}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function Bookend({
  label,
  Icon,
  tone,
  last = false,
}: {
  label: string;
  Icon: LucideIcon;
  tone: "success" | "primary";
  last?: boolean;
}) {
  const ring =
    tone === "success"
      ? "border-success/40 bg-success/10 text-success"
      : "border-primary/40 bg-primary/10 text-primary";
  return (
    <div className="relative flex items-center gap-3 pl-0">
      {/* connector continues to/from this bookend */}
      {!last ? (
        <span
          aria-hidden
          className="pointer-events-none absolute left-[18px] top-1/2 bottom-0 -ml-px w-px bg-border"
        />
      ) : (
        <span
          aria-hidden
          className="pointer-events-none absolute left-[18px] top-0 h-1/2 -ml-px w-px bg-border"
        />
      )}
      <span
        className={cn(
          "relative z-10 inline-flex size-9 items-center justify-center rounded-full border",
          ring
        )}
      >
        <Icon className="size-3.5" />
      </span>
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

function stepKey(step: Step, idx: number): string {
  if (step.kind === "parallel") return `p-${step.groupId}-${idx}`;
  return `${step.kind}-${step.task.id}`;
}

/** Walks the tasks list, collapsing consecutive same-flowGroup tasks into a
 *  parallel step. Tasks without a flowGroup become individual sequential or
 *  decision steps. */
function groupTasksIntoSteps(tasks: OrchestrateTask[]): Step[] {
  const out: Step[] = [];
  let i = 0;
  while (i < tasks.length) {
    const t = tasks[i];
    if (t.flowGroup) {
      const group: OrchestrateTask[] = [t];
      let j = i + 1;
      while (j < tasks.length && tasks[j].flowGroup === t.flowGroup) {
        group.push(tasks[j]);
        j += 1;
      }
      if (group.length >= 2) {
        out.push({ kind: "parallel", groupId: t.flowGroup, tasks: group });
        i = j;
        continue;
      }
      // flowGroup with only one member → treat as sequential
    }
    if (t.flowKind === "decision") {
      out.push({ kind: "decision", task: t });
    } else {
      out.push({ kind: "task", task: t });
    }
    i += 1;
  }
  return out;
}

/* Legend (exported so the phase card can display it once) */
export function PhaseFlowLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
      <LegendItem Icon={Bot} label="Automated" tone="text-success" />
      <LegendItem Icon={UsersIcon} label="Manual" tone="text-muted-foreground" />
      <LegendDiamond label="Decision" />
      <LegendItem
        Icon={GitBranch}
        label="Parallel"
        tone="text-primary"
      />
    </div>
  );
}

function LegendItem({
  Icon,
  label,
  tone,
}: {
  Icon: LucideIcon;
  label: string;
  tone: string;
}) {
  return (
    <span className="inline-flex items-center gap-1">
      <Icon className={cn("size-3", tone)} />
      {label}
    </span>
  );
}

function LegendDiamond({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span
        className="inline-flex size-3 items-center justify-center rounded-sm border border-warning/60"
        style={{ transform: "rotate(45deg)" }}
      />
      {label}
    </span>
  );
}
