"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Building2, Database, GitBranch, ShieldCheck, Users as UsersIcon } from "lucide-react";

import {
  ApprovalBatchBar,
  summarizeApprovalStates,
} from "@/components/approval-batch-bar";
import { ApprovalTriplet } from "@/components/approval-triplet";
import type { ApprovalState } from "@/lib/approval";
import type { GapRow, OutcomeGap, ScopeItem, Severity } from "@/lib/gap";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const DIMENSION_ICONS: Record<DimensionId, React.ComponentType<{ className?: string }>> = {
  technology: Database,
  data: GitBranch,
  process: Building2,
  people: UsersIcon,
  governance: ShieldCheck,
};

const DIMENSION_ORDER: DimensionId[] = [
  "technology",
  "data",
  "process",
  "people",
  "governance",
];

const SEVERITY_STYLE: Record<Severity, string> = {
  high: "bg-destructive/15 text-destructive",
  medium: "bg-warning/15 text-warning",
  low: "bg-muted text-muted-foreground",
};

export function GapPanel({ gap }: { gap: OutcomeGap }) {
  const [rowStates, setRowStates] = useState<Record<string, ApprovalState>>(
    () => Object.fromEntries(gap.rows.map((r) => [r.id, r.approval]))
  );
  const [scopeStates, setScopeStates] = useState<Record<string, ApprovalState>>(
    () => Object.fromEntries(gap.scopeItems.map((s) => [s.id, s.approval]))
  );

  const combinedStates = useMemo(
    () => [...Object.values(rowStates), ...Object.values(scopeStates)],
    [rowStates, scopeStates]
  );
  const counts = summarizeApprovalStates(combinedStates);

  function setRow(id: string, state: ApprovalState) {
    setRowStates((prev) => ({ ...prev, [id]: state }));
  }
  function setScope(id: string, state: ApprovalState) {
    setScopeStates((prev) => ({ ...prev, [id]: state }));
  }
  function approveAllPending() {
    setRowStates((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([k, v]) => [k, v === "pending" ? "approved" : v])
      )
    );
    setScopeStates((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([k, v]) => [k, v === "pending" ? "approved" : v])
      )
    );
  }
  function rejectAllPending() {
    setRowStates((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([k, v]) => [k, v === "pending" ? "rejected" : v])
      )
    );
    setScopeStates((prev) =>
      Object.fromEntries(
        Object.entries(prev).map(([k, v]) => [k, v === "pending" ? "rejected" : v])
      )
    );
  }

  const rowsByDimension = useMemo(() => {
    const map = new Map<DimensionId, GapRow[]>();
    for (const r of gap.rows) {
      const arr = map.get(r.dimension) ?? [];
      arr.push(r);
      map.set(r.dimension, arr);
    }
    return map;
  }, [gap.rows]);

  return (
    <div className="flex flex-col gap-5">
      <ApprovalBatchBar
        counts={counts}
        label="gap items"
        onApproveAll={approveAllPending}
        onRejectAll={rejectAllPending}
      />

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-lg border border-card-border bg-card p-4 md:col-span-1 lg:col-span-2">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Overall gap</p>
          <p className="mt-1 font-mono text-3xl font-semibold text-warning">
            {gap.overallGapPercent}%
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Aggregate across 5 dimensions
          </p>
        </div>
        {DIMENSION_ORDER.map((d) => {
          const pct = gap.dimensionGaps[d];
          return (
            <div
              key={d}
              className="rounded-lg border border-card-border bg-card/60 p-3"
            >
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                {d}
              </p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{pct}%</p>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full",
                    pct >= 60 ? "bg-destructive" : pct >= 45 ? "bg-warning" : "bg-success"
                  )}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl border border-card-border bg-card p-4">
        <header className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
            <AlertTriangle className="size-3.5" />
            Overall assessment
          </div>
        </header>
        <p className="text-sm leading-relaxed text-foreground/80">
          {gap.overallAssessment}
        </p>
      </section>

      {DIMENSION_ORDER.map((d) => {
        const rows = rowsByDimension.get(d) ?? [];
        if (rows.length === 0) return null;
        const Icon = DIMENSION_ICONS[d];
        const dimPct = gap.dimensionGaps[d];
        return (
          <section
            key={d}
            className="rounded-2xl border border-card-border bg-card"
          >
            <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <Icon className="size-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold capitalize">{d}</h3>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
                  {rows.length} {rows.length === 1 ? "area" : "areas"}
                </span>
              </div>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-medium",
                  dimPct >= 60
                    ? "bg-destructive/15 text-destructive"
                    : dimPct >= 45
                    ? "bg-warning/15 text-warning"
                    : "bg-success/15 text-success"
                )}
              >
                {dimPct}% gap
              </span>
            </header>
            <ul className="flex flex-col divide-y divide-border">
              {rows.map((r) => (
                <li key={r.id} className="flex flex-col gap-3 px-4 py-3">
                  <header className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-medium">{r.area}</h4>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0 text-[10px] font-medium uppercase tracking-wide",
                          SEVERITY_STYLE[r.severity]
                        )}
                      >
                        {r.severity}
                      </span>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-warning">
                      {r.gapPercent}%
                    </span>
                  </header>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <div className="rounded-lg border border-border bg-background/40 p-2.5">
                      <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                        Current
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {r.currentState}
                      </p>
                    </div>
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-2.5">
                      <span className="text-[10px] uppercase tracking-wide text-primary">
                        Target
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-foreground">
                        {r.targetState}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end">
                    <ApprovalTriplet
                      state={rowStates[r.id] ?? "pending"}
                      size="sm"
                      onApprove={() => setRow(r.id, "approved")}
                      onReject={() => setRow(r.id, "rejected")}
                      onFeedback={() => setRow(r.id, "in_thread")}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section className="flex flex-col gap-3">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
            <AlertTriangle className="size-3.5" />
            Scope &amp; trade-off analysis
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>
              <span className="font-mono text-foreground">
                ${(gap.budget.definedUSD / 1000).toFixed(0)}K
              </span>{" "}
              defined
            </span>
            <span className="text-muted-foreground/60">·</span>
            <span>
              <span className="font-mono text-foreground">
                ${(gap.budget.requiredUSD / 1000).toFixed(0)}K
              </span>{" "}
              required
            </span>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-medium",
                gap.budget.requiredUSD <= gap.budget.definedUSD
                  ? "bg-success/15 text-success"
                  : "bg-destructive/15 text-destructive"
              )}
            >
              {gap.budget.requiredUSD <= gap.budget.definedUSD ? "Under budget" : "Over budget"}
            </span>
          </div>
        </header>

        {gap.scopeItems.map((s) => (
          <ControlledScopeCard
            key={s.id}
            item={{ ...s, approval: scopeStates[s.id] ?? s.approval }}
            onApprovalChange={(next) => setScope(s.id, next)}
          />
        ))}
      </section>
    </div>
  );
}

function ControlledScopeCard({
  item,
  onApprovalChange,
}: {
  item: ScopeItem;
  onApprovalChange: (state: ApprovalState) => void;
}) {
  const dimensionLabel = item.dimension.charAt(0).toUpperCase() + item.dimension.slice(1);
  const state = item.approval;
  return (
    <article
      data-scope={item.id}
      data-approval={state}
      className={cn(
        "flex flex-col gap-3 rounded-xl border bg-card p-5 transition-colors",
        state === "approved"
          ? "border-success/30"
          : state === "rejected"
          ? "border-destructive/30 opacity-60"
          : state === "in_thread"
          ? "border-primary/30"
          : item.exceedsScope
          ? "border-warning/30"
          : "border-card-border"
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">{item.title}</h3>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {dimensionLabel}
        </span>
        <span className="font-mono text-xs text-muted-foreground">
          ${(item.oneTimeCostUSD / 1000).toFixed(0)}K · {item.effortWeeks} weeks
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
            item.exceedsScope
              ? "bg-warning/15 text-warning"
              : "bg-success/10 text-success"
          )}
        >
          {item.exceedsScope ? "Exceeds scope" : "In scope"}
        </span>
      </header>

      <p className="text-xs text-muted-foreground">{item.summary}</p>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <SectionBlock title="Why it's needed" body={item.whyNeeded} tone="primary" />
        {item.whyOutOfScope ? (
          <SectionBlock title="Why out of scope" body={item.whyOutOfScope} tone="warning" />
        ) : (
          <SectionBlock
            title="Why it fits"
            body="Within the originally defined budget and schedule. No trade-off required."
            tone="success"
          />
        )}
        <SectionBlock title="If not included" body={item.ifNotIncluded} tone="destructive" />
      </div>

      <footer className="flex items-center justify-end gap-3 border-t border-border pt-3">
        <ApprovalTriplet
          state={state}
          size="sm"
          onApprove={() => onApprovalChange("approved")}
          onReject={() => onApprovalChange("rejected")}
          onFeedback={() => onApprovalChange("in_thread")}
        />
      </footer>
    </article>
  );
}

function SectionBlock({
  title,
  body,
  tone,
}: {
  title: string;
  body: string;
  tone: "primary" | "warning" | "success" | "destructive";
}) {
  const toneClass =
    tone === "primary"
      ? "text-primary"
      : tone === "warning"
      ? "text-warning"
      : tone === "success"
      ? "text-success"
      : "text-destructive";
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-background/40 p-3">
      <span
        className={cn(
          "text-[10px] font-medium uppercase tracking-wide",
          toneClass
        )}
      >
        {title}
      </span>
      <p className="text-[11px] leading-snug text-foreground/80">{body}</p>
    </div>
  );
}
