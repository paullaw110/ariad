import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, TrendingUp } from "lucide-react";

import { ApprovalCard } from "@/components/approval-card";
import { LiveGapPanel } from "@/components/live-gap-panel";
import { getGap } from "@/lib/gap";
import { getOutcome } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";

export default async function GapPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!getOutcome(id)) notFound();

  const gap = getGap(id);
  const status = getSectionStatus(id, "discovery.gap");

  return (
    <div className="flex flex-col gap-6">
      <ApprovalCard status={status} sectionLabel="Gap analysis" />

      <header className="flex flex-col gap-3">
        <Link
          href={`/outcomes/${id}/discovery`}
          className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3" />
          Discovery
        </Link>
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-card-border bg-card text-warning">
            <TrendingUp className="size-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Gap analysis</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Computed from the deltas between current state and target state.
              Per-dimension and overall percentages update as sources sync and
              findings are confirmed.
            </p>
          </div>
        </div>
      </header>

      {gap ? (
        <LiveGapPanel seed={gap} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Gap analysis has not been generated for this outcome yet.
        </p>
      )}
    </div>
  );
}
