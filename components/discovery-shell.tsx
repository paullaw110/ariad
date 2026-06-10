"use client";

import { DiscoveryStateProvider } from "@/lib/discovery-state";
import type { Connector } from "@/lib/connectors";
import type { CRFinding } from "@/lib/cr-findings";
import type { DiscoveryDimension } from "@/lib/discovery";

export function DiscoveryShell({
  outcomeId,
  initialConnectors,
  initialDimensions,
  initialCrFindings,
  children,
}: {
  outcomeId: string;
  initialConnectors: Connector[];
  initialDimensions: DiscoveryDimension[];
  initialCrFindings: CRFinding[];
  children: React.ReactNode;
}) {
  return (
    <DiscoveryStateProvider
      outcomeId={outcomeId}
      initialConnectors={initialConnectors}
      initialDimensions={initialDimensions}
      initialCrFindings={initialCrFindings}
    >
      {children}
    </DiscoveryStateProvider>
  );
}
