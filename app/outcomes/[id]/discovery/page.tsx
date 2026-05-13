import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Building2,
  Database,
  GitBranch,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users as UsersIcon,
} from "lucide-react";

import { ApprovalCard } from "@/components/approval-card";
import { ConfidenceMeter, confidenceFromPercent } from "@/components/confidence-meter";
import { GapPanel } from "@/components/gap-panel";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { getCollaboration } from "@/lib/collaboration";
import {
  dimensionCompletion,
  getDiscovery,
  type DiscoveryDimension,
} from "@/lib/discovery";
import { getGap } from "@/lib/gap";
import { getOutcome } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const DIMENSION_ICONS: Record<DimensionId, React.ComponentType<{ className?: string }>> = {
  technology: Database,
  data: GitBranch,
  process: Building2,
  people: UsersIcon,
  governance: ShieldCheck,
};

type Tab = "dimensions" | "gap";

export default async function DiscoveryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const activeTab: Tab = tab === "gap" ? "gap" : "dimensions";

  const outcome = getOutcome(id);
  if (!outcome) notFound();

  const discovery = getDiscovery(id);
  const collab = getCollaboration(id);
  const stakeholders = collab?.stakeholders ?? [];

  const gap = getGap(id);
  const status = getSectionStatus(id, "discovery");

  return (
    <div className="flex flex-col gap-6">
      <ApprovalCard
        status={status}
        sectionLabel="Discovery"
        nextSectionLabel="Orchestrate"
      />
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Discovery</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Baseline the client&apos;s current state across the five fixed dimensions.
            Gap is computed from these findings and drives downstream recommendations.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-card-border bg-card px-3 py-2 text-xs">
          <Sparkles className="size-3.5 text-primary" />
          <span className="text-muted-foreground">AI co-pilot</span>
          <span className="text-foreground">Active</span>
        </div>
      </header>

      <div className="flex items-center gap-1 border-b border-border">
        <TabLink
          href={`/outcomes/${id}/discovery`}
          active={activeTab === "dimensions"}
          icon={<Layers className="size-3.5" />}
          label="Dimensions"
          count={discovery?.dimensions.length}
        />
        <TabLink
          href={`/outcomes/${id}/discovery?tab=gap`}
          active={activeTab === "gap"}
          icon={<TrendingUp className="size-3.5" />}
          label="Gap"
          count={gap?.rows.length}
          countTone={(gap?.overallGapPercent ?? 0) >= 45 ? "warning" : undefined}
        />
      </div>

      {activeTab === "dimensions" ? (
        !discovery ? (
          <p className="text-sm text-muted-foreground">
            Discovery has not been started for this outcome yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {discovery.dimensions.map((d) => (
              <DimensionCard
                key={d.id}
                outcomeId={id}
                dimension={d}
                stakeholders={stakeholders}
              />
            ))}
          </div>
        )
      ) : gap ? (
        <GapPanel gap={gap} />
      ) : (
        <p className="text-sm text-muted-foreground">
          Gap analysis has not been generated for this outcome yet.
        </p>
      )}
    </div>
  );
}

function TabLink({
  href,
  active,
  icon,
  label,
  count,
  countTone,
}: {
  href: string;
  active: boolean;
  icon: React.ReactNode;
  label: string;
  count?: number;
  countTone?: "warning";
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "border-primary text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground"
      )}
    >
      {icon}
      {label}
      {typeof count === "number" ? (
        <span
          className={cn(
            "rounded-full px-1.5 py-0 text-[10px]",
            countTone === "warning"
              ? "bg-warning/15 text-warning"
              : active
              ? "bg-primary/15 text-primary"
              : "bg-muted text-muted-foreground"
          )}
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}

function DimensionCard({
  outcomeId,
  dimension,
  stakeholders,
}: {
  outcomeId: string;
  dimension: DiscoveryDimension;
  stakeholders: ReturnType<typeof getCollaboration> extends infer T
    ? T extends { stakeholders: infer S }
      ? S
      : never
    : never;
}) {
  const Icon = DIMENSION_ICONS[dimension.id];
  const openCount = dimension.findings.filter((f) => f.status === "open").length;
  const aiCount = dimension.findings.filter((f) => f.aiSurfaced).length;
  const completion = dimensionCompletion(dimension);
  const contributors = stakeholders.filter((s) =>
    dimension.contributorIds.includes(s.id)
  );

  return (
    <Link
      href={`/outcomes/${outcomeId}/discovery/${dimension.id}`}
      className="group flex flex-col gap-3 rounded-xl border border-card-border bg-card p-5 transition-colors hover:border-primary/40"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg border border-card-border bg-background/40 text-muted-foreground group-hover:text-foreground">
            <Icon className="size-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">{dimension.label}</h3>
            <p className="text-xs text-muted-foreground">
              {dimension.findings.length} finding
              {dimension.findings.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            {completion}%
          </span>
          <ConfidenceMeter level={confidenceFromPercent(completion)} size="sm" />
        </div>
      </header>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {dimension.description}
      </p>
      <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full bg-primary"
          style={{ width: `${completion}%` }}
        />
      </div>
      <footer className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          {openCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-medium text-warning">
              {openCount} open
            </span>
          ) : (
            <span className="text-[10px] text-muted-foreground">All confirmed</span>
          )}
          {aiCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
              <Sparkles className="size-2.5" />
              {aiCount} AI
            </span>
          ) : null}
        </div>
        {contributors.length > 0 ? (
          <AvatarGroup spacing="tight">
            {contributors.slice(0, 3).map((c) => (
              <Avatar key={c.id} size="sm" className="size-6">
                <AvatarFallback
                  style={{ backgroundColor: `hsl(${c.avatarHue}, 35%, 30%)` }}
                  className="text-foreground text-[10px]"
                >
                  {c.name
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)}
                </AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
        ) : (
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
            No SMEs
          </span>
        )}
      </footer>
    </Link>
  );
}

