"use client";

import Link from "next/link";
import { ArrowRight, CircleAlert, Plug } from "lucide-react";

import { useDiscoveryState } from "@/lib/discovery-state";
import { cn } from "@/lib/utils";

export function ConnectorHealthStrip({ outcomeId }: { outcomeId: string }) {
  const state = useDiscoveryState();
  const total = state.connectors.length;
  const synced = state.connectors.filter((c) => c.status === "synced").length;
  const errored = state.connectors.filter((c) => c.status === "error").length;
  const pending = total - synced - errored;

  const lastSyncedRelative =
    state.connectors.find((c) => c.status === "synced" && c.lastSyncRelative)
      ?.lastSyncRelative ?? null;

  const needsAttention = errored + pending;

  return (
    <Link
      href={`/outcomes/${outcomeId}/discovery/connectors`}
      className={cn(
        "group flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3 transition-colors hover:border-primary/40",
        needsAttention > 0 ? "border-warning/30" : "border-card-border"
      )}
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
        <Plug className="size-4" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-wide text-muted-foreground">
          Sources
          <span className="text-muted-foreground/60">·</span>
          <span className="text-muted-foreground">
            {synced} of {total} synced
          </span>
          {lastSyncedRelative ? (
            <>
              <span className="text-muted-foreground/60">·</span>
              <span className="text-muted-foreground">
                last refresh {lastSyncedRelative}
              </span>
            </>
          ) : null}
        </div>
        <p className="text-sm font-medium text-foreground">
          {needsAttention === 0
            ? "All sources are syncing."
            : `${needsAttention} need${needsAttention === 1 ? "s" : ""} attention`}
        </p>
      </div>
      {needsAttention > 0 ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-medium text-warning">
          <CircleAlert className="size-3" />
          {needsAttention} pending
        </span>
      ) : null}
      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors group-hover:text-foreground">
        Configure
        <ArrowRight className="size-3" />
      </span>
    </Link>
  );
}
