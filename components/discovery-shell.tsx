"use client";

import { DiscoveryStateProvider } from "@/lib/discovery-state";
import type { Connector } from "@/lib/connectors";
import type { CRFinding } from "@/lib/cr-findings";
import type { DiscoveryDimension } from "@/lib/discovery";

export function DiscoveryShell({
  initialConnectors,
  initialDimensions,
  initialCrFindings,
  children,
}: {
  initialConnectors: Connector[];
  initialDimensions: DiscoveryDimension[];
  initialCrFindings: CRFinding[];
  children: React.ReactNode;
}) {
  return (
    <DiscoveryStateProvider
      initialConnectors={initialConnectors}
      initialDimensions={initialDimensions}
      initialCrFindings={initialCrFindings}
    >
      {children}
    </DiscoveryStateProvider>
  );
}
