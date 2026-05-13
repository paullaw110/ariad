"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, Check, MessageSquare, X } from "lucide-react";

import { COLLABORATION } from "@/lib/collaboration";
import { OUTCOMES } from "@/lib/outcomes";
import { cn } from "@/lib/utils";

interface TrayItem {
  id: string;
  outcomeId: string;
  outcomeName: string;
  submittedBy: string;
  summary: string;
  when: string;
  kind: "pending" | "accepted" | "rejected";
}

function buildItems(): TrayItem[] {
  const items: TrayItem[] = [];
  for (const o of OUTCOMES) {
    const collab = COLLABORATION[o.id];
    if (!collab) continue;
    for (const f of collab.feedback) {
      items.push({
        id: `${o.id}:${f.id}`,
        outcomeId: o.id,
        outcomeName: o.name,
        submittedBy: f.submittedBy,
        summary: f.summary,
        when: f.submittedRelative,
        kind:
          f.status === "pending"
            ? "pending"
            : f.status === "accepted"
            ? "accepted"
            : "rejected",
      });
    }
  }
  return items.slice(0, 5);
}

export function ActivityTray() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const items = buildItems();
  const pendingCount = items.filter((i) => i.kind === "pending").length;

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Activity"
        aria-expanded={open}
        className={cn(
          "relative flex h-8 w-8 items-center justify-center rounded-md transition-colors",
          open
            ? "bg-accent text-sidebar-foreground"
            : "text-sidebar-foreground/70 hover:bg-accent hover:text-sidebar-foreground"
        )}
      >
        <Bell className="size-4" />
        {pendingCount > 0 ? (
          <span className="absolute right-1 top-1 flex size-2 items-center justify-center rounded-full bg-warning" />
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-10 z-50 w-[340px] overflow-hidden rounded-lg border border-card-border bg-popover shadow-lg">
          <header className="flex items-center justify-between border-b border-border px-3 py-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">
                Recent activity
              </span>
              {pendingCount > 0 ? (
                <span className="rounded-full bg-warning/15 px-1.5 text-[10px] font-medium text-warning">
                  {pendingCount} pending
                </span>
              ) : null}
            </div>
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
              All outcomes
            </span>
          </header>

          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              No activity yet.
            </p>
          ) : (
            <ul className="max-h-[320px] overflow-y-auto py-1">
              {items.map((it) => (
                <li key={it.id}>
                  <Link
                    href={`/outcomes/${it.outcomeId}/activity`}
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-2 px-3 py-2 transition-colors hover:bg-accent/40"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                        it.kind === "pending"
                          ? "bg-warning/15 text-warning"
                          : it.kind === "accepted"
                          ? "bg-success/15 text-success"
                          : "bg-destructive/15 text-destructive"
                      )}
                    >
                      {it.kind === "pending" ? (
                        <MessageSquare className="size-3" />
                      ) : it.kind === "accepted" ? (
                        <Check className="size-3" />
                      ) : (
                        <X className="size-3" />
                      )}
                    </span>
                    <div className="flex flex-col">
                      <p className="text-xs leading-snug">
                        <span className="font-medium">{it.submittedBy}</span>
                        <span className="text-muted-foreground"> · {it.summary}</span>
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {it.outcomeName} · {it.when}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <footer className="border-t border-border bg-background/40 px-3 py-2">
            <Link
              href={`/outcomes/${items[0]?.outcomeId ?? "enterprise-data-migration"}/activity`}
              onClick={() => setOpen(false)}
              className="text-xs text-primary hover:underline"
            >
              View all activity →
            </Link>
          </footer>
        </div>
      ) : null}
    </div>
  );
}
