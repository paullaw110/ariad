import { notFound } from "next/navigation";

import { LiveApprovalCard } from "@/components/live-approval-card";
import { PageHeader } from "@/components/page-header";
import { getOutcome } from "@/lib/outcomes";
import { getAutomatePlan } from "@/lib/recommendations";

import { AutomateClient } from "./automate-client";

export default async function AutomatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const outcome = getOutcome(id);
  if (!outcome) notFound();
  const plan = getAutomatePlan(id);

  return (
    <div className="flex flex-col gap-6">
      <LiveApprovalCard outcomeId={id} phaseId="automate" />
      <PageHeader
        title="Automate"
        description="Cloud infrastructure required to execute the Orchestrate plan. Each resource closes a specific Discovery gap and carries its own monthly run-rate."
      />

      {plan ? (
        <AutomateClient plan={plan} outcomeId={id} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Automate plan has not been generated for this outcome yet.
        </p>
      )}
    </div>
  );
}
