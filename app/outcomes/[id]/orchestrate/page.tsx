import { notFound } from "next/navigation";
import { Bot, ListTodo, Users, Workflow } from "lucide-react";

import { ApprovalCard } from "@/components/approval-card";
import { getOutcome } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";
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
  const status = getSectionStatus(id, "orchestrate");
  const plan = getOrchestratePlan(id);

  return (
    <div className="flex flex-col gap-6">
      <ApprovalCard status={status} sectionLabel="Orchestrate" nextSectionLabel="Automate" />
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Orchestrate</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Coordinated phases, AI agents, and personnel that transform the current state into the target. Each phase is approved independently and triggers downstream generation in Automate.
          </p>
        </div>
        {plan ? (
          <div className="flex shrink-0 items-center gap-4 rounded-lg border border-card-border bg-card px-4 py-3 text-xs">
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
        ) : null}
      </header>

      {plan ? (
        <OrchestrateClient plan={plan} outcomeId={id} />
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
