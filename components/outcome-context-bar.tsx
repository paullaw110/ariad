"use client";

import Link from "next/link";
import { ArrowLeft, PanelRight } from "lucide-react";

import { useEffectivePhasesApproved } from "@/lib/feedback-threads-store";
import { type Outcome } from "@/lib/outcomes";
import {
  activePhase,
  getPhase,
  PHASES,
  PHASE_COUNT,
  type PhaseId,
} from "@/lib/phases";
import { cn } from "@/lib/utils";

export function OutcomeContextBar({
  outcome,
  projectPhase,
  inspectorOpen,
  onToggleInspector,
}: {
  outcome: Outcome;
  /** Phase the user has navigated to (URL-derived). Override may bump this. */
  projectPhase: PhaseId;
  inspectorOpen?: boolean;
  onToggleInspector?: () => void;
}) {
  const phasesApproved = useEffectivePhasesApproved(
    outcome.id,
    outcome.phasesApproved
  );
  // When override jumps phasesApproved past the navigated phase, fall back to
  // the override-driven active phase so the progress bar reflects sign-off.
  const effectiveActive = activePhase(phasesApproved, projectPhase);
  const activeIndex = PHASES.findIndex((p) => p.id === effectiveActive);
  const phase = getPhase(effectiveActive);
  const completed = phasesApproved >= PHASE_COUNT;

  return (
    <div className="flex h-[52px] shrink-0 items-center justify-between gap-4 border-b border-sidebar-border bg-card/40 px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          href="/"
          aria-label="Back to outcomes"
          className="flex size-7 shrink-0 items-center justify-center rounded-md border border-card-border bg-card/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
        </Link>
        <h1 className="truncate text-sm font-semibold text-foreground">
          {outcome.name}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="flex w-[170px] items-center gap-2">
          {PHASES.map((p, i) => {
            const isApproved = i < phasesApproved;
            const isActive = i === activeIndex && !completed;
            return (
              <div
                key={p.id}
                title={p.label}
                className={cn(
                  "h-1 flex-1 rounded-xs transition-colors",
                  isApproved
                    ? "bg-success"
                    : isActive
                    ? "bg-primary"
                    : "bg-muted"
                )}
              />
            );
          })}
        </div>
        <span className="text-xs text-muted-foreground">
          {completed ? (
            <span className="text-success">All phases approved</span>
          ) : (
            <>
              Phase{" "}
              <span className="text-foreground">{activeIndex + 1}</span> of{" "}
              {PHASE_COUNT}
            </>
          )}
        </span>
        {phase && !completed ? (
          <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
            {phase.label}
          </span>
        ) : null}
        {onToggleInspector ? (
          <button
            type="button"
            onClick={onToggleInspector}
            aria-label="Toggle inspector"
            aria-pressed={inspectorOpen}
            className={cn(
              "flex h-6 items-center gap-1 rounded-md border border-card-border px-2 text-xs font-medium transition-colors",
              inspectorOpen
                ? "bg-accent text-foreground"
                : "bg-card/40 text-foreground hover:bg-accent"
            )}
          >
            <PanelRight className="size-3" />
            Inspector
          </button>
        ) : null}
      </div>
    </div>
  );
}
