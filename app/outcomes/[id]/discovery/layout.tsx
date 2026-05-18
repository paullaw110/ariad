import { notFound } from "next/navigation";

import { DiscoveryShell } from "@/components/discovery-shell";
import { getConnectors } from "@/lib/connectors";
import { CR_FINDINGS } from "@/lib/cr-findings";
import { getDiscovery } from "@/lib/discovery";
import { getOutcome } from "@/lib/outcomes";

export default async function DiscoveryLayout({
  params,
  children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const { id } = await params;
  if (!getOutcome(id)) notFound();

  const connectors = getConnectors(id);
  const discovery = getDiscovery(id);

  return (
    <DiscoveryShell
      initialConnectors={connectors}
      initialDimensions={discovery?.dimensions ?? []}
      initialCrFindings={CR_FINDINGS}
    >
      {children}
    </DiscoveryShell>
  );
}
