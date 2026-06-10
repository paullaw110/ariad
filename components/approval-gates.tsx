"use client";

import { Lock } from "lucide-react";

import type { ApprovalGate } from "@/lib/discovery";

export function ApprovalGates({ gates }: { gates: ApprovalGate[] }) {
  if (gates.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Approval Gates</h2>
      <ul className="flex flex-col gap-2">
        {gates.map((gate) => (
          <li
            key={gate.id}
            className="flex items-center gap-4 rounded-lg border border-card-border bg-card px-4 py-3"
          >
            <span className="flex min-w-0 flex-1 items-center gap-2.5 text-sm font-medium">
              <Lock className="size-4 shrink-0 text-primary" />
              <span className="truncate">{gate.name}</span>
            </span>
            <span className="hidden w-36 shrink-0 truncate text-xs text-muted-foreground sm:block">
              {gate.owner}
            </span>
            <span className="hidden w-20 shrink-0 text-xs text-muted-foreground sm:block">
              {gate.duration}
            </span>
            <span className="inline-flex shrink-0 items-center rounded-md border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-[10px] font-medium text-destructive">
              {gate.status}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
