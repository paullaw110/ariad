"use client";

import Link from "next/link";
import {
  AlertCircle,
  Check,
  Clock,
  Cloud,
  Database,
  GitBranch,
  Plug,
  Server,
  ShieldCheck,
  Workflow,
} from "lucide-react";

import type { Connector, ConnectorCategory, ConnectorStatus } from "@/lib/connectors";
import {
  isConnectorPrimary,
  useDiscoveryState,
  VENDOR_MAP,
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

const STATUS_META: Record<
  ConnectorStatus,
  { label: string; tone: "success" | "warning" | "muted" | "destructive"; Icon: React.ComponentType<{ className?: string }> }
> = {
  synced: { label: "Synced", tone: "success", Icon: Check },
  pending_first_sync: { label: "Syncing", tone: "warning", Icon: Clock },
  configured: { label: "Not connected", tone: "muted", Icon: Plug },
  error: { label: "Error", tone: "destructive", Icon: AlertCircle },
};

const TONE_CLASS: Record<"success" | "warning" | "muted" | "destructive", string> = {
  success: "border-success/30 bg-success/10 text-success",
  warning: "border-warning/30 bg-warning/10 text-warning",
  muted: "border-card-border bg-muted/40 text-muted-foreground",
  destructive: "border-destructive/30 bg-destructive/10 text-destructive",
};

/**
 * "Recommended vs all" sources panel for a dim page. Lists every recommended
 * vendor for the dim with its current connector status (synced / syncing / not
 * connected / error) so the user can see at a glance what the AI is and isn't
 * pulling from. Source-light dims (interview-driven) fall back to a single
 * info chip.
 */
export function DimensionSourcesStrip({
  outcomeId,
  dimensionId,
}: {
  outcomeId: string;
  dimensionId: DimensionId;
}) {
  const state = useDiscoveryState();
  const recommended = VENDOR_MAP[dimensionId] ?? [];
  const primary = isConnectorPrimary(dimensionId);

  // Source-light dim — evidence comes from interviews + review.
  if (recommended.length === 0 || !primary) {
    return (
      <section
        aria-label="Sources"
        className="flex flex-wrap items-center gap-2 rounded-lg border border-card-border bg-card/40 px-3 py-2"
      >
        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground/70">
          <Plug className="size-3" />
          Sources
        </span>
        <span className="text-xs text-muted-foreground">
          Source-light — evidence comes from interviews &amp; review.
        </span>
        <Link
          href={`/outcomes/${outcomeId}/discovery/connectors`}
          className="ml-auto inline-flex items-center gap-1 rounded-full border border-card-border bg-card/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          Configure sources
        </Link>
      </section>
    );
  }

  // Build a per-vendor row: the connector if it exists in state, plus the
  // recommended vendor label even if no connector entry exists yet.
  const rows = recommended.map((vendor) => {
    const connector = state.connectors.find((c) => c.vendor === vendor);
    return { vendor, connector };
  });

  const syncedCount = rows.filter((r) => r.connector?.status === "synced").length;

  return (
    <section
      aria-label="Sources"
      className="flex flex-col gap-2 rounded-lg border border-card-border bg-card/40 p-3"
    >
      <header className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wide text-muted-foreground/70">
          <Plug className="size-3" />
          Recommended sources
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
            {syncedCount}/{rows.length} synced
          </span>
          <Link
            href={`/outcomes/${outcomeId}/discovery/connectors`}
            className="inline-flex items-center gap-1 rounded-full border border-card-border bg-card/40 px-2 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            Configure
          </Link>
        </div>
      </header>
      <ul className="flex flex-wrap items-center gap-1.5">
        {rows.map(({ vendor, connector }) => (
          <li key={vendor}>
            <SourceChip vendor={vendor} connector={connector} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function SourceChip({
  vendor,
  connector,
}: {
  vendor: string;
  connector: Connector | undefined;
}) {
  // No connector at all — render as "Not connected" placeholder.
  const status = connector?.status ?? "configured";
  const meta = STATUS_META[status];
  const StatusIcon = meta.Icon;
  const VendorIcon = connector ? CATEGORY_ICON[connector.category] : Plug;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        TONE_CLASS[meta.tone]
      )}
      title={meta.label}
    >
      <VendorIcon className="size-3 opacity-80" />
      <span>{vendor}</span>
      <span className="inline-flex items-center gap-0.5 border-l border-current/30 pl-1.5 text-[10px] opacity-90">
        <StatusIcon className="size-2.5" />
        {meta.label}
      </span>
    </span>
  );
}
