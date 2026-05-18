"use client";

import Link from "next/link";
import { ArrowRight, TrendingUp } from "lucide-react";

import {
  dimensionCoverage,
  overallConfidence,
  useDiscoveryState,
} from "@/lib/discovery-state";
import { DISCOVERY_DIMENSIONS, type DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

export function GapSnapshot({ outcomeId }: { outcomeId: string }) {
  const state = useDiscoveryState();
  const overallGap = 100 - overallConfidence(state);

  const perDimension = DISCOVERY_DIMENSIONS.map((d) => {
    const coverage = dimensionCoverage(d.id as DimensionId, state);
    return { id: d.id as DimensionId, label: d.label, gap: 100 - coverage };
  });
  const topDeltas = [...perDimension]
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 3);

  const overallTone =
    overallGap >= 60 ? "destructive" : overallGap >= 45 ? "warning" : "success";

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-card-border bg-card p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-warning/10 text-warning">
            <TrendingUp className="size-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Gap analysis
            </span>
            <h2 className="text-sm font-semibold">What&apos;s still missing</h2>
          </div>
        </div>
        <Link
          href={`/outcomes/${outcomeId}/discovery/gap`}
          className="inline-flex items-center gap-1 rounded-md border border-card-border bg-card/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          View full gap analysis
          <ArrowRight className="size-3" />
        </Link>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[auto_1fr] md:items-center">
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Overall gap
          </span>
          <p
            className={cn(
              "font-mono text-4xl font-semibold tabular-nums",
              overallTone === "destructive"
                ? "text-destructive"
                : overallTone === "warning"
                ? "text-warning"
                : "text-success"
            )}
          >
            {overallGap}%
          </p>
          <span className="text-[11px] text-muted-foreground">
            Aggregate across 5 dimensions
          </span>
        </div>
        <ul className="flex flex-col gap-2">
          {topDeltas.map((d) => (
            <li key={d.id} className="flex items-center gap-3">
              <span className="w-20 text-xs capitalize text-muted-foreground">
                {d.label}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full",
                    d.gap >= 60
                      ? "bg-destructive"
                      : d.gap >= 45
                      ? "bg-warning"
                      : "bg-success"
                  )}
                  style={{ width: `${d.gap}%` }}
                />
              </div>
              <span className="w-10 text-right font-mono text-xs tabular-nums text-foreground">
                {d.gap}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
