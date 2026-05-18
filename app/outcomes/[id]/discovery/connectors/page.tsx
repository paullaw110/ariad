import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plug } from "lucide-react";

import { ApprovalCard } from "@/components/approval-card";
import { DiscoveryConnectorGrid } from "@/components/discovery-connector-grid";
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

      <header className="flex flex-col gap-3">
        <Link
          href={`/outcomes/${id}/discovery`}
          className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3" />
          Discovery
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-card-border bg-card text-muted-foreground">
              <Plug className="size-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Sources</h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                Connectors feed Discovery findings. Each connector has its own
                credentials and schedule. Syncing flows new findings into the
                dimensions they map to.
              </p>
            </div>
          </div>
        </div>
      </header>

      <DiscoveryConnectorGrid />
    </div>
  );
}
