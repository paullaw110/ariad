import { notFound } from "next/navigation";

import { LiveGapPanel } from "@/components/live-gap-panel";
import { PageHeader } from "@/components/page-header";
import { getGap } from "@/lib/gap";
import { getOutcome } from "@/lib/outcomes";

export default async function GapPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!getOutcome(id)) notFound();

  const gap = getGap(id);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        breadcrumb={{ href: `/outcomes/${id}/discovery`, label: "Discovery" }}
        title="Gap analysis"
        description="Computed from the deltas between current state and target state. Per-dimension and overall percentages update as sources sync and findings are confirmed."
      />

      {gap ? (
        <LiveGapPanel seed={gap} outcomeId={id} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Gap analysis has not been generated for this outcome yet.
        </p>
      )}
    </div>
  );
}
