"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { FeedbackThreadToast } from "@/components/feedback-thread-toast";
import { InspectorPanel } from "@/components/inspector-panel";
import { OutcomeContextBar } from "@/components/outcome-context-bar";
import { PhaseStrip } from "@/components/phase-strip";
import { WorkspaceRail } from "@/components/workspace-rail";
import { AriadChatProvider } from "@/lib/ariad-chat-store";
import type { OutcomeCollaboration } from "@/lib/collaboration";
import { FeedbackThreadsProvider } from "@/lib/feedback-threads-store";
import type { Outcome } from "@/lib/outcomes";
import { activePhase } from "@/lib/phases";
import { deriveActive } from "@/lib/section-state";

const INSPECTOR_KEY = "ariad.inspectorOpen";

export function OutcomeWorkspaceShell({
  outcome,
  collaboration,
  children,
}: {
  outcome: Outcome;
  collaboration: OutcomeCollaboration | undefined;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const active = deriveActive(pathname, outcome.id);
  const projectPhase = activePhase(
    outcome.phasesApproved,
    active.phase ?? undefined
  );

  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(INSPECTOR_KEY);
    if (stored !== null) setInspectorOpen(stored === "1");
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(INSPECTOR_KEY, inspectorOpen ? "1" : "0");
  }, [inspectorOpen, hydrated]);

  return (
    <FeedbackThreadsProvider>
      <AriadChatProvider>
      <div className="flex h-full min-h-0 flex-1 flex-col">
        <OutcomeContextBar
          outcome={outcome}
          projectPhase={projectPhase}
          inspectorOpen={inspectorOpen}
          onToggleInspector={() => setInspectorOpen((v) => !v)}
        />
        <PhaseStrip
          active={projectPhase}
          phasesApproved={outcome.phasesApproved}
        />
        <div className="flex min-h-0 flex-1">
          <WorkspaceRail outcomeId={outcome.id} activeItemId={active.itemId} />
          <div className="flex min-w-0 flex-1 flex-col overflow-y-auto px-6 py-6">
            {children}
          </div>
          {inspectorOpen ? (
            <InspectorPanel
              outcomeId={outcome.id}
              collaboration={collaboration}
              activeSection={active.itemId}
            />
          ) : null}
        </div>
        <FeedbackThreadToast />
      </div>
      </AriadChatProvider>
    </FeedbackThreadsProvider>
  );
}
