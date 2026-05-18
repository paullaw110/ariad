import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plug } from "lucide-react";

import { ApprovalCard } from "@/components/approval-card";
import { DimensionBody } from "@/components/dimension-body";
import { DimensionConnectorBadges } from "@/components/dimension-connector-badges";
import { getCollaboration } from "@/lib/collaboration";
import { getDimension } from "@/lib/discovery";
import { getOutcome } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";
import { DISCOVERY_DIMENSIONS, type DimensionId } from "@/lib/section-state";

export default async function DimensionPage({
  params,
}: {
  params: Promise<{ id: string; dimension: string }>;
}) {
  const { id, dimension } = await params;

  const isValidDim = DISCOVERY_DIMENSIONS.some((d) => d.id === dimension);
  if (!isValidDim) notFound();

  const outcome = getOutcome(id);
  if (!outcome) notFound();

  const data = getDimension(id, dimension as DimensionId);
  const collab = getCollaboration(id);
  const stakeholders = collab?.stakeholders ?? [];
  const status = getSectionStatus(id, `discovery.${dimension}`);

  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        <header>
          <Link
            href={`/outcomes/${id}/discovery`}
            className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3" />
            Discovery
          </Link>
          <h1 className="mt-3 text-2xl font-bold tracking-tight capitalize">
            {dimension}
          </h1>
        </header>
        <p className="text-sm text-muted-foreground">
          Discovery has not been started for this dimension yet.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ApprovalCard status={status} sectionLabel={data.label} />

      <header className="flex flex-col gap-3">
        <Link
          href={`/outcomes/${id}/discovery`}
          className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3" />
          Discovery
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{data.label}</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {data.description}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground/70">
            <Plug className="size-3" />
            Sources
          </span>
          <DimensionConnectorBadges dimensionId={data.id} />
          <Link
            href={`/outcomes/${id}/discovery/connectors`}
            className="inline-flex items-center gap-1 rounded-full border border-card-border bg-card/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            Configure sources
          </Link>
        </div>
      </header>

      <DimensionBody dimension={data} stakeholders={stakeholders} />
    </div>
  );
}
