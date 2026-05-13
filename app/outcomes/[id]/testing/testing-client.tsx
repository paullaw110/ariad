"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Beaker,
  Database,
  Rocket,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";

import {
  ApprovalBatchBar,
  summarizeApprovalStates,
} from "@/components/approval-batch-bar";
import { RecommendationCard } from "@/components/recommendation-card";
import type { ApprovalState } from "@/lib/approval";
import type { TestingGate, TestingKind, TestingPlan } from "@/lib/recommendations";

const KIND_META: Record<
  TestingKind,
  { label: string; Icon: React.ComponentType<{ className?: string }>; tone: "neutral" | "primary" | "success" | "warning" }
> = {
  data_integrity: { label: "Data integrity", Icon: Database, tone: "primary" },
  performance: { label: "Performance", Icon: Timer, tone: "primary" },
  security: { label: "Security", Icon: ShieldCheck, tone: "warning" },
  compliance: { label: "Compliance", Icon: ShieldCheck, tone: "warning" },
  ux: { label: "UX", Icon: Sparkles, tone: "primary" },
};

const CADENCE_LABEL: Record<TestingGate["cadence"], string> = {
  pre_cutover: "Pre-cutover",
  during_cutover: "During cutover",
  post_cutover: "Post-cutover",
};

const CADENCE_ORDER: TestingGate["cadence"][] = [
  "pre_cutover",
  "during_cutover",
  "post_cutover",
];

export function TestingClient({
  plan,
  outcomeId,
}: {
  plan: TestingPlan;
  outcomeId: string;
}) {
  const [states, setStates] = useState<Record<string, ApprovalState>>(() =>
    Object.fromEntries(plan.gates.map((g) => [g.id, g.approval]))
  );

  const counts = useMemo(
    () => summarizeApprovalStates(Object.values(states)),
    [states]
  );

  const byCadence = useMemo(() => {
    const map = new Map<TestingGate["cadence"], TestingGate[]>();
    for (const g of plan.gates) {
      const arr = map.get(g.cadence) ?? [];
      arr.push(g);
      map.set(g.cadence, arr);
    }
    return map;
  }, [plan.gates]);

  function setState(id: string, state: ApprovalState) {
    setStates((prev) => ({ ...prev, [id]: state }));
  }
  function approveAllPending() {
    setStates((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([k, v]) => [k, v === "pending" ? "approved" : v])
      )
    );
  }
  function rejectAllPending() {
    setStates((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([k, v]) => [k, v === "pending" ? "rejected" : v])
      )
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ApprovalBatchBar
        counts={counts}
        label="gates"
        onApproveAll={approveAllPending}
        onRejectAll={rejectAllPending}
      />

      {CADENCE_ORDER.map((cad) => {
        const gates = byCadence.get(cad);
        if (!gates || gates.length === 0) return null;
        return (
          <section
            key={cad}
            className="rounded-2xl border border-card-border bg-card"
          >
            <header className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Rocket className="size-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">{CADENCE_LABEL[cad]}</h3>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
                {gates.length} {gates.length === 1 ? "gate" : "gates"}
              </span>
            </header>
            <ul className="flex flex-col gap-3 p-4">
              {gates.map((g) => {
                const kindConf = KIND_META[g.kind];
                return (
                  <li key={g.id}>
                    <RecommendationCard
                      variant="gate"
                      title={g.title}
                      description={g.description}
                      meta={{
                        badge: kindConf.label,
                        badgeTone: kindConf.tone,
                      }}
                      traceTargets={[
                        {
                          kind: g.traceTo.kind,
                          label: g.traceTo.label,
                          href:
                            g.traceTo.kind === "criterion"
                              ? `/outcomes/${outcomeId}/summary`
                              : `/outcomes/${outcomeId}/discovery?tab=gap`,
                          tone: "success",
                        },
                      ]}
                      approval={states[g.id] ?? "pending"}
                      onApprovalChange={(next) => setState(g.id, next)}
                    >
                      <div className="rounded-md border border-success/20 bg-success/5 px-3 py-2">
                        <span className="text-[10px] font-medium uppercase tracking-wide text-success">
                          Pass criteria
                        </span>
                        <p className="mt-1 text-xs leading-relaxed text-foreground/90">
                          {g.passCriteria}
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
