"use client";

import { Sparkles } from "lucide-react";

import { ConnectorHealthStrip } from "@/components/connector-health-strip";
import { DimensionOverviewCard } from "@/components/dimension-overview-card";
import { DiscoveryNeedsYouCta } from "@/components/discovery-needs-you-cta";
import { GapSnapshot } from "@/components/gap-snapshot";
import { PageHeader } from "@/components/page-header";
import { useDiscoveryState } from "@/lib/discovery-state";

export function DiscoveryOverview({
  outcomeId,
}: {
  outcomeId: string;
}) {
  const state = useDiscoveryState();
  const dimensions = state.dimensions;

  if (dimensions.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <Header outcomeId={outcomeId} />
        <p className="text-sm text-muted-foreground">
          Discovery has not been started for this outcome yet.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Header outcomeId={outcomeId} />

      <ConnectorHealthStrip outcomeId={outcomeId} />

      <section className="flex flex-col gap-3">
        <header className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold">Findings by dimension</h2>
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
            {dimensions.length} dimensions
          </span>
        </header>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {dimensions.map((d) => (
            <DimensionOverviewCard
              key={d.id}
              outcomeId={outcomeId}
              dimension={d}
            />
          ))}
        </div>
      </section>

      <GapSnapshot outcomeId={outcomeId} />
    </div>
  );
}

function Header({ outcomeId }: { outcomeId: string }) {
  return (
    <>
      <PageHeader
        title="Discovery"
        description="Baseline the client's current state across the five fixed dimensions. Sources feed findings; gap emerges from the deltas."
        actions={
          <div className="flex items-center gap-2 rounded-lg border border-card-border bg-card px-3 py-2 text-xs">
            <Sparkles className="size-3.5 text-primary" />
            <span className="text-muted-foreground">Ariad</span>
            <span className="text-foreground">Active</span>
          </div>
        }
      />
      <DiscoveryNeedsYouCta outcomeId={outcomeId} />
    </>
  );
}
