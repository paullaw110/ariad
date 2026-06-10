"use client";

import { AlertTriangle } from "lucide-react";

import type { AuditFinding } from "@/lib/discovery";
import { cn } from "@/lib/utils";

export function AuditFindings({ findings }: { findings: AuditFinding[] }) {
  if (findings.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Recent Audit Findings</h2>
      <ul className="flex flex-col gap-2">
        {findings.map((f) => {
          const high = f.severity === "high";
          return (
            <li
              key={f.id}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-4 py-3",
                high
                  ? "border-destructive/25 bg-destructive/[0.06]"
                  : "border-warning/25 bg-warning/[0.06]"
              )}
            >
              <AlertTriangle
                className={cn(
                  "size-4 shrink-0",
                  high ? "text-destructive" : "text-warning"
                )}
              />
              <span className="min-w-0 flex-1 truncate text-sm text-foreground/90">
                {f.finding}
              </span>
              <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
                {f.source}
              </span>
              <span className="shrink-0 font-mono text-xs text-muted-foreground/80">
                {f.date}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
