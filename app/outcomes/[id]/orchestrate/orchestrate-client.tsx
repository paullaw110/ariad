"use client";

import { Bot, Check, GitBranch, Layers, ListTodo, Network, Workflow } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  summarizeApprovalStates,
  type BatchCounts,
} from "@/components/approval-batch-bar";
import {
  ApprovalProgress,
  type ApprovalProgressRow,
} from "@/components/approval-progress";
import { OrchestrateMindMap } from "@/components/orchestrate-mind-map";
import {
  OrchestratePhaseCard,
  type PhaseAgentInfo,
} from "@/components/orchestrate-phase-card";
import type { ApprovalState } from "@/lib/approval";
import {
  useAllLiveThreads,
  useEffectivePhasesApproved,
  useFeedbackThreadActions,
  type ThreadSeed,
} from "@/lib/feedback-threads-store";
import { getPhaseIndex } from "@/lib/phases";
import type { OrchestratePlan } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

type View = "flow" | "mindmap";

export function OrchestrateClient({
  plan,
  outcomeId,
  outcomeName,
}: {
  plan: OrchestratePlan;
  outcomeId: string;
  outcomeName: string;
}) {
  const [view, setView] = useState<View>("flow");
  const liveThreads = useAllLiveThreads();
  const actions = useFeedbackThreadActions();

  const stateById = useMemo(() => {
    const m = new Map<string, ApprovalState>();
    for (const t of liveThreads) m.set(t.itemId, t.state);
    return m;
  }, [liveThreads]);

  const effective = (id: string, fallback: ApprovalState): ApprovalState =>
    stateById.get(id) ?? fallback;

  const agentsOnly = useMemo(
    () => plan.agents.filter((a) => a.kind === "agent"),
    [plan.agents]
  );
  const workflowsOnly = useMemo(
    () => plan.agents.filter((a) => a.kind === "workflow"),
    [plan.agents]
  );

  const allTasks = useMemo(
    () => plan.phases.flatMap((p) => p.tasks),
    [plan.phases]
  );

  const allApprovables = useMemo(
    () => [
      ...plan.phases.map((p) => ({
        id: p.id,
        fallback: p.approval,
      })),
      ...allTasks.map((t) => ({
        id: t.id,
        fallback: t.approval ?? ("pending" as ApprovalState),
      })),
      ...agentsOnly.map((a) => ({
        id: a.id,
        fallback: a.approval ?? ("pending" as ApprovalState),
      })),
      ...workflowsOnly.map((a) => ({
        id: a.id,
        fallback: a.approval ?? ("pending" as ApprovalState),
      })),
    ],
    [plan.phases, allTasks, agentsOnly, workflowsOnly]
  );

  const counts: BatchCounts = useMemo(
    () =>
      summarizeApprovalStates(
        allApprovables.map((i) => effective(i.id, i.fallback))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allApprovables, liveThreads]
  );

  const progressRows: ApprovalProgressRow[] = useMemo(
    () => [
      {
        id: "phases",
        label: "Phases",
        Icon: Layers,
        tone: "text-primary",
        counts: summarizeApprovalStates(
          plan.phases.map((p) => effective(p.id, p.approval))
        ),
      },
      {
        id: "tasks",
        label: "Tasks",
        Icon: ListTodo,
        tone: "text-warning",
        counts: summarizeApprovalStates(
          allTasks.map((t) => effective(t.id, t.approval ?? "pending"))
        ),
      },
      {
        id: "agents",
        label: "Agents",
        Icon: Bot,
        tone: "text-success",
        counts: summarizeApprovalStates(
          agentsOnly.map((a) => effective(a.id, a.approval ?? "pending"))
        ),
      },
      {
        id: "workflows",
        label: "Workflows",
        Icon: Workflow,
        tone: "text-primary",
        counts: summarizeApprovalStates(
          workflowsOnly.map((a) => effective(a.id, a.approval ?? "pending"))
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan.phases, allTasks, agentsOnly, workflowsOnly, liveThreads]
  );

  function approveAllPending() {
    for (const i of allApprovables) {
      if (effective(i.id, i.fallback) === "pending") {
        actions.setState(i.id, "approved");
      }
    }
  }

  const agentById = useMemo(
    () => Object.fromEntries(plan.agents.map((a) => [a.id, a])),
    [plan.agents]
  );

  /** First-appearance phase per agent — the phase where the agent is reviewable inline. */
  const primaryPhaseByAgent = useMemo(() => {
    const m = new Map<string, { phaseId: string; phaseLabel: string }>();
    for (const phase of plan.phases) {
      for (const aid of phase.agentIds) {
        if (!m.has(aid)) {
          m.set(aid, {
            phaseId: phase.id,
            phaseLabel: `Phase ${phase.number}`,
          });
        }
      }
    }
    return m;
  }, [plan.phases]);

  /** Active phase = first phase whose approval state isn't "approved". */
  const activePhaseId = useMemo(() => {
    for (const p of plan.phases) {
      if (effective(p.id, p.approval) !== "approved") return p.id;
    }
    return null; // every phase approved
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.phases, liveThreads]);

  /** Expansion state: only the active phase is expanded by default. */
  const [expandedSet, setExpandedSet] = useState<Set<string>>(() => {
    const initial = plan.phases.find((p) => p.approval !== "approved");
    return new Set(initial ? [initial.id] : []);
  });

  /** Track previously-approved phases so we can auto-advance on the transition. */
  const prevApprovedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const current = new Set<string>();
    for (const p of plan.phases) {
      if (effective(p.id, p.approval) === "approved") current.add(p.id);
    }
    // Find newly approved phases
    const newlyApproved: string[] = [];
    for (const id of current) {
      if (!prevApprovedRef.current.has(id)) newlyApproved.push(id);
    }
    if (newlyApproved.length > 0) {
      const nextActive = plan.phases.find(
        (p) => effective(p.id, p.approval) !== "approved"
      );
      setExpandedSet((prev) => {
        const next = new Set(prev);
        // Collapse newly-approved ones
        for (const id of newlyApproved) next.delete(id);
        // Expand the next active phase
        if (nextActive) next.add(nextActive.id);
        return next;
      });
      if (nextActive) {
        // scroll after the next paint so the card is rendered expanded
        requestAnimationFrame(() => {
          const el = document.getElementById(`thread-${nextActive.id}`);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    }
    prevApprovedRef.current = current;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveThreads]);

  function setExpanded(phaseId: string, next: boolean) {
    setExpandedSet((prev) => {
      const out = new Set(prev);
      if (next) out.add(phaseId);
      else out.delete(phaseId);
      return out;
    });
  }

  function jumpToAgent(agentId: string) {
    const primary = primaryPhaseByAgent.get(agentId);
    if (!primary) return;
    // Make sure that phase is expanded, then scroll to the chip.
    setExpanded(primary.phaseId, true);
    requestAnimationFrame(() => {
      const el = document.getElementById(`agent-${agentId}`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  const everythingApproved = counts.pending === 0 && counts.inThread === 0 && counts.rejected === 0 && counts.total > 0;

  const effectivePhasesApproved = useEffectivePhasesApproved(outcomeId, 0);
  const orchestrateSignedOff =
    effectivePhasesApproved >= getPhaseIndex("orchestrate") + 1;

  function signOffOnOrchestrate() {
    // Bump the client-side `phasesApproved` override for this outcome to
    // include Orchestrate. The rail, header progress bar, and any section
    // status badges pick this up reactively.
    actions.signOffOutcomePhase(outcomeId, "orchestrate");
  }

  return (
    <div className="flex flex-col gap-4">
      <ApprovalProgress
        rows={progressRows}
        primaryAction={
          counts.pending > 0
            ? {
                label: `Approve all pending (${counts.pending})`,
                onClick: approveAllPending,
              }
            : undefined
        }
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {orchestrateSignedOff ? (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-success/30 bg-success/10 px-4 text-sm font-semibold text-success">
              <Check className="size-4" />
              Orchestrate signed off — Automate unlocked
            </span>
          ) : everythingApproved ? (
            <button
              type="button"
              onClick={signOffOnOrchestrate}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Check className="size-4" />
              Sign off on Orchestrate
            </button>
          ) : (
            <span>
              Review each phase in order. Approve agents inline, then approve
              the phase.
            </span>
          )}
        </div>
        <ViewToggle view={view} onChange={setView} />
      </div>

      {view === "mindmap" ? (
        <OrchestrateMindMap plan={plan} outcomeName={outcomeName} />
      ) : (
        <ul className="flex flex-col gap-3">
          {plan.phases.map((phase) => {
            const buildAgentInfo = (
              agent: typeof plan.agents[number],
              phaseLabel: string
            ): PhaseAgentInfo => {
              const seed: ThreadSeed = {
                itemId: agent.id,
                anchor: "orchestrate.recommendation",
                summary: agent.name,
                currentValue: agent.description,
                proposedValue: `${agent.kind.toUpperCase()} · ${agent.dimension}`,
                section: "orchestrate",
                targetStep: "orchestrate",
                targetStepLabel: `Orchestrate → ${phaseLabel}`,
                targetSection: agent.name,
              };
              const contained = (agent.containedAgentIds ?? [])
                .map((id) => agentById[id])
                .filter(Boolean)
                .map((c) => buildAgentInfo(c, phaseLabel));
              return {
                agent,
                isPrimary: true,
                primaryPhaseLabel: undefined,
                state: effective(agent.id, agent.approval ?? "pending"),
                threadSeed: seed,
                contained: contained.length > 0 ? contained : undefined,
              };
            };

            const phaseAgents: PhaseAgentInfo[] = phase.agentIds
              .map((id) => agentById[id])
              .filter(Boolean)
              .map((agent) => {
                const primary = primaryPhaseByAgent.get(agent.id);
                const isPrimary = primary?.phaseId === phase.id;
                const base = buildAgentInfo(
                  agent,
                  `Phase ${phase.number}`
                );
                return {
                  ...base,
                  isPrimary,
                  primaryPhaseLabel: isPrimary
                    ? undefined
                    : primary?.phaseLabel,
                };
              });

            const phaseSeed: ThreadSeed = {
              itemId: phase.id,
              anchor: "orchestrate.recommendation",
              summary: phase.title,
              currentValue: phase.description,
              proposedValue: `${phase.weeks} weeks · ${phase.risk} risk`,
              section: "orchestrate",
              targetStep: "orchestrate",
              targetStepLabel: `Orchestrate → Phase ${phase.number}`,
              targetSection: phase.title,
            };

            const taskStateById = new Map<string, ApprovalState>();
            for (const t of phase.tasks) {
              taskStateById.set(t.id, effective(t.id, t.approval ?? "pending"));
            }

            const getTaskSeed = (taskId: string): ThreadSeed => {
              const task = phase.tasks.find((t) => t.id === taskId);
              const taskAgent = task?.agentId
                ? agentById[task.agentId]
                : undefined;
              return {
                itemId: taskId,
                anchor: "orchestrate.recommendation",
                summary: task?.title ?? taskId,
                currentValue: task?.description ?? task?.title ?? "",
                proposedValue: taskAgent
                  ? `Delegated to ${taskAgent.name}`
                  : "Manual task",
                section: "orchestrate",
                targetStep: "orchestrate",
                targetStepLabel: `Orchestrate → Phase ${phase.number} → Task`,
                targetSection: task?.title ?? taskId,
              };
            };

            return (
              <li key={phase.id}>
                <OrchestratePhaseCard
                  phase={phase}
                  agents={phaseAgents}
                  agentById={agentById}
                  taskStateById={taskStateById}
                  traceTargets={phase.traceTo.map((t) => ({
                    kind: t.kind,
                    label: t.label,
                    href:
                      t.kind === "gap"
                        ? `/outcomes/${outcomeId}/discovery/gap`
                        : t.kind === "finding"
                        ? `/outcomes/${outcomeId}/discovery`
                        : undefined,
                  }))}
                  threadSeed={phaseSeed}
                  getTaskSeed={getTaskSeed}
                  expanded={expandedSet.has(phase.id)}
                  onExpandedChange={(next) => setExpanded(phase.id, next)}
                  onJumpToAgent={jumpToAgent}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ViewToggle({
  view,
  onChange,
}: {
  view: View;
  onChange: (v: View) => void;
}) {
  return (
    <div className="inline-flex h-8 shrink-0 items-center gap-0.5 rounded-md border border-card-border bg-card/60 p-0.5 text-xs">
      <ToggleButton
        active={view === "flow"}
        onClick={() => onChange("flow")}
        icon={<GitBranch className="size-3.5" />}
        label="Process Flow"
      />
      <ToggleButton
        active={view === "mindmap"}
        onClick={() => onChange("mindmap")}
        icon={<Network className="size-3.5" />}
        label="Mind Map"
      />
    </div>
  );
}

function ToggleButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded px-2.5 font-medium transition-colors",
        active
          ? "bg-background text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      )}
    >
      {icon}
      {label}
    </button>
  );
}
