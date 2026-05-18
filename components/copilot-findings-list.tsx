"use client";

import Link from "next/link";
import { Bot } from "lucide-react";

import type { CopilotFindingItem } from "@/lib/copilot-findings";

export function CopilotFindingsList({
  items,
  outcomeId,
}: {
  items: CopilotFindingItem[];
  outcomeId: string;
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-border bg-background/30 px-3 py-6 text-center">
        <div className="flex size-7 items-center justify-center rounded-full bg-muted">
          <Bot className="size-4 text-muted-foreground" />
        </div>
        <p className="text-xs font-medium">No Ariad suggestions</p>
        <p className="text-[10px] text-muted-foreground">
          Ariad will surface findings here as connectors return data.
        </p>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {items.map(({ finding, dimensionLabel, dimensionId }) => (
        <li
          key={finding.id}
          className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3"
        >
          <header className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
              <Bot className="size-2.5" />
              Ariad · {dimensionLabel}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {finding.updatedRelative}
            </span>
          </header>
          <p className="text-xs font-medium leading-snug">{finding.title}</p>
          <p className="line-clamp-2 text-[11px] text-muted-foreground">
            {finding.description}
          </p>
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              className="rounded-md px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              Dismiss
            </button>
            <Link
              href={`/outcomes/${outcomeId}/discovery/${dimensionId}`}
              className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Open in {dimensionLabel}
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
