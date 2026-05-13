"use client";

import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  CircleDashed,
  Plug,
  Plus,
  RefreshCw,
} from "lucide-react";

import {
  type Connector,
  type ConnectorField,
  type ConnectorSchedule,
  type ConnectorStatus,
} from "@/lib/connectors";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<
  ConnectorStatus,
  { label: string; className: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  synced: {
    label: "Synced",
    className: "bg-success/15 text-success",
    Icon: Check,
  },
  pending_first_sync: {
    label: "Pending first sync",
    className: "bg-primary/15 text-primary",
    Icon: CircleDashed,
  },
  configured: {
    label: "Configured",
    className: "bg-muted text-muted-foreground",
    Icon: Check,
  },
  error: {
    label: "Error",
    className: "bg-destructive/15 text-destructive",
    Icon: AlertCircle,
  },
};

const SCHEDULE_LABEL: Record<ConnectorSchedule, string> = {
  manual: "Manual",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

const SCHEDULES: ConnectorSchedule[] = ["manual", "daily", "weekly", "monthly"];

export function ConnectorsClient({ initial }: { initial: Connector[] }) {
  const [connectors, setConnectors] = useState<Connector[]>(initial);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  function updateConnector(id: string, patch: Partial<Connector>) {
    setConnectors((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  }

  function updateField(connectorId: string, fieldId: string, value: string) {
    setConnectors((prev) =>
      prev.map((c) =>
        c.id === connectorId
          ? {
              ...c,
              fields: c.fields.map((f) =>
                f.id === fieldId ? { ...f, value } : f
              ),
            }
          : c
      )
    );
  }

  function addConnector() {
    const id = `connector-${Date.now().toString(36).slice(-5)}`;
    const newConnector: Connector = {
      id,
      name: "New connector",
      vendor: "Untitled",
      description: "Describe what this connector ingests.",
      schedule: "manual",
      status: "configured",
      fields: [],
    };
    setConnectors((prev) => [...prev, newConnector]);
    setExpandedId(id);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {connectors.length} connector{connectors.length === 1 ? "" : "s"}{" "}
          configured for this outcome
        </p>
        <button
          type="button"
          onClick={addConnector}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Plus className="size-3.5" />
          Add connector
        </button>
      </div>

      <ul className="flex flex-col gap-3">
        {connectors.map((c) => (
          <ConnectorCard
            key={c.id}
            connector={c}
            expanded={expandedId === c.id}
            onToggle={() =>
              setExpandedId((prev) => (prev === c.id ? null : c.id))
            }
            onUpdate={(patch) => updateConnector(c.id, patch)}
            onUpdateField={(fieldId, value) =>
              updateField(c.id, fieldId, value)
            }
          />
        ))}
      </ul>
    </div>
  );
}

function ConnectorCard({
  connector,
  expanded,
  onToggle,
  onUpdate,
  onUpdateField,
}: {
  connector: Connector;
  expanded: boolean;
  onToggle: () => void;
  onUpdate: (patch: Partial<Connector>) => void;
  onUpdateField: (fieldId: string, value: string) => void;
}) {
  const conf = STATUS_STYLE[connector.status];
  const StatusIcon = conf.Icon;

  return (
    <li className="overflow-hidden rounded-xl border border-card-border bg-card">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-accent/30"
      >
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-card-border bg-background/40 text-muted-foreground">
          <Plug className="size-4" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold">{connector.name}</span>
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
              {connector.vendor}
            </span>
          </div>
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {connector.description}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
            conf.className
          )}
        >
          <StatusIcon className="size-3" />
          {conf.label}
        </span>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          <Calendar className="size-2.5" />
          {SCHEDULE_LABEL[connector.schedule]}
        </span>
        {connector.lastSyncRelative ? (
          <span className="shrink-0 text-[10px] text-muted-foreground">
            Last sync {connector.lastSyncRelative}
          </span>
        ) : null}
        {expanded ? (
          <ChevronUp className="size-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="size-4 text-muted-foreground" />
        )}
      </button>

      {expanded ? (
        <div className="flex flex-col gap-4 border-t border-border bg-background/30 p-4">
          <div className="flex flex-col gap-3">
            <Field label="Name">
              <input
                type="text"
                value={connector.name}
                onChange={(e) => onUpdate({ name: e.target.value })}
                className="h-8 w-full rounded-md border border-input bg-card/40 px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              />
            </Field>

            <Field label="Schedule">
              <div className="flex gap-1.5">
                {SCHEDULES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => onUpdate({ schedule: s })}
                    aria-pressed={connector.schedule === s}
                    className={cn(
                      "rounded-md px-2 py-1 text-xs font-medium transition-colors",
                      connector.schedule === s
                        ? "bg-primary/15 text-primary"
                        : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    {SCHEDULE_LABEL[s]}
                  </button>
                ))}
              </div>
            </Field>

            {connector.fields.map((f) => (
              <ConnectorFieldRow
                key={f.id}
                field={f}
                onChange={(value) => onUpdateField(f.id, value)}
              />
            ))}

            {connector.fields.length === 0 ? (
              <p className="text-xs italic text-muted-foreground">
                No fields configured yet. Fields will be added once the
                connector type is selected (real backend pending).
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() =>
                onUpdate({
                  status: "synced",
                  lastSyncRelative: "just now",
                  recordsIngestedLastRun:
                    (connector.recordsIngestedLastRun ?? 0) + 12,
                })
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <RefreshCw className="size-3.5" />
              Run sync
            </button>
            <button
              type="button"
              onClick={onToggle}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Check className="size-3.5" />
              Save
            </button>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function ConnectorFieldRow({
  field,
  onChange,
}: {
  field: ConnectorField;
  onChange: (value: string) => void;
}) {
  return (
    <Field
      label={field.label}
      sub={field.kind === "secret" ? "Encrypted at rest" : undefined}
    >
      <input
        type={field.kind === "secret" ? "password" : "text"}
        value={field.value ?? ""}
        placeholder={field.placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-full rounded-md border border-input bg-card/40 px-2 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />
    </Field>
  );
}

function Field({
  label,
  sub,
  children,
}: {
  label: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </label>
        {sub ? (
          <span className="text-[10px] text-muted-foreground/70">{sub}</span>
        ) : null}
      </div>
      {children}
    </div>
  );
}
