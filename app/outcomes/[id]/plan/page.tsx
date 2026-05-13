import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Beaker,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  FileSignature,
  ListTodo,
  Map as MapIcon,
  Target,
  Workflow,
} from "lucide-react";

import { ApprovalCard } from "@/components/approval-card";
import { getCollaboration } from "@/lib/collaboration";
import { getDiscovery } from "@/lib/discovery";
import { getGap } from "@/lib/gap";
import { getOutcome, isApproved } from "@/lib/outcomes";
import { getSectionStatus } from "@/lib/outcome-status";
import {
  getAutomatePlan,
  getOrchestratePlan,
  getTestingPlan,
} from "@/lib/recommendations";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "summary", label: "Executive Summary", Icon: Target },
  { id: "goals", label: "Goal Achievement", Icon: CheckCircle2 },
  { id: "discovery", label: "Discovery Findings", Icon: ClipboardCheck },
  { id: "orchestrate", label: "Orchestration", Icon: Workflow },
  { id: "automate", label: "Infrastructure", Icon: Cpu },
  { id: "testing", label: "Testing & Validation", Icon: Beaker },
  { id: "risks", label: "Risk Analysis", Icon: AlertTriangle },
  { id: "roadmap", label: "Roadmap", Icon: MapIcon },
  { id: "signoff", label: "Sign-Off", Icon: FileSignature },
];

const DIMENSION_LABEL: Record<DimensionId, string> = {
  technology: "Technology",
  data: "Data",
  process: "Process",
  people: "People",
  governance: "Governance",
};

