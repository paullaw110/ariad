import { notFound, redirect } from "next/navigation";

import { LiveApprovalCard } from "@/components/live-approval-card";
import { DiscoveryOverview } from "@/components/discovery-overview";
import { getOutcome } from "@/lib/outcomes";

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

  return (
    <div className="flex flex-col gap-6">
      <LiveApprovalCard outcomeId={id} phaseId="discovery" />
      <DiscoveryOverview outcomeId={id} />
    </div>
  );
}
