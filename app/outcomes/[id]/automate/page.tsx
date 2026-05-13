import { notFound } from "next/navigation";

import { ApprovalCard } from "@/components/approval-card";
import { getOutcome } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";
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
  const status = getSectionStatus(id, "automate");
  const plan = getAutomatePlan(id);

  return (
    <div className="flex flex-col gap-6">
      <ApprovalCard
        status={status}
        sectionLabel="Automate"
        nextSectionLabel="Testing &amp; Validation"
      />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Automate</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Cloud infrastructure required to execute the Orchestrate plan. Each
          resource closes a specific Discovery gap and carries its own
          monthly run-rate.
        </p>
      </header>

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
