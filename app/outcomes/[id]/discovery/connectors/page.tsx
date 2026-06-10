import { notFound } from "next/navigation";

import { ApprovalCard } from "@/components/approval-card";
import { DiscoveryConnectorGrid } from "@/components/discovery-connector-grid";
import { PageHeader } from "@/components/page-header";
import { getOutcome } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";

export default async function ConnectorsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!getOutcome(id)) notFound();

  const status = getSectionStatus(id, "discovery.connectors");

  return (
    <div className="flex flex-col gap-6">
      <ApprovalCard status={status} sectionLabel="Sources" />

      <PageHeader
        breadcrumb={{ href: `/outcomes/${id}/discovery`, label: "Discovery" }}
        title="Sources"
        description="Connectors feed Discovery findings. Each connector has its own credentials and schedule. Syncing flows new findings into the dimensions they map to."
      />

      <DiscoveryConnectorGrid />
    </div>
  );
}
