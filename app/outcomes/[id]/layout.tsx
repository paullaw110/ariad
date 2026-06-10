import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { DiscoveryShell } from "@/components/discovery-shell";
import { OutcomeWorkspaceShell } from "@/components/outcome-workspace-shell";
import { getCollaboration } from "@/lib/collaboration";
import { getConnectors } from "@/lib/connectors";
import { CR_FINDINGS } from "@/lib/cr-findings";
import { getDiscovery } from "@/lib/discovery";
import { FindingConversationProvider } from "@/lib/finding-conversation-store";
import { getOutcome } from "@/lib/outcomes";

export default async function OutcomeLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const outcome = getOutcome(id);
  if (!outcome) notFound();
  const collaboration = getCollaboration(id);
  const connectors = getConnectors(id);
  const discovery = getDiscovery(id);

  return (
    <AppShell activeSidebar="outcomes">
      <DiscoveryShell
        outcomeId={id}
        initialConnectors={connectors}
        initialDimensions={discovery?.dimensions ?? []}
        initialCrFindings={CR_FINDINGS}
      >
        <FindingConversationProvider outcomeId={id}>
          <OutcomeWorkspaceShell outcome={outcome} collaboration={collaboration}>
            {children}
          </OutcomeWorkspaceShell>
        </FindingConversationProvider>
      </DiscoveryShell>
    </AppShell>
  );
}
