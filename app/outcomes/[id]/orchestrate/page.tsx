import { notFound } from "next/navigation";
import { Bot, ListTodo, Users, Workflow } from "lucide-react";

import { LiveApprovalCard } from "@/components/live-approval-card";
import { PageHeader } from "@/components/page-header";
import { getOutcome } from "@/lib/outcomes";
import { getOrchestratePlan } from "@/lib/recommendations";

import { OrchestrateClient } from "./orchestrate-client";

export default async function OrchestratePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const outcome = getOutcome(id);
  if (!outcome) notFound();
  const plan = getOrchestratePlan(id);

  return (
    <div className="flex flex-col gap-6">
      <LiveApprovalCard outcomeId={id} phaseId="orchestrate" />
      <PageHeader
        title="Orchestrate"
        description="Coordinated phases, AI agents, and personnel that transform the current state into the target. Each phase is approved independently and triggers downstream generation in Automate."
        actions={
          plan ? (
            <div className="flex items-center gap-4 rounded-lg border border-card-border bg-card px-4 py-3 text-xs">
              <Counter Icon={ListTodo} label="Phases" value={plan.phases.length} />
              <Counter Icon={Bot} label="Agents" value={plan.agents.filter((a) => a.kind === "agent").length} />
              <Counter
                Icon={Workflow}
                label="Workflows"
                value={plan.agents.filter((a) => a.kind === "workflow").length}
              />
              <Counter
                Icon={Users}
                label="Tasks"
                value={plan.phases.reduce((n, p) => n + p.tasks.length, 0)}
              />
            </div>
          ) : null
        }
      />

      {plan ? (
        <OrchestrateClient plan={plan} outcomeId={id} outcomeName={outcome.name} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Orchestrate plan has not been generated for this outcome yet.
        </p>
      )}
    </div>
  );
}

function Counter({
  Icon,
  label,
  value,
}: {
  Icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-3.5 text-muted-foreground" />
      <span className="font-mono text-base font-semibold tabular-nums">{value}</span>
      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
    </div>
  );
}
