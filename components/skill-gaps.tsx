"use client";

import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Clock,
  GraduationCap,
  Lightbulb,
} from "lucide-react";

import type { DependencyRisk, SkillGap } from "@/lib/discovery";
import { cn } from "@/lib/utils";

export const SKILL_SEVERITY: Record<DependencyRisk, string> = {
  high: "border-destructive/40 bg-destructive/10 text-destructive",
  medium: "border-warning/40 bg-warning/10 text-warning",
  low: "border-success/40 bg-success/10 text-success",
};

export function SkillGaps({ skillGaps }: { skillGaps: SkillGap[] }) {
  // One remediation plan open at a time.
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (skillGaps.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <GraduationCap className="size-4 text-primary" />
        Skill Gap Analysis &amp; Remediation Plan
      </h2>
      <ul className="flex flex-col gap-2">
        {skillGaps.map((gap) => (
          <li key={gap.id}>
            <SkillGapRow
              gap={gap}
              expanded={expandedId === gap.id}
              onToggle={() =>
                setExpandedId((cur) => (cur === gap.id ? null : gap.id))
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function SkillGapRow({
  gap,
  expanded,
  onToggle,
}: {
  gap: SkillGap;
  expanded: boolean;
  onToggle: () => void;
}) {
  const hasPlan = Boolean(gap.remediation);

  return (
    <div
      data-skill-gap={gap.id}
      className={cn(
        "rounded-lg border bg-card transition-colors",
        expanded ? "border-primary/40" : "border-card-border"
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        disabled={!hasPlan}
        aria-expanded={expanded}
        className={cn(
          "flex w-full flex-col gap-2.5 rounded-lg px-4 py-3 text-left",
          hasPlan && "transition-colors hover:bg-card/80"
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">{gap.skill}</span>
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium capitalize",
              SKILL_SEVERITY[gap.severity]
            )}
          >
            {gap.severity}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <GapBar current={gap.current} target={gap.target} />
          <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums">
            <span className="text-teal-400">{gap.current}%</span>
            <span className="text-muted-foreground/60">→</span>
            <span className="text-foreground">{gap.target}%</span>
          </span>
        </div>
      </button>

      {expanded && gap.remediation ? (
        <div className="px-3 pb-3">
          <div className="flex flex-col gap-3 rounded-lg border border-primary/20 bg-primary/[0.04] p-4">
            <header className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-primary">
              <Lightbulb className="size-3.5" />
              Remediation Plan
            </header>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-sm">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <BookOpen className="size-3.5" />
                Approach:{" "}
                <span className="font-medium text-foreground">
                  {gap.remediation.approach}
                </span>
              </span>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Clock className="size-3.5" />
                Timeline:{" "}
                <span className="font-medium text-foreground">
                  {gap.remediation.timeline}
                </span>
              </span>
            </div>
            <ul className="flex flex-col gap-2">
              {gap.remediation.actions.map((action, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 rounded-md border border-card-border bg-background/40 px-3 py-2 text-sm text-foreground/90"
                >
                  <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Capability bar on a 0–100 scale: teal fills the team's current level, and a
 * marker pins the target they need to reach. The gap is the empty distance
 * between the fill and the marker.
 */
export function GapBar({ current, target }: { current: number; target: number }) {
  const cur = Math.min(100, Math.max(0, current));
  const tgt = Math.min(100, Math.max(0, target));
  return (
    <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-muted/40">
      <div
        className="absolute inset-y-0 left-0 rounded-full bg-teal-400"
        style={{ width: `${cur}%` }}
      />
      <div
        className="absolute inset-y-0 w-0.5 bg-foreground/70"
        style={{ left: `calc(${tgt}% - 1px)` }}
        aria-hidden
      />
    </div>
  );
}
