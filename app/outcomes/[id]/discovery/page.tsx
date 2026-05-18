import { notFound, redirect } from "next/navigation";

import { ApprovalCard } from "@/components/approval-card";
import { DiscoveryOverview } from "@/components/discovery-overview";
import { getOutcome } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";

export default async function DiscoveryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  // Legacy tab URLs → canonical sub-routes.
  if (sp.tab === "connectors") {
    redirect(`/outcomes/${id}/discovery/connectors`);
  }
  if (sp.tab === "gap") {
    redirect(`/outcomes/${id}/discovery/gap`);
  }
  if (sp.tab === "dimensions") {
    redirect(`/outcomes/${id}/discovery`);
  }

  const outcome = getOutcome(id);
  if (!outcome) notFound();

  const status = getSectionStatus(id, "discovery");

  return (
    <div className="flex flex-col gap-6">
      <ApprovalCard
        status={status}
        sectionLabel="Discovery"
        nextSectionLabel="Orchestrate"
      />
      <DiscoveryOverview outcomeId={id} />
    </div>
  );
}
