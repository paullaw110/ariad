"use client";

import { Bot, Users as UsersIcon, Workflow } from "lucide-react";

import { RecommendationCard } from "@/components/recommendation-card";
import type { ThreadSeed } from "@/lib/feedback-threads-store";
import type { OrchestrateAgent } from "@/lib/recommendations";
import type { DimensionId } from "@/lib/section-state";

const KIND_LABEL: Record<OrchestrateAgent["kind"], string> = {
  agent: "Agent",
  workflow: "Workflow",
  team: "Team",
};

const KIND_TONE: Record<
  OrchestrateAgent["kind"],
  "success" | "primary" | "warning"
> = {
  agent: "success",
  workflow: "primary",
  team: "warning",
};

const KIND_ICON: Record<OrchestrateAgent["kind"], typeof Bot> = {
  agent: Bot,
  workflow: Workflow,
  team: UsersIcon,
};

const DIMENSION_LABEL: Record<DimensionId, string> = {
  technology: "Technology",
  data: "Data",
  process: "Process",
  people: "People",
  governance: "Governance",
};

export function OrchestrateAgentRoster({
  agents,
}: {
  agents: OrchestrateAgent[];
}) {
  if (agents.length === 0) return null;

  return (
    <section className="rounded-2xl border border-card-border bg-card">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <Bot className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Agents &amp; Workflows</h3>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
            {agents.length} to review · approve once, used across phases
          </span>
        </div>
      </header>
      <ul className="flex flex-col gap-3 p-4">
        {agents.map((a) => {
          const Icon = KIND_ICON[a.kind];
          const seed: ThreadSeed = {
            itemId: a.id,
            anchor: "orchestrate.recommendation",
            summary: a.name,
            currentValue: a.description,
            proposedValue: `${KIND_LABEL[a.kind]} · ${DIMENSION_LABEL[a.dimension]}`,
            section: "orchestrate",
            targetStep: "orchestrate",
            targetStepLabel: `Orchestrate → ${KIND_LABEL[a.kind]}`,
            targetSection: a.name,
          };
          return (
            <li key={a.id}>
              <RecommendationCard
                variant="phase"
                title={a.name}
                description={a.description}
                meta={{
                  badge: KIND_LABEL[a.kind],
                  badgeTone: KIND_TONE[a.kind],
                }}
                approval={a.approval ?? "pending"}
                onApprovalChange={() => {}}
                threadSeed={seed}
                footer={
                  <div className="flex items-center gap-1.5">
                    <Icon className="size-3.5 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground">
                      {DIMENSION_LABEL[a.dimension]}
                    </span>
                  </div>
                }
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
