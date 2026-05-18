"use client";

import {
  Cloud,
  Database,
  GitBranch,
  Plug,
  Server,
  ShieldCheck,
  Workflow,
} from "lucide-react";

import type { ConnectorCategory } from "@/lib/connectors";
import {
  connectorsForDimension,
  isConnectorPrimary,
  useDiscoveryState,
} from "@/lib/discovery-state";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const CATEGORY_ICON: Record<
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

export function DimensionConnectorBadges({
  dimensionId,
  size = "sm",
}: {
  dimensionId: DimensionId;
  size?: "sm" | "md";
}) {
  const state = useDiscoveryState();
  const connectors = connectorsForDimension(dimensionId, state);

  if (connectors.length === 0) {
    const primary = isConnectorPrimary(dimensionId);
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
          primary
            ? "bg-warning/10 text-warning/90"
            : "bg-muted/40 text-muted-foreground/60",
          size === "sm" ? "text-[10px]" : "text-xs"
        )}
      >
        <Plug className={cn(size === "sm" ? "size-2.5" : "size-3")} />
        {primary
          ? "No sources synced"
          : "Source-light · evidence from interviews & review"}
      </span>
    );
  }

  return (
    <ul className="flex flex-wrap items-center gap-1">
      {connectors.map((c) => {
        const Icon = CATEGORY_ICON[c.category];
        return (
          <li key={c.id}>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2 py-0.5 font-medium text-success",
                size === "sm" ? "text-[10px]" : "text-xs"
              )}
            >
              <Icon className={cn(size === "sm" ? "size-2.5" : "size-3")} />
              {c.vendor}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