export default async function PlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const outcome = getOutcome(id);
  if (!outcome) notFound();

  const status = getSectionStatus(id, "plan");
  const discovery = getDiscovery(id);
  const gap = getGap(id);
  const orchestrate = getOrchestratePlan(id);
  const automate = getAutomatePlan(id);
  const testing = getTestingPlan(id);
  const collab = getCollaboration(id);

  const totalCost =
    (orchestrate?.phases.reduce((s, p) => s + p.oneTimeCostUSD, 0) ?? 0) +
    (automate?.resources.reduce((s, r) => s + r.monthlyCostUSD, 0) ?? 0) * 6;
  const monthlyCost =
    automate?.resources.reduce((s, r) => s + r.monthlyCostUSD, 0) ?? 0;
  const totalWeeks =
    orchestrate?.phases.reduce((s, p) => s + p.weeks, 0) ?? 0;

  const totalPersonnel = new Set(
    orchestrate?.phases.flatMap((p) => p.personnel) ?? []
  );

  return (
    <div className="flex gap-6">
      {/* Right-side TOC reuses left-rail pattern but for in-page anchors */}
      <aside className="sticky top-2 hidden h-fit shrink-0 flex-col gap-1 self-start xl:flex xl:w-52">
        <p className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
          Contents
        </p>
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent/40 hover:text-foreground"
          >
            <s.Icon className="size-3.5" />
            {s.label}
          </a>
        ))}
      </aside>

      <article className="flex min-w-0 flex-1 flex-col gap-8">
        <ApprovalCard
          status={status}
          sectionLabel="Transformation Plan"
        />

        <header className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold tracking-tight">
            Transformation Plan
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            Consolidated plan compiled from Discovery, Gap, Orchestrate, Automate, and Testing. Phased modernization prioritizing critical services first; migrates incrementally while maintaining business continuity.
          </p>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Stat label="One-time cost" value={`$${formatThousands(orchestrate?.phases.reduce((s, p) => s + p.oneTimeCostUSD, 0) ?? 0)}`} />
            <Stat label="Run-rate" value={`$${formatThousands(monthlyCost)}/mo`} />
            <Stat label="Timeline" value={`${totalWeeks} weeks`} />
            <Stat label="Phases" value={`${orchestrate?.phases.length ?? 0}`} />
            <Stat label="Personnel" value={`${totalPersonnel.size} roles`} />
          </div>
        </header>

        <Section id="summary" Icon={Target} title="Executive Summary">
          <p className="text-sm leading-relaxed">
            {outcome.description}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            The plan addresses {gap?.rows.length ?? 0} prioritized gaps across the
            five dimensions through {orchestrate?.phases.length ?? 0} phases and{" "}
            {automate?.resources.length ?? 0} infrastructure components. Total
            elapsed time {totalWeeks} weeks; medium risk overall driven by SAP
            migration complexity and data movement.
          </p>
        </Section>

        <Section id="goals" Icon={CheckCircle2} title="Goal Achievement">
          {outcome.acceptance.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No acceptance criteria recorded.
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
                    {a.verified ? <CheckCircle2 className="size-3" /> : null}
                  </span>
                  <span className={a.verified ? "text-foreground" : "text-muted-foreground"}>
                    {a.text}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section id="discovery" Icon={ClipboardCheck} title="Discovery Findings">
          <p className="mb-3 text-sm text-muted-foreground">
            {discovery?.dimensions.reduce(
              (n, d) => n + d.findings.length,
              0
            ) ?? 0}{" "}
            findings across {discovery?.dimensions.length ?? 0} dimensions.
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {discovery?.dimensions.map((d) => {
              const confirmed = d.findings.filter((f) => f.status === "confirmed").length;
              return (
                <div
                  key={d.id}
                  className="rounded-lg border border-card-border bg-background/40 p-3"
                >
                  <header className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{d.label}</span>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {confirmed} / {d.findings.length} confirmed
                    </span>
                  </header>
                  <ul className="mt-2 flex flex-col gap-1 text-[11px] text-muted-foreground">
                    {d.findings.slice(0, 3).map((f) => (
                      <li key={f.id} className="line-clamp-1">
                        · {f.title}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Section>

        <Section id="orchestrate" Icon={Workflow} title="Orchestration">
          <p className="mb-3 text-sm text-muted-foreground">
            {orchestrate?.phases.length ?? 0} phases executed sequentially.{" "}
            {orchestrate?.agents.filter((a) => a.kind === "agent").length ?? 0}{" "}
            AI agents and{" "}
            {orchestrate?.agents.filter((a) => a.kind === "workflow").length ?? 0}{" "}
            workflows automate the most repeatable tasks.
          </p>
          <ol className="flex flex-col gap-2">
            {orchestrate?.phases.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-card-border bg-background/40 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                    Phase {p.number}
                  </span>
                  <span className="text-sm font-medium">{p.title}</span>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {p.weeks}w · ${formatThousands(p.oneTimeCostUSD)}
                </span>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="automate" Icon={Cpu} title="Infrastructure Summary">
          <p className="mb-3 text-sm text-muted-foreground">
            {automate?.resources.length ?? 0} components,{" "}
            <span className="font-mono text-foreground">
              ${formatThousands(monthlyCost)}/mo
            </span>{" "}
            estimated run-rate.
          </p>
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {automate?.resources.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-card-border bg-background/40 px-3 py-2 text-xs"
              >
                <div className="flex flex-col">
                  <span className="font-medium">{r.name}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {DIMENSION_LABEL[r.dimension]} · {r.vendor}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  ${formatThousands(r.monthlyCostUSD)}/mo
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="testing" Icon={Beaker} title="Testing & Validation">
          <p className="mb-3 text-sm text-muted-foreground">
            {testing?.gates.length ?? 0} gates across pre-cutover, during, and post-cutover.
          </p>
          <ul className="flex flex-col gap-2">
            {testing?.gates.map((g) => (
              <li
                key={g.id}
                className="flex items-start gap-3 rounded-lg border border-card-border bg-background/40 p-3"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success/70" />
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{g.title}</span>
                  <span className="text-[11px] text-muted-foreground">
                    {g.passCriteria}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="risks" Icon={AlertTriangle} title="Risk Analysis">
          <ul className="flex flex-col gap-2">
            {(outcome.risks ?? []).map((r) => (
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
                />
                <p className="flex-1 text-sm">{r.title}</p>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                    r.severity === "high"
                      ? "bg-destructive/15 text-destructive"
                      : r.severity === "medium"
                      ? "bg-warning/15 text-warning"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {r.severity}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="roadmap" Icon={MapIcon} title="Roadmap">
          {outcome.timeline ? (
            <>
              <p className="mb-3 text-sm text-muted-foreground">
                {outcome.timeline.startDate} → {outcome.timeline.endDate}
              </p>
              <ol className="flex flex-col gap-2">
                {outcome.timeline.milestones.map((m) => (
                  <li
                    key={m.date}
                    className="flex items-center gap-3 rounded-lg border border-card-border bg-background/40 px-3 py-2 text-sm"
                  >
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {m.date}
                    </span>
                    <ArrowRight className="size-3 shrink-0 text-muted-foreground/60" />
                    <span>{m.label}</span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">No roadmap captured.</p>
          )}
        </Section>

        <Section id="signoff" Icon={FileSignature} title="Sign-Off">
          <div className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-6">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                <FileSignature className="size-4" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold">Ready to sign off?</p>
                <p className="text-xs text-muted-foreground">
                  Signing off freezes this plan and generates a PDF for distribution to the GRC committee + auditors.
                  {collab ? ` Reviewers: ${collab.stakeholders.filter((s) => s.role === "approver" || s.role === "owner").length}.` : null}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <FileSignature className="size-4" />
                {isApproved(outcome)
                  ? "Plan signed off — regenerate PDF"
                  : "Sign off & generate transformation plan PDF"}
              </button>
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                Request changes
              </button>
            </div>
          </div>
        </Section>
      </article>
    </div>
  );
}

function Section({
  id,
  Icon,
  title,
  children,
}: {
  id: string;
  Icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="flex flex-col gap-3 scroll-mt-32"
    >
      <header className="flex items-center gap-2 border-b border-border pb-2">
        <Icon className="size-4 text-muted-foreground" />
        <h2 className="text-base font-semibold">{title}</h2>
      </header>
      <div className="text-sm">{children}</div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-card-border bg-card p-3">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-mono text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function formatThousands(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toLocaleString();
}
