import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";

import { ApprovalCard } from "@/components/approval-card";
import { FindingCard } from "@/components/finding-card";
import { getCollaboration } from "@/lib/collaboration";
import {
  dimensionCompletion,
  getDimension,
} from "@/lib/discovery";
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

  return (
    <div className="flex flex-col gap-6">
      <ApprovalCard
        status={status}
        sectionLabel={data?.label ?? "Dimension"}
      />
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
            <h1 className="text-2xl font-bold tracking-tight capitalize">
              {data?.label ?? dimension}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {data?.description ??
                "No description for this dimension yet."}
            </p>
          </div>
          {data ? (
            <div className="flex items-center gap-3 rounded-lg border border-card-border bg-card px-3 py-2">
              <div className="flex flex-col items-end">
                <span className="text-xs font-semibold tabular-nums">
                  {dimensionCompletion(data)}%
                </span>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  complete
                </span>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="flex flex-col">
                <span className="text-xs font-medium">
                  {data.findings.length} findings
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {data.findings.filter((f) => f.status === "confirmed").length}{" "}
                  confirmed
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </header>

      {!data || data.findings.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
          <p className="text-base font-semibold">No findings yet</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Add findings manually, or invite the AI co-pilot to draft an initial
            baseline for this dimension.
          </p>
          <button
            type="button"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Sparkles className="size-3.5" />
            Generate with AI co-pilot
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {data.findings.map((f) => (
            <FindingCard key={f.id} finding={f} stakeholders={stakeholders} />
          ))}
        </div>
      )}
    </div>
  );
}
