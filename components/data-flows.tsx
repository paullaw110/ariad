"use client";

import { ArrowRight, Lock } from "lucide-react";

import type { DataFlow } from "@/lib/discovery";

export function DataFlows({ dataFlows }: { dataFlows: DataFlow[] }) {
  if (dataFlows.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Data Flows</h2>
      <ul className="flex flex-col gap-2">
        {dataFlows.map((flow) => (
          <li key={flow.id}>
            <DataFlowRow flow={flow} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function DataFlowRow({ flow }: { flow: DataFlow }) {
  return (
    <div className="grid grid-cols-[minmax(0,1.4fr)_5rem_minmax(0,1fr)_auto] items-center gap-x-4 rounded-lg border border-card-border bg-card px-4 py-3">
      {/* from → to */}
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <span className="truncate text-muted-foreground">{flow.from}</span>
        <ArrowRight className="size-3.5 shrink-0 text-muted-foreground/60" />
        <span className="truncate font-medium">{flow.to}</span>
      </div>

      <span className="truncate text-xs text-muted-foreground">
        {flow.frequency}
      </span>
      <span className="truncate text-xs text-muted-foreground">
        {flow.method}
      </span>

      <div className="flex items-center justify-end gap-2">
        <span className="whitespace-nowrap font-mono text-xs text-muted-foreground">
          {flow.volume}
        </span>
        {flow.sensitive ? (
          <Lock
            className="size-3.5 shrink-0 text-destructive"
            aria-label="Carries sensitive data"
          />
        ) : (
          // Spacer keeps the volume column aligned across rows.
          <span className="size-3.5 shrink-0" aria-hidden />
        )}
      </div>
    </div>
  );
}
