"use client";

import Link from "next/link";
import { PanelRight } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/status-badge";
import { getLifecycle, getProgress, type Outcome } from "@/lib/outcomes";
import { getPhase, type PhaseId } from "@/lib/phases";
import { cn } from "@/lib/utils";

export function OutcomeContextBar({
  outcome,
  projectPhase,
  inspectorOpen,
  onToggleInspector,
}: {
  outcome: Outcome;
  /** Current project phase id (data-driven). */
  projectPhase: PhaseId;
  inspectorOpen?: boolean;
  onToggleInspector?: () => void;
}) {
  const initials = outcome.ownerName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);
  const lifecycle = getLifecycle(outcome);
  const progress = getProgress(outcome);
  const phase = getPhase(projectPhase);

  return (
    <div className="flex h-[52px] shrink-0 items-center justify-between gap-4 border-b border-sidebar-border bg-card/40 px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/" className="text-xs text-muted-foreground hover:text-foreground">
          Outcomes
        </Link>
        <span className="text-muted-foreground/40">/</span>
        <Link
          href={`/outcomes/${outcome.id}`}
          className="truncate text-sm font-semibold text-foreground hover:underline"
        >
          {outcome.name}
        </Link>
        <span className="text-muted-foreground/40">·</span>
        <StatusBadge lifecycle={lifecycle} />
        <span className="text-muted-foreground/40">·</span>
        <div className="flex items-center gap-2">
          <Avatar size="sm" className="size-6">
            <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
          </Avatar>
          <span className="text-xs text-muted-foreground">
            {outcome.ownerName}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="h-1 w-32 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full",
                lifecycle === "completed" ? "bg-success" : "bg-primary"
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {progress}%
          </span>
          {phase && lifecycle !== "completed" ? (
            <span className="text-xs text-muted-foreground">
              · <span className="text-foreground">{phase.label}</span>
            </span>
          ) : null}
        </div>
        {onToggleInspector ? (
          <button
            type="button"
            onClick={onToggleInspector}
            aria-label="Toggle inspector"
            aria-pressed={inspectorOpen}
            className={cn(
              "flex h-7 items-center gap-1.5 rounded-md border border-card-border px-2 text-xs transition-colors",
              inspectorOpen
                ? "bg-accent text-foreground"
                : "bg-card/40 text-muted-foreground hover:text-foreground"
            )}
          >
            <PanelRight className="size-3.5" />
            Inspector
          </button>
        ) : null}
      </div>
    </div>
  );
}
