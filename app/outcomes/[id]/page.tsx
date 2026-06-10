import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { getCollaboration } from "@/lib/collaboration";
import { getOutcome } from "@/lib/outcomes";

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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Overview"
        description="Pending feedback, team, and recent activity for this outcome."
      />

      <ActivityClient
        collaboration={collaboration}
        outcomeName={outcome.name}
        autoOpenInvite={invite === "1"}
        variant="home"
      />
    </div>
  );
}
