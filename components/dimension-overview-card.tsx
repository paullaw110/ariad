"use client";

import Link from "next/link";
import {
  Building2,
  Database,
  GitBranch,
  ShieldCheck,
  Users as UsersIcon,
} from "lucide-react";

import { ConfidenceMeter, confidenceFromPercent } from "@/components/confidence-meter";
import { DimensionConnectorBadges } from "@/components/dimension-connector-badges";
import type { DiscoveryDimension } from "@/lib/discovery";
import {
  dimensionCoverage,
  findingsWithConfirmation,
  useDiscoveryState,
} from "@/lib/discovery-state";
import type { DimensionId } from "@/lib/section-state";

const DIMENSION_ICONS: Record<DimensionId, React.ComponentType<{ className?: string }>> = {
  technology: Database,
  data: GitBranch,
  process: Building2,
  people: UsersIcon,
  governance: ShieldCheck,
};

export function DimensionOverviewCard({
  outcomeId,
  dimension,
}: {
  outcomeId: string;
  dimension: DiscoveryDimension;
}) {
  const state = useDiscoveryState();
  const Icon = DIMENSION_ICONS[dimension.id];
  const live = findingsWithConfirmation(dimension, state);
  const openCount = live.filter((f) => f.effectiveConfirmation === "pending").length;
  const coverage = dimensionCoverage(dimension.id, state);

  return (
    <Link
      href={`/outcomes/${outcomeId}/discovery/${dimension.id}`}
      className="group flex flex-col gap-3 rounded-xl border border-card-border bg-card p-5 transition-colors hover:border-primary/40"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg border border-card-border bg-background/40 text-muted-foreground group-hover:text-foreground">
            <Icon className="size-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">{dimension.label}</h3>
            <p className="text-xs text-muted-foreground">
              {dimension.findings.length} finding
              {dimension.findings.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <ConfidenceMeter level={confidenceFromPercent(coverage)} size="sm" />
      </header>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {dimension.description}
      </p>
      <DimensionConnectorBadges dimensionId={dimension.id} />
      <footer className="flex items-center gap-2 pt-1">
        {openCount > 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-medium text-warning">
            {openCount} open
          </span>
        ) : (
          <span className="text-[10px] text-muted-foreground">
            All confirmed
          </span>
        )}
      </footer>
    </Link>
  );
}
