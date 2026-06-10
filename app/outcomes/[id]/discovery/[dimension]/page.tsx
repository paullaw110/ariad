import { notFound } from "next/navigation";

import { LiveApprovalCard } from "@/components/live-approval-card";
import { DimensionAskTeamButton } from "@/components/dimension-ask-team-button";
import { DimensionBody } from "@/components/dimension-body";
import {
  DimensionAskAriadButton,
  DimensionThreadsPill,
} from "@/components/dimension-rail-actions";
import { DimensionSourcesStrip } from "@/components/dimension-sources-strip";
import { PageHeader } from "@/components/page-header";
import { getCollaboration } from "@/lib/collaboration";
import { getDimension } from "@/lib/discovery";
import { getOutcome } from "@/lib/outcomes";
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
  // Pending feedback items for this dim — feeds the "N open threads" pill.
  const seededFeedbackIds = (collab?.feedback ?? [])
    .filter(
      (f) => f.status === "pending" && f.section === `discovery.${dimension}`
    )
    .map((f) => f.id);

  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          breadcrumb={{ href: `/outcomes/${id}/discovery`, label: "Discovery" }}
          title={dimension.charAt(0).toUpperCase() + dimension.slice(1)}
        />
        <p className="text-sm text-muted-foreground">
          Discovery has not been started for this dimension yet.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <LiveApprovalCard outcomeId={id} phaseId="discovery" />

      <div className="flex flex-col gap-3">
        <PageHeader
          breadcrumb={{ href: `/outcomes/${id}/discovery`, label: "Discovery" }}
          title={data.label}
          description={data.description}
          actions={
            <div className="flex flex-wrap items-center justify-end gap-2">
              <DimensionThreadsPill
                dimensionId={data.id}
                seededFeedbackIds={seededFeedbackIds}
              />
              <DimensionAskAriadButton dimensionLabel={data.label} />
              <DimensionAskTeamButton
                outcomeId={id}
                dimensionId={data.id}
                dimensionLabel={data.label}
              />
            </div>
          }
        />
        <DimensionSourcesStrip outcomeId={id} dimensionId={data.id} />
      </div>

      <DimensionBody
        outcomeId={id}
        dimension={data}
        stakeholders={stakeholders}
      />
    </div>
  );
}
