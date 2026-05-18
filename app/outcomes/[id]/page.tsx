import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, FileText, Layers } from "lucide-react";

import { getCollaboration } from "@/lib/collaboration";
import { getOutcome } from "@/lib/outcomes";
import { activePhase, getPhase } from "@/lib/phases";

import { ActivityClient } from "./activity/activity-client";

export default async function OutcomeOverviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ invite?: string }>;
}) {
  const { id } = await params;
  const { invite } = await searchParams;
  const outcome = getOutcome(id);
  if (!outcome) notFound();

  const collaboration =
    getCollaboration(id) ?? {
      outcomeId: id,
      stakeholders: [],
      feedback: [],
    };

  const phase = getPhase(activePhase(outcome.phasesApproved));

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Change requests, Ariad suggestions, team, and recent activity for this outcome.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/outcomes/${id}/summary`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <FileText className="size-3.5" />
            View summary
          </Link>
          {phase ? (
            <Link
              href={`/outcomes/${id}/${phase.id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Layers className="size-3.5" />
              Continue {phase.label}
              <ArrowRight className="size-3.5" />
            </Link>
          ) : null}
        </div>
      </header>

      <ActivityClient
        collaboration={collaboration}
        outcomeName={outcome.name}
        autoOpenInvite={invite === "1"}
        variant="home"
      />
    </div>
  );
}
