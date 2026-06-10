"use client";

import { useMemo } from "react";
import { Cpu, Database, Network, ShieldCheck, Sparkles } from "lucide-react";

import {
  ApprovalBatchBar,
  summarizeApprovalStates,
} from "@/components/approval-batch-bar";
import { AutomateTargetArchitecture } from "@/components/automate-target-architecture";
import { RecommendationCard } from "@/components/recommendation-card";
import type { ApprovalState } from "@/lib/approval";
import {
  useAllLiveThreads,
  useFeedbackThreadActions,
  type ThreadSeed,
} from "@/lib/feedback-threads-store";
import {
  type AutomatePlan,
  type AutomateResource,
  type ResourceCategory,
} from "@/lib/recommendations";
import type { DimensionId } from "@/lib/section-state";

const CATEGORY_META: Record<
  ResourceCategory,
  { label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  compute: { label: "Compute & ERP", Icon: Cpu },
  data: { label: "Data & Storage", Icon: Database },
  network: { label: "Networking & Monitoring", Icon: Network },
  security: { label: "Security & Identity", Icon: ShieldCheck },
  ai: { label: "AI & Agentic", Icon: Sparkles },
};

const CATEGORY_ORDER: ResourceCategory[] = [
  "compute",
  "data",
  "network",
  "security",
  "ai",
];

const DIMENSION_LABEL: Record<DimensionId, string> = {
  technology: "Technology",
  data: "Data",
  process: "Process",
  people: "People",
  governance: "Governance",
};

export function AutomateClient({
  plan,
  outcomeId,
}: {
  plan: AutomatePlan;
  outcomeId: string;
}) {
  const liveThreads = useAllLiveThreads();
  const actions = useFeedbackThreadActions();

  const stateById = useMemo(() => {
    const m = new Map<string, ApprovalState>();
    for (const t of liveThreads) m.set(t.itemId, t.state);
    return m;
  }, [liveThreads]);

  const effective = (id: string, fallback: ApprovalState): ApprovalState =>
    stateById.get(id) ?? fallback;

  const counts = useMemo(
    () =>
      summarizeApprovalStates(
        plan.resources.map((r) => effective(r.id, r.approval))
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plan.resources, liveThreads]
  );

  const totalMonthly = plan.resources.reduce(
    (sum, r) => sum + r.monthlyCostUSD,
    0
  );

  const byCategory = useMemo(() => {
    const map = new Map<ResourceCategory, AutomateResource[]>();
    for (const r of plan.resources) {
      const arr = map.get(r.category) ?? [];
      arr.push(r);
      map.set(r.category, arr);
    }
    return map;
  }, [plan.resources]);

  const byDimension = useMemo(() => {
    const map = new Map<DimensionId, number>();
    for (const r of plan.resources) {
      map.set(r.dimension, (map.get(r.dimension) ?? 0) + r.monthlyCostUSD);
    }
    return map;
  }, [plan.resources]);

  function approveAllPending() {
    for (const r of plan.resources) {
      if (effective(r.id, r.approval) === "pending") {
        actions.setState(r.id, "approved");
      }
    }
  }
  function rejectAllPending() {
    for (const r of plan.resources) {
      if (effective(r.id, r.approval) === "pending") {
        actions.setState(r.id, "rejected");
      }
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <AutomateTargetArchitecture plan={plan} />

      <section className="grid grid-cols-1 gap-3 md:grid-cols-6">
        <div className="rounded-lg border border-card-border bg-card p-4 md:col-span-2">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Total run-rate
          </p>
          <p className="mt-1 font-mono text-3xl font-semibold text-success">
            ${formatThousands(totalMonthly)}
            <span className="ml-1 text-xs font-normal text-muted-foreground">
              /mo
            </span>
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {plan.resources.length} resources across{" "}
            {byCategory.size} categories
          </p>
        </div>
        {Array.from(byDimension.entries()).map(([dim, cost]) => (
          <div
            key={dim}
            className="rounded-lg border border-card-border bg-card/60 p-3"
          >
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              {DIMENSION_LABEL[dim]}
            </p>
            <p className="mt-1 font-mono text-base font-semibold tabular-nums">
              ${formatThousands(cost)}
              <span className="ml-1 text-[10px] font-normal text-muted-foreground">/mo</span>
            </p>
          </div>
        ))}
      </section>

      <ApprovalBatchBar
        counts={counts}
        label="resources"
        onApproveAll={approveAllPending}
        onRejectAll={rejectAllPending}
      />

      {CATEGORY_ORDER.map((cat) => {
        const resources = byCategory.get(cat);
        if (!resources || resources.length === 0) return null;
        const conf = CATEGORY_META[cat];
        const Icon = conf.Icon;
        const subtotal = resources.reduce((s, r) => s + r.monthlyCostUSD, 0);
        return (
          <section
            key={cat}
            className="rounded-2xl border border-card-border bg-card"
          >
            <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <Icon className="size-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold">{conf.label}</h3>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
                  {resources.length}{" "}
                  {resources.length === 1 ? "resource" : "resources"}
                </span>
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                ${formatThousands(subtotal)}/mo
              </span>
            </header>
            <ul className="flex flex-col gap-3 p-4">
              {resources.map((r) => {
                const seed: ThreadSeed = {
                  itemId: r.id,
                  anchor: "automate.recommendation",
                  summary: r.name,
                  currentValue: r.description,
                  proposedValue: r.config,
                  section: "automate",
                  targetStep: "automate",
                  targetStepLabel: `Automate → ${conf.label}`,
                  targetSection: r.name,
                };
                return (
                <li key={r.id}>
                  <RecommendationCard
                    variant="resource"
                    title={r.name}
                    description={r.description}
                    meta={{
                      badge: r.vendor,
                      badgeTone: "neutral",
                      monthlyCostUSD: r.monthlyCostUSD,
                    }}
                    traceTargets={[
                      {
                        kind: r.traceTo.kind,
                        label: r.traceTo.label,
                        href: `/outcomes/${outcomeId}/discovery/gap`,
                        tone: "warning",
                      },
                    ]}
                    approval={r.approval}
                    onApprovalChange={() => {}}
                    threadSeed={seed}
                  >
                    <div className="rounded-md border border-border bg-background/40 px-3 py-2">
                      <p className="font-mono text-[11px] leading-snug text-muted-foreground">
                        {r.config}
                      </p>
                    </div>
                  </RecommendationCard>
                </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function formatThousands(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}
