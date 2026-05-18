"use client";

import { Gauge, Lightbulb } from "lucide-react";

import { AriadCorrectionLog } from "@/components/ariad-correction-log";
import { DimensionDetailsClient } from "@/components/dimension-details-client";
import { DimensionEmptyState } from "@/components/dimension-empty-state";
import type { Stakeholder } from "@/lib/collaboration";
import type { DiscoveryDimension } from "@/lib/discovery";
import { useDiscoveryState } from "@/lib/discovery-state";
import { cn } from "@/lib/utils";

/**
 * Reactive wrapper: decides between the empty-state input cards and the
 * populated Loveable layout based on the combined seed + in-session
 * discovered findings. When the user completes any flow on the empty state
 * (Connect & scan, Confirm CR rows, Answer interview), findings appear in
 * `state.discoveredFindings` and this component transitions automatically.
 */
export function DimensionBody({
  dimension,
  stakeholders,
}: {
  dimension: DiscoveryDimension;
  stakeholders: Stakeholder[];
}) {
  const state = useDiscoveryState();
  const discovered = state.discoveredFindings.get(dimension.id) ?? [];
  const merged = [...dimension.findings, ...discovered];

  const findingsCount = merged.length;
  const isEmpty = findingsCount === 0;
  const confirmed = merged.filter((f) => f.status === "confirmed").length;
  const completion =
    findingsCount === 0 ? 0 : Math.round((confirmed / findingsCount) * 100);

  return (
    <>
      {/* Confidence + AI hint — only useful once something is populated. */}
      {!isEmpty ? (
        <section className="flex flex-col gap-3 rounded-xl border border-card-border bg-card p-4 md:flex-row md:items-center md:gap-6">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Gauge className="size-5 shrink-0 text-warning" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-sm font-semibold">
                {dimension.label} Confidence
              </span>
              <div className="flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full transition-[width] duration-500",
                      completion >= 70
                        ? "bg-success"
                        : completion >= 40
                        ? "bg-warning"
                        : "bg-destructive"
                    )}
                    style={{ width: `${completion}%` }}
                  />
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-warning">
                  {completion}%
                </span>
              </div>
            </div>
          </div>
          {dimension.aiPrompt ? (
            <div className="flex items-start gap-2 border-t border-border pt-3 md:max-w-sm md:border-l md:border-t-0 md:pl-6 md:pt-0">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
              <p className="text-xs italic leading-relaxed text-muted-foreground">
                {dimension.aiPrompt}
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      {dimension.summary && !isEmpty ? (
        <section className="rounded-xl border border-card-border bg-card p-4">
          <p className="text-sm leading-relaxed text-foreground/90">
            {dimension.summary}
          </p>
        </section>
      ) : null}

      {isEmpty ? (
        <DimensionEmptyState
          dimensionId={dimension.id}
          dimensionLabel={dimension.label}
        />
      ) : (
        <>
          <AriadCorrectionLog dimensionId={dimension.id} />
          <DimensionDetailsClient
            findings={merged}
            stakeholders={stakeholders}
            dependencyCount={dimension.dependencyCount ?? 0}
            dependenciesNeedInfo={dimension.dependenciesNeedInfo ?? 0}
          />
          {/* Keep partially-complete inputs accessible below the populated
              layout. Returns null when nothing's left to do. */}
          <DimensionEmptyState
            dimensionId={dimension.id}
            dimensionLabel={dimension.label}
            variant="more"
          />
        </>
      )}
    </>
  );
}
