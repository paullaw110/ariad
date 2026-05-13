"use client";

import { useMemo, useState } from "react";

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
import type { ApprovalState } from "@/lib/approval";
import type { OrchestratePlan } from "@/lib/recommendations";

export function OrchestrateClient({
  plan,
  outcomeId,
}: {
  plan: OrchestratePlan;
  outcomeId: string;
}) {
  const [phaseStates, setPhaseStates] = useState<Record<string, ApprovalState>>(
    () => Object.fromEntries(plan.phases.map((p) => [p.id, p.approval]))
  );

  const counts = useMemo(
    () => summarizeApprovalStates(Object.values(phaseStates)),
    [phaseStates]
  );

  function setPhase(id: string, state: ApprovalState) {
    setPhaseStates((prev) => ({ ...prev, [id]: state }));
  }
  function approveAllPending() {
    setPhaseStates((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([k, v]) => [k, v === "pending" ? "approved" : v])
      )
    );
  }
  function rejectAllPending() {
    setPhaseStates((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([k, v]) => [k, v === "pending" ? "rejected" : v])
      )
    );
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
          const state = phaseStates[phase.id] ?? "pending";
          const agents = phase.agentIds
            .map((id) => agentById[id])
            .filter(Boolean);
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
                      ? `/outcomes/${outcomeId}/discovery?tab=gap`
                      : t.kind === "finding"
                      ? `/outcomes/${outcomeId}/discovery`
                      : undefined,
                }))}
                approval={state}
                onApprovalChange={(next) => setPhase(phase.id, next)}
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
