import { notFound } from "next/navigation";

import { ApprovalCard } from "@/components/approval-card";
import { getOutcome } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";
import { getTestingPlan } from "@/lib/recommendations";

import { TestingClient } from "./testing-client";

export default async function TestingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const outcome = getOutcome(id);
  if (!outcome) notFound();
  const status = getSectionStatus(id, "testing");
  const plan = getTestingPlan(id);

  return (
    <div className="flex flex-col gap-6">
      <ApprovalCard
        status={status}
        sectionLabel="Testing &amp; Validation"
        nextSectionLabel="Transformation Plan"
      />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Testing &amp; Validation
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Gates that must pass before, during, and after cutover. Each gate
          traces back to a specific acceptance criterion from the outcome.
        </p>
      </header>

      {plan ? (
        <TestingClient plan={plan} outcomeId={id} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Testing plan has not been generated for this outcome yet.
        </p>
      )}
    </div>
  );
}
