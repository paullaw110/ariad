"use client";

import { useMemo } from "react";

import { GapPanel } from "@/components/gap-panel";
import {
  dimensionCoverage,
  overallConfidence,
  useDiscoveryState,
} from "@/lib/discovery-state";
import type { OutcomeGap } from "@/lib/gap";
import { DISCOVERY_DIMENSIONS, type DimensionId } from "@/lib/section-state";

/**
 * Wraps GapPanel and overlays live-derived numbers from the discovery state
 * onto the seed gap. Per-dimension `gapPercent` rows and overall % update as
 * the user syncs connectors and confirms findings; row/scope copy stays from
 * the seed (those are editorial assertions, not derivable).
 */
export function LiveGapPanel({
  seed,
  outcomeId,
}: {
  seed: OutcomeGap;
  outcomeId: string;
}) {
  const state = useDiscoveryState();

  const live = useMemo<OutcomeGap>(() => {
    const dimensionGaps = Object.fromEntries(
      DISCOVERY_DIMENSIONS.map((d) => [
        d.id as DimensionId,
        100 - dimensionCoverage(d.id as DimensionId, state),
      ])
    ) as Record<DimensionId, number>;

    const overallGapPercent = 100 - overallConfidence(state);

    return {
      ...seed,
      dimensionGaps,
      overallGapPercent,
    };
  }, [seed, state]);

  return <GapPanel gap={live} outcomeId={outcomeId} />;
}
