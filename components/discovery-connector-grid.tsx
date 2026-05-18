"use client";

import { useState } from "react";
import {
  Calendar,
  Check,
  ChevronRight,
  Cloud,
  Database,
  GitBranch,
  Loader2,
  Server,
  ShieldCheck,
  Workflow,
  X,
} from "lucide-react";

import { useDiscoveryState } from "@/lib/discovery-state";
import {
  CATEGORY_LABEL,
  type Connector,
  type ConnectorCategory,
  type ConnectorField,
  type ConnectorSchedule,
} from "@/lib/connectors";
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

const CATEGORY_ACCENT: Record<ConnectorCategory, string> = {
  cloud: "text-sky-300/90",
  enterprise: "text-amber-300/90",
  database: "text-emerald-300/90",
  code: "text-violet-300/90",
  process: "text-rose-300/90",
  identity: "text-orange-300/90",
};

const SCHEDULE_LABEL: Record<ConnectorSchedule, string> = {
  manual: "Manual",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

const SCHEDULES: ConnectorSchedule[] = ["manual", "daily", "weekly", "monthly"];

export function DiscoveryConnectorGrid() {
  const state = useDiscoveryState();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [connectingId, setConnectingId] = useState<string | null>(null);

  function handleConnect(c: Connector) {
    setConnectingId(c.id);
    // Brief transitional state so the user sees "Connecting…" before the
    // card flips to Connected. Pure UI polish — no real async.
    window.setTimeout(() => {
      state.syncConnector(c.id);
      setConnectingId(null);
      setExpandedId(null);
    }, 700);
  }

  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {state.connectors.map((c) => (
        <li key={c.id}>
          <ConnectorTile
            connector={c}
            expanded={expandedId === c.id}
            connecting={connectingId === c.id}
            onToggle={() =>
              setExpandedId((prev) => (prev === c.id ? null : c.id))
            }
            onConnect={() => handleConnect(c)}
          />
        </li>
      ))}
    </ul>
  );
}

function ConnectorTile({
  connector,
  expanded,
  connecting,
  onToggle,
  onConnect,
}: {
  connector: Connector;
  expanded: boolean;
  connecting: boolean;
  onToggle: () => void;
  onConnect: () => void;
}) {
  const Icon = CATEGORY_ICON[connector.category];
  const accent = CATEGORY_ACCENT[connector.category];
  const isSynced = connector.status === "synced";

  return (
    <article
      data-connector={connector.id}
      data-connected={isSynced}
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border bg-card transition-colors",
        isSynced
          ? "border-success/30"
          : expanded
          ? "border-primary/40"
          : "border-card-border hover:border-card-border/70"
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-accent/20"
      >
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg border border-card-border bg-background/40",
            accent
          )}
        >
          <Icon className="size-5" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">{connector.name}</span>
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
              {CATEGORY_LABEL[connector.category]}
            </span>
          </div>
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {connector.description}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <StatusPill connector={connector} connecting={connecting} />
          <ChevronRight
            className={cn(
              "size-4 text-muted-foreground transition-transform",
              expanded && "rotate-90"
            )}
          />
        </div>
      </button>

      {expanded ? (
        <ConnectorOnboarding
          connector={connector}
          connecting={connecting}
          onCancel={onToggle}
          onConnect={onConnect}
        />
      ) : null}
    </article>
  );
}

function StatusPill({
  connector,
  connecting,
}: {
  connector: Connector;
  connecting: boolean;
}) {
  if (connecting) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
        <Loader2 className="size-3 animate-spin" />
        Connecting…
      </span>
    );
  }
  if (connector.status === "synced") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-medium text-success">
        <Check className="size-3" />
        Connected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
      Not connected
    </span>
  );
}

function ConnectorOnboarding({
  connector,
  connecting,
  onCancel,
  onConnect,
}: {
  connector: Connector;
  connecting: boolean;
  onCancel: () => void;
  onConnect: () => void;
}) {
  const isSynced = connector.status === "synced";
  const [schedule, setSchedule] = useState<ConnectorSchedule>(connector.schedule);

  return (
    <div className="flex flex-col gap-4 border-t border-border bg-background/40 p-4">
      <p className="text-xs leading-relaxed text-muted-foreground">
        {connector.description}{" "}
        {isSynced ? (
          <>Connected · last synced {connector.lastSyncRelative ?? "just now"}.</>
        ) : (
          <>We&apos;ll only request read-only access. Credentials are stored encrypted.</>
        )}
      </p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {connector.fields.map((f) => (
          <FieldInput key={f.id} field={f} />
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          Sync schedule
        </label>
        <div className="flex flex-wrap gap-1.5">
          {SCHEDULES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSchedule(s)}
              aria-pressed={schedule === s}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                schedule === s
                  ? "bg-primary/15 text-primary"
                  : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Calendar className="size-2.5" />
              {SCHEDULE_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-3" />
          {isSynced ? "Close" : "Cancel"}
        </button>
        {isSynced ? (
          <span className="inline-flex h-8 items-center gap-1.5 rounded-md bg-success/15 px-3 text-xs font-medium text-success">
            <Check className="size-3" />
            Connected
          </span>
        ) : (
          <button
            type="button"
            onClick={onConnect}
            disabled={connecting}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {connecting ? (
              <>
                <Loader2 className="size-3 animate-spin" />
                Connecting…
              </>
            ) : (
              <>
                <Check className="size-3" />
                Connect &amp; sync
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

function FieldInput({ field }: { field: ConnectorField }) {
  const [value, setValue] = useState(field.value ?? "");
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {field.label}
        </label>
        {field.kind === "secret" ? (
          <span className="text-[10px] text-muted-foreground/70">
            Encrypted at rest
          </span>
        ) : null}
      </div>
      <input
        type={field.kind === "secret" ? "password" : "text"}
        value={value}
        placeholder={field.placeholder}
        onChange={(e) => setValue(e.target.value)}
        className="h-8 w-full rounded-md border border-input bg-card/40 px-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />
    </div>
  );
}
