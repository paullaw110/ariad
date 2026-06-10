"use client";

import { useState } from "react";
import { Scale } from "lucide-react";

import type { ComplianceFramework, ComplianceStatus } from "@/lib/discovery";
import { cn } from "@/lib/utils";

export const COMPLIANCE_STATUS: Record<
  ComplianceStatus,
  { label: string; className: string }
> = {
  compliant: { label: "Compliant", className: "border-success/40 bg-success/10 text-success" },
  partial: { label: "Partial", className: "border-warning/40 bg-warning/10 text-warning" },
  "non-compliant": {
    label: "Non-Compliant",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
};

export function ComplianceFrameworks({
  frameworks,
}: {
  frameworks: ComplianceFramework[];
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (frameworks.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Compliance Frameworks</h2>
      <ul className="flex flex-col gap-2">
        {frameworks.map((fw) => (
          <li key={fw.id}>
            <FrameworkRow
              framework={fw}
              expanded={expandedId === fw.id}
              onToggle={() =>
                setExpandedId((cur) => (cur === fw.id ? null : fw.id))
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function FrameworkRow({
  framework,
  expanded,
  onToggle,
}: {
  framework: ComplianceFramework;
  expanded: boolean;
  onToggle: () => void;
}) {
  const status = COMPLIANCE_STATUS[framework.status];

  return (
    <div
      data-compliance={framework.id}
      className={cn(
        "rounded-lg border bg-card transition-colors",
        expanded ? "border-primary/40" : "border-card-border"
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 rounded-lg px-4 py-3 text-left transition-colors hover:bg-card/80"
      >
        <div className="flex min-w-0 items-start gap-3">
          <Scale className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-semibold leading-tight">{framework.name}</span>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="truncate">{framework.scope}</span>
              <span className="text-muted-foreground/50">·</span>
              <span>{framework.controls} controls</span>
              <span className="text-muted-foreground/50">·</span>
              <span className="text-destructive">{framework.gaps} gaps</span>
            </div>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-[10px] font-medium",
            status.className
          )}
        >
          {status.label}
        </span>
      </button>

      {expanded ? (
        <div className="px-4 pb-3 pl-11">
          <p className="rounded-md border border-card-border bg-background/40 px-3 py-2 text-xs leading-relaxed text-foreground/90">
            {framework.notes}
          </p>
        </div>
      ) : null}
    </div>
  );
}
