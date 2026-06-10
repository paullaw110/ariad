"use client";

import {
  ArrowDown,
  ArrowRight,
  Bot,
  Database,
  Globe,
  KeyRound,
  Layers,
  Network,
  Server,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { useMemo } from "react";

import type { AutomatePlan, AutomateResource } from "@/lib/recommendations";
import { cn } from "@/lib/utils";

type Tone = "purple" | "emerald" | "amber" | "yellow" | "violet";

interface ArchitectureLayer {
  id: string;
  label: string;
  subtitle: string;
  tone: Tone;
  resourceIds: string[];
}

const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    id: "ingress",
    label: "Ingress Layer",
    subtitle: "Traffic & Identity",
    tone: "purple",
    resourceIds: ["res-apim", "res-entra"],
  },
  {
    id: "application",
    label: "Application Layer",
    subtitle: "Compute & ERP",
    tone: "emerald",
    resourceIds: ["res-aks", "res-s4hana"],
  },
  {
    id: "data",
    label: "Data Layer",
    subtitle: "Storage & Streaming",
    tone: "amber",
    resourceIds: ["res-azure-sql", "res-data-factory", "res-event-hub"],
  },
  {
    id: "intelligence",
    label: "Intelligence Layer",
    subtitle: "AI & Agents",
    tone: "yellow",
    resourceIds: ["res-ai"],
  },
  {
    id: "observability",
    label: "Observability Layer",
    subtitle: "Security & Monitoring",
    tone: "violet",
    resourceIds: ["res-monitor", "res-key-vault"],
  },
];

const RESOURCE_ICONS: Record<string, LucideIcon> = {
  "res-apim": Network,
  "res-entra": ShieldCheck,
  "res-aks": Layers,
  "res-s4hana": Server,
  "res-azure-sql": Database,
  "res-data-factory": Database,
  "res-event-hub": Database,
  "res-ai": Bot,
  "res-monitor": Network,
  "res-key-vault": KeyRound,
};

const TONE_BORDER: Record<Tone, string> = {
  purple: "border-[#7c84f7]/40",
  emerald: "border-[#10b981]/40",
  amber: "border-[#f59e0b]/40",
  yellow: "border-[#eab308]/45",
  violet: "border-[#a78bfa]/40",
};

const TONE_TEXT: Record<Tone, string> = {
  purple: "text-[#a5acf8]",
  emerald: "text-[#34d399]",
  amber: "text-[#fbbf24]",
  yellow: "text-[#facc15]",
  violet: "text-[#c4b5fd]",
};

const TONE_PILL_BORDER: Record<Tone, string> = {
  purple: "border-[#7c84f7]/30",
  emerald: "border-[#10b981]/30",
  amber: "border-[#f59e0b]/30",
  yellow: "border-[#eab308]/35",
  violet: "border-[#a78bfa]/30",
};

export function AutomateTargetArchitecture({ plan }: { plan: AutomatePlan }) {
  const byId = useMemo(
    () => Object.fromEntries(plan.resources.map((r) => [r.id, r])),
    [plan.resources]
  );

  return (
    <section className="rounded-2xl border border-card-border bg-card/60 p-5">
      <h3 className="mb-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        Target Architecture
      </h3>

      <div className="flex flex-col items-stretch gap-2">
        <ExternalUsersHeader />
        <ArrowDownIcon />

        {ARCHITECTURE_LAYERS.map((layer, idx) => {
          const resources = layer.resourceIds
            .map((id) => byId[id])
            .filter(Boolean);
          if (resources.length === 0) return null;
          return (
            <div key={layer.id} className="flex flex-col items-stretch gap-2">
              <LayerCard layer={layer} resources={resources} />
              {idx < ARCHITECTURE_LAYERS.length - 1 ? <ArrowDownIcon /> : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ExternalUsersHeader() {
  return (
    <div className="flex items-center justify-center gap-2 py-1">
      <Globe className="size-3.5 text-muted-foreground" />
      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        External Users &amp; Systems
      </span>
    </div>
  );
}

function ArrowDownIcon() {
  return (
    <div className="flex justify-center">
      <ArrowDown className="size-4 text-muted-foreground/70" />
    </div>
  );
}

function LayerCard({
  layer,
  resources,
}: {
  layer: ArchitectureLayer;
  resources: AutomateResource[];
}) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-background/40 p-4",
        TONE_BORDER[layer.tone]
      )}
    >
      <div className="mb-3 flex items-baseline gap-2">
        <h4 className="text-sm font-semibold text-foreground">{layer.label}</h4>
        <span className="text-xs text-muted-foreground">{layer.subtitle}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {resources.map((r, idx) => (
          <div key={r.id} className="flex items-center gap-2">
            <ResourcePill resource={r} tone={layer.tone} />
            {idx < resources.length - 1 ? (
              <ArrowRight className="size-3.5 shrink-0 text-muted-foreground/60" />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function ResourcePill({
  resource,
  tone,
}: {
  resource: AutomateResource;
  tone: Tone;
}) {
  const Icon = RESOURCE_ICONS[resource.id] ?? Database;
  const label = SHORT_LABELS[resource.id] ?? resource.name;
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-lg border bg-card/80 px-3 text-xs",
        TONE_PILL_BORDER[tone]
      )}
    >
      <Icon className={cn("size-3.5", TONE_TEXT[tone])} />
      <span className="text-foreground">{label}</span>
    </span>
  );
}

const SHORT_LABELS: Record<string, string> = {
  "res-apim": "API Management",
  "res-entra": "Entra ID (AD)",
  "res-aks": "Kubernetes Service (AKS)",
  "res-s4hana": "SAP S/4HANA Cloud",
  "res-azure-sql": "SQL Database",
  "res-data-factory": "Data Factory",
  "res-event-hub": "Event Hub",
  "res-ai": "AI Services",
  "res-monitor": "Azure Monitor",
  "res-key-vault": "Key Vault",
};
