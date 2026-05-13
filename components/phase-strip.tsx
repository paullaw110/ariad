"use client";

import { PHASES, PHASE_COUNT, type PhaseId } from "@/lib/phases";
import { cn } from "@/lib/utils";

export function PhaseStrip({
  active,
  phasesApproved,
}: {
  /** The phase the project is currently working on (data-driven). */
  active: PhaseId;
  /** How many phases have been approved (0..PHASE_COUNT). */
  phasesApproved: number;
}) {
  const activeIndex = PHASES.findIndex((p) => p.id === active);
  const activePhase = PHASES[activeIndex];
  const completed = phasesApproved >= PHASE_COUNT;
  const nextPhase = PHASES[activeIndex + 1];

  return (
    <div className="flex shrink-0 flex-col gap-1 border-b border-sidebar-border bg-card/20 px-6 py-2">
      <div className="flex items-center gap-1">
        {PHASES.map((p, i) => {
          const isApproved = i < phasesApproved;
          const isActive = i === activeIndex && !completed;
          return (
            <div
              key={p.id}
              className={cn(
                "h-[6px] flex-1 rounded-full transition-colors",
                isApproved
                  ? "bg-success"
                  : isActive
                  ? "bg-primary"
                  : "bg-muted"
              )}
              title={p.label}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wide text-muted-foreground">
        <span>
          {completed ? (
            <>
              <span className="text-success">All phases approved</span>
            </>
          ) : (
            <>
              Phase <span className="text-foreground">{activeIndex + 1}</span> of{" "}
              {PHASE_COUNT} ·{" "}
              <span className="text-foreground">{activePhase?.label}</span>
            </>
          )}
        </span>
        <span>
          {completed
            ? `${phasesApproved}/${PHASE_COUNT} approved`
            : nextPhase
            ? `Next: ${nextPhase.label}`
            : "Final phase"}
        </span>
      </div>
    </div>
  );
}
