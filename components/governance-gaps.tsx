"use client";

import { useState } from "react";
import { ArrowRight, ShieldAlert, XCircle } from "lucide-react";

import type { DependencyRisk, GovernanceGap } from "@/lib/discovery";
import { cn } from "@/lib/utils";

export const GOV_SEVERITY: Record<DependencyRisk, string> = {
  high: "border-destructive/40 bg-destructive/10 text-destructive",
  medium: "border-warning/40 bg-warning/10 text-warning",
  low: "border-success/40 bg-success/10 text-success",
};

export function GovernanceGaps({ gaps }: { gaps: GovernanceGap[] }) {
  // One gap expanded at a time.
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (gaps.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <ShieldAlert className="size-4 text-destructive" />
        Identified Governance Gaps
      </h2>
      <ul className="flex flex-col gap-2">
        {gaps.map((gap) => (
          <li key={gap.id}>
            <GovGapRow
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

function GovGapRow({
  gap,
  expanded,
  onToggle,
}: {
  gap: GovernanceGap;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      data-gov-gap={gap.id}
      className={cn(
        "rounded-lg border bg-card transition-colors",
        expanded ? "border-primary/40" : "border-card-border"
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full flex-col gap-1.5 rounded-lg px-4 py-3 text-left transition-colors hover:bg-card/80"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-medium">
            <XCircle className="size-4 shrink-0 text-destructive" />
            {gap.area}
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium capitalize",
              GOV_SEVERITY[gap.severity]
            )}
          >
            {gap.severity}
          </span>
        </div>
        <p
          className={cn(
            "pl-6 text-xs text-muted-foreground",
            expanded ? "" : "line-clamp-1"
          )}
        >
          {gap.description}
        </p>
      </button>

      {expanded ? (
        <div className="flex flex-col gap-3 px-4 pb-3 pl-10">
          <div className="rounded-md border border-destructive/20 bg-destructive/[0.05] px-3 py-2">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-destructive">
              Impact
            </div>
            <p className="text-xs leading-relaxed text-foreground/90">
              {gap.impact}
            </p>
          </div>
          <div className="flex items-start gap-2.5 rounded-md border border-card-border bg-background/40 px-3 py-2 text-xs leading-relaxed text-foreground/90">
            <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-primary" />
            <span>
              <span className="font-medium">Recommendation:</span>{" "}
              {gap.recommendation}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
