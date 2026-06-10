import { notFound } from "next/navigation";

import { LiveApprovalCard } from "@/components/live-approval-card";
import { PageHeader } from "@/components/page-header";
import { getOutcome } from "@/lib/outcomes";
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
  const plan = getTestingPlan(id);

  return (
    <div className="flex flex-col gap-6">
      <LiveApprovalCard outcomeId={id} phaseId="testing" />
      <PageHeader
        title="Testing & Validation"
        description="Gates that must pass before, during, and after cutover. Each gate traces back to a specific acceptance criterion from the outcome."
      />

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
