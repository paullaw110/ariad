"use client";

import { useState } from "react";
import { ArrowRight, Check, MessageSquare, ShieldAlert, Target } from "lucide-react";

import type { DependencyRisk, SystemDependency } from "@/lib/discovery";
import { cn } from "@/lib/utils";

export const RISK_BADGE: Record<DependencyRisk, { label: string; className: string }> = {
  high: {
    label: "high risk",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  medium: {
    label: "medium risk",
    className: "border-warning/40 bg-warning/10 text-warning",
  },
  low: {
    label: "low risk",
    className: "border-success/40 bg-success/10 text-success",
  },
};

export function SystemDependencies({
  dependencies,
}: {
  dependencies: SystemDependency[];
}) {
  // One expanded at a time.
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (dependencies.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">System Dependencies</h2>
      <ul className="flex flex-col gap-2">
        {dependencies.map((dep) => (
          <li key={dep.id}>
            <DependencyRow
              dep={dep}
              expanded={expandedId === dep.id}
              onToggle={() =>
                setExpandedId((cur) => (cur === dep.id ? null : dep.id))
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function DependencyRow({
  dep,
  expanded,
  onToggle,
}: {
  dep: SystemDependency;
  expanded: boolean;
  onToggle: () => void;
}) {
  const risk = RISK_BADGE[dep.risk];

  return (
    <div
      data-dependency={dep.id}
      className={cn(
        "rounded-lg border bg-card transition-colors",
        expanded ? "border-primary/40" : "border-card-border"
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left transition-colors hover:bg-card/80"
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <span className="truncate">{dep.from}</span>
            <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{dep.to}</span>
          </div>
          <span className="truncate text-xs text-muted-foreground">
            {dep.connection}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {dep.needsInfo ? (
            <span className="inline-flex items-center rounded-md border border-warning/40 bg-warning/10 px-2 py-0.5 text-[10px] font-medium text-warning">
              Needs info
            </span>
          ) : null}
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium",
              risk.className
            )}
          >
            {risk.label}
          </span>
        </div>
      </button>

      {expanded ? (
        <div className="flex flex-col gap-3 px-4 pb-3">
          <div className="rounded-lg border border-border bg-background/40 px-4 py-3">
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-medium uppercase tracking-wide text-destructive">
              <ShieldAlert className="size-3.5" />
              Risk Assessment
            </div>
            <p className="text-sm leading-relaxed text-foreground/90">
              {dep.riskAssessment}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-background/40 px-4 py-3">
            <div className="mb-1.5 flex items-center gap-2 text-[10px] font-medium uppercase tracking-wide text-success">
              <Target className="size-3.5" />
              Outcome Impact
            </div>
            <p className="text-sm leading-relaxed text-foreground/90">
              {dep.outcomeImpact}
            </p>
          </div>

          {dep.needsInfo ? (
            <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/[0.06] px-3 py-2 text-sm text-warning">
              <MessageSquare className="size-4 shrink-0" />
              Needs more info — ask the team to clarify this dependency.
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/[0.06] px-3 py-2 text-sm text-success">
              <Check className="size-4 shrink-0" />
              Information gathered — dependency is well understood.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
