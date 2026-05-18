"use client";

import { useMemo } from "react";

import {
  ApprovalBatchBar,
  summarizeApprovalStates,
} from "@/components/approval-batch-bar";
import {
  AgentChip,
  PersonnelChip,
  RecommendationCard,
  TaskRow,
} from "@/components/recommendation-card";
import {
  useAllLiveThreads,
  useFeedbackThreadActions,
  type ThreadSeed,
} from "@/lib/feedback-threads-store";
import type { OrchestratePlan } from "@/lib/recommendations";

export function OrchestrateClient({
  plan,
  outcomeId,
}: {
  plan: OrchestratePlan;
  outcomeId: string;
}) {
  const liveThreads = useAllLiveThreads();
  const actions = useFeedbackThreadActions();

  const stateByPhase = useMemo(() => {
    const m = new Map<string, string>();
    for (const t of liveThreads) m.set(t.itemId, t.state);
    return m;
  }, [liveThreads]);

  const effective = (id: string, fallback: string) =>
    stateByPhase.get(id) ?? fallback;

  const counts = useMemo(
    () =>
      summarizeApprovalStates(
        plan.phases.map((p) => effective(p.id, p.approval) as never)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan.phases, liveThreads]
  );

  function approveAllPending() {
    for (const p of plan.phases) {
      if (effective(p.id, p.approval) === "pending") {
        actions.setState(p.id, "approved");
      }
    }
  }
  function rejectAllPending() {
    for (const p of plan.phases) {
      if (effective(p.id, p.approval) === "pending") {
        actions.setState(p.id, "rejected");
      }
    }
  }

  const agentById = useMemo(
    () => Object.fromEntries(plan.agents.map((a) => [a.id, a])),
    [plan.agents]
  );

  return (
    <div className="flex flex-col gap-4">
      <ApprovalBatchBar
        counts={counts}
        label="phases"
        onApproveAll={approveAllPending}
        onRejectAll={rejectAllPending}
      />

      <ul className="flex flex-col gap-3">
        {plan.phases.map((phase) => {
          const agents = phase.agentIds
            .map((id) => agentById[id])
            .filter(Boolean);
          const seed: ThreadSeed = {
            itemId: phase.id,
            anchor: "orchestrate.recommendation",
            summary: phase.title,
            currentValue: phase.description,
            proposedValue: `${phase.weeks} weeks · $${Math.round(phase.oneTimeCostUSD / 1000)}K · ${phase.risk} risk`,
            section: "orchestrate",
            targetStep: "orchestrate",
            targetStepLabel: `Orchestrate → Phase ${phase.number}`,
            targetSection: phase.title,
          };
          return (
            <li key={phase.id}>
              <RecommendationCard
                variant="phase"
                title={phase.title}
                description={phase.description}
                meta={{
                  badge: `Phase ${phase.number}`,
                  badgeTone: "primary",
                  weeks: phase.weeks,
                  oneTimeCostUSD: phase.oneTimeCostUSD,
                  risk: phase.risk,
                }}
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
                approval={phase.approval}
                onApprovalChange={() => {}}
                threadSeed={seed}
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      Tasks
                    </span>
                    <ul className="flex flex-col gap-1">
                      {phase.tasks.map((t) => (
                        <TaskRow
                          key={t.id}
                          title={t.title}
                          agentLabel={
                            t.agentId ? agentById[t.agentId]?.name : undefined
                          }
                          automated={t.automated}
                        />
                      ))}
                    </ul>
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      Agents &amp; workflows
                    </span>
                    {agents.length === 0 ? (
                      <p className="text-[11px] italic text-muted-foreground">
                        No autonomous agents on this phase.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {agents.map((a) => (
                          <AgentChip key={a.id} label={a.name} kind={a.kind} />
                        ))}
                      </div>
                    )}
                    <span className="mt-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      Personnel
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {phase.personnel.map((p) => (
                        <PersonnelChip key={p} label={p} />
                      ))}
                    </div>
                  </div>
                </div>
              </RecommendationCard>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
