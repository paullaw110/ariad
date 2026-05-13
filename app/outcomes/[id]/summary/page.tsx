import { notFound } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  ChartLine,
  Check,
  Clock,
  DollarSign,
  FileText,
  Mail,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getCollaboration } from "@/lib/collaboration";
import {
  getOutcome,
  type OutcomeRisk,
  type OutcomeTimeline,
  type RiskSeverity,
} from "@/lib/outcomes";
import { cn } from "@/lib/utils";

const TODAY = new Date("2026-05-13T00:00:00Z");

export default async function SummaryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const outcome = getOutcome(id);
  if (!outcome) notFound();

  const collab = getCollaboration(id);
  const ownerInitials = outcome.ownerName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-card-border bg-card">
          <FileText className="size-5 text-muted-foreground" />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Summary</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            {outcome.description}
          </p>
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground/60">
            Source: Customer Relations · Updated {outcome.updatedRelative}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Tile label="Outcome Owner" value={outcome.ownerName} sub={outcome.ownerTitle}>
          <Avatar size="sm">
            <AvatarFallback>{ownerInitials}</AvatarFallback>
          </Avatar>
        </Tile>
        <Tile label="Department" value={outcome.department}>
          <Building2 className="size-4 text-muted-foreground" />
        </Tile>
        <Tile
          label="Collaborators"
          value={`${collab?.stakeholders.length ?? 1} people`}
          sub="Owner + approvers + contributors"
        >
          <Mail className="size-4 text-muted-foreground" />
        </Tile>
      </div>

      <section className="rounded-2xl border border-card-border bg-card p-6">
        <header className="mb-4 flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
          <ChartLine className="size-4" />
          Key Metrics
        </header>
        {outcome.metrics.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No baseline metrics captured yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {outcome.metrics.map((m) => (
              <div
                key={m.label}
                className="rounded-lg border border-card-border bg-background/40 p-4"
              >
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {m.label}
                </p>
                <div className="mt-1 flex items-center gap-2 font-mono text-sm">
                  <span className="text-muted-foreground line-through">
                    {m.baseline}
                  </span>
                  <span className="text-muted-foreground">→</span>
                  <span className="font-medium text-success">{m.target}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-card-border bg-card p-6">
        <header className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
            <Check className="size-4" />
            Acceptance Criteria
          </div>
          <span className="text-xs text-muted-foreground">
            {outcome.acceptance.filter((a) => a.verified).length}/
            {outcome.acceptance.length} verified
          </span>
        </header>
        {outcome.acceptance.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No acceptance criteria captured yet.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {outcome.acceptance.map((a) => (
              <li key={a.id} className="flex items-start gap-3 py-3 text-sm">
                <span
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border",
                    a.verified
                      ? "border-success bg-success/10 text-success"
                      : "border-border bg-background/50 text-muted-foreground"
                  )}
                >
                  {a.verified ? <Check className="size-3" /> : null}
                </span>
                <span
                  className={
                    a.verified ? "text-foreground" : "text-muted-foreground"
                  }
                >
                  {a.text}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {outcome.timeline || outcome.budget || outcome.risks ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {outcome.timeline ? (
            <TimelineSection timeline={outcome.timeline} />
          ) : null}
          <div className="flex flex-col gap-6">
            {outcome.budget ? (
              <BudgetSection allocatedUSD={outcome.budget.allocatedUSD} />
            ) : null}
            {outcome.risks && outcome.risks.length > 0 ? (
              <RisksSection risks={outcome.risks} />
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TimelineSection({ timeline }: { timeline: OutcomeTimeline }) {
  const start = new Date(timeline.startDate);
  const end = new Date(timeline.endDate);
  const total = end.getTime() - start.getTime();
  const elapsed = Math.max(0, Math.min(total, TODAY.getTime() - start.getTime()));
  const pct = total > 0 ? Math.round((elapsed / total) * 100) : 0;
  const months = Math.round(total / (1000 * 60 * 60 * 24 * 30.44));

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-card-border bg-card p-6">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
          <Clock className="size-4 text-success" />
          Timeline
        </div>
        <span className="text-xs text-muted-foreground">{months} months</span>
      </header>

      <div className="rounded-lg border border-card-border bg-background/40 p-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{formatDate(start)}</span>
          <span>{formatDate(end)}</span>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary"
            style={{ width: `${pct}%` }}
            aria-label={`${pct}% elapsed`}
          />
        </div>
      </div>

      <ol className="flex flex-col gap-3">
        {timeline.milestones.map((m) => {
          const milestoneDate = new Date(m.date);
          const isPast = milestoneDate.getTime() <= TODAY.getTime();
          return (
            <li key={m.date} className="grid grid-cols-[6rem_auto_1fr] items-start gap-3 text-sm">
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatDateShort(milestoneDate)}
              </span>
              <span
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  isPast ? "bg-success" : "bg-muted-foreground/40"
                )}
                aria-hidden="true"
              />
              <span className={isPast ? "text-foreground" : "text-muted-foreground"}>
                {m.label}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function BudgetSection({ allocatedUSD }: { allocatedUSD: number }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-card-border bg-card p-6">
      <header className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
        <DollarSign className="size-4 text-success" />
        Budget
      </header>
      <div className="rounded-lg border border-card-border bg-background/40 p-4">
        <p className="font-mono text-3xl font-semibold text-success">
          {formatMillions(allocatedUSD)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">Allocated budget (USD)</p>
      </div>
    </section>
  );
}

function RisksSection({ risks }: { risks: OutcomeRisk[] }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-card-border bg-card p-6">
      <header className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
        <AlertTriangle className="size-4 text-warning" />
        Known Risks
      </header>
      <ul className="flex flex-col gap-2">
        {risks.map((r) => (
          <li
            key={r.id}
            className="flex items-start gap-3 rounded-lg border border-card-border bg-background/40 p-3"
          >
            <span
              className={cn(
                "mt-1.5 size-2 shrink-0 rounded-full",
                r.severity === "high"
                  ? "bg-destructive"
                  : r.severity === "medium"
                  ? "bg-warning"
                  : "bg-muted-foreground/60"
              )}
              aria-hidden="true"
            />
            <p className="flex-1 text-sm leading-snug">{r.title}</p>
            <RiskSeverityBadge severity={r.severity} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function RiskSeverityBadge({ severity }: { severity: RiskSeverity }) {
  const label =
    severity === "high" ? "High" : severity === "medium" ? "Medium" : "Low";
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
        severity === "high"
          ? "bg-destructive/15 text-destructive"
          : severity === "medium"
          ? "bg-warning/15 text-warning"
          : "bg-muted text-muted-foreground"
      )}
    >
      {label}
    </span>
  );
}

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatDate(d: Date) {
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function formatDateShort(d: Date) {
  return `${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function formatMillions(n: number) {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `$${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  if (n >= 1_000) {
    return `$${(n / 1_000).toFixed(0)}K`;
  }
  return `$${n.toLocaleString()}`;
}

function Tile({
  label,
  value,
  sub,
  children,
}: {
  label: string;
  value: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-card-border bg-card p-4">
      <div className="flex size-8 items-center justify-center rounded-md">
        {children}
      </div>
      <div className="flex flex-col">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <span className="text-sm font-medium">{value}</span>
        {sub ? (
          <span className="text-xs text-muted-foreground">{sub}</span>
        ) : null}
      </div>
    </div>
  );
}
