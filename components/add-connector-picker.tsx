"use client";

import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  Database,
  GitBranch,
  Plug,
  Plus,
  Server,
  ShieldCheck,
  Workflow,
} from "lucide-react";

import {
  CATEGORY_LABEL,
  type Connector,
  type ConnectorCategory,
} from "@/lib/connectors";
import { useDiscoveryState, VENDOR_MAP } from "@/lib/discovery-state";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const CONNECTOR_ICON: Record<
  ConnectorCategory,
  React.ComponentType<{ className?: string }>
> = {
  cloud: Cloud,
  enterprise: Server,
  database: Database,
  code: GitBranch,
  process: Workflow,
  identity: ShieldCheck,
};

/**
 * "Add Connector" button + popover for the empty-state header. Lists every
 * catalog connector NOT already in VENDOR_MAP[dim] ∪ adHocSources[dim].
 * Selecting one calls `addAdHocSource(dim, vendor)` and the parent surfaces
 * a new ConnectorInputCard for it.
 */
export function AddConnectorPicker({
  dimensionId,
}: {
  dimensionId: DimensionId;
}) {
  const state = useDiscoveryState();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const recommended = new Set(VENDOR_MAP[dimensionId] ?? []);
  const adHoc = new Set(state.adHocSources.get(dimensionId) ?? []);
  const available = state.connectors.filter(
    (c) => !recommended.has(c.vendor) && !adHoc.has(c.vendor)
  );

  function handlePick(c: Connector) {
    state.addAdHocSource(dimensionId, c.vendor);
    setOpen(false);
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="inline-flex items-center gap-1.5 rounded-md border border-card-border bg-card/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent/40"
      >
        <Plug className="size-3.5" />
        Add Connector
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label="Available connectors"
          className="absolute right-0 top-full z-10 mt-1.5 flex w-72 flex-col gap-0.5 rounded-lg border border-card-border bg-card p-1.5 shadow-xl"
        >
          {available.length === 0 ? (
            <p className="px-2 py-3 text-center text-xs text-muted-foreground">
              All catalog connectors are already attached to this dimension.
            </p>
          ) : (
            <>
              <p className="px-2 py-1 text-[10px] uppercase tracking-wide text-muted-foreground/70">
                Attach a source not in the default set
              </p>
              <ul className="flex flex-col gap-0.5">
                {available.map((c) => {
                  const Icon = CONNECTOR_ICON[c.category];
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => handlePick(c)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-accent/40"
                        )}
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-card-border bg-background/40 text-muted-foreground">
                          <Icon className="size-3.5" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-xs font-medium">
                            {c.name}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {CATEGORY_LABEL[c.category]}
                          </span>
                        </span>
                        <Plus className="size-3 text-muted-foreground" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
