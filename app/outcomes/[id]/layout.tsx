import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { OutcomeWorkspaceShell } from "@/components/outcome-workspace-shell";
import { getCollaboration } from "@/lib/collaboration";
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

  return (
    <AppShell activeSidebar="outcomes">
      <OutcomeWorkspaceShell outcome={outcome} collaboration={collaboration}>
        {children}
      </OutcomeWorkspaceShell>
    </AppShell>
  );
}
