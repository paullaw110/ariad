"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BadgeCheck,
  ChevronDown,
  CircleAlert,
  CircleDashed,
  ClipboardList,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { NeedsYouPill } from "@/components/needs-you-pill";
import { PriorityBadge, StatusBadge } from "@/components/status-badge";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { COLLABORATION } from "@/lib/collaboration";
import {
  getLifecycle,
  getProgress,
  OUTCOMES,
  type OutcomePriority,
} from "@/lib/outcomes";
import {
  activePhase,
  getPhase,
  type OutcomeLifecycle,
} from "@/lib/phases";
import {
  CURRENT_USER_ID,
  getAllNeedsYouCounts,
  getTotalNeedsYou,
} from "@/lib/triage";
import { cn } from "@/lib/utils";

const LIFECYCLE_METRICS: Array<{
  lifecycle: OutcomeLifecycle;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { lifecycle: "active", label: "Active", Icon: CircleDashed },
  { lifecycle: "planning", label: "Planning", Icon: ClipboardList },
  { lifecycle: "completed", label: "Completed", Icon: BadgeCheck },
];

const PRIORITY_ORDER: Record<OutcomePriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export default function HomePage() {
  const [onlyMine, setOnlyMine] = useState(false);

  const needsYouByOutcome = useMemo(
    () => getAllNeedsYouCounts(CURRENT_USER_ID),
    []
  );
  const totalNeedsYou = useMemo(
    () => getTotalNeedsYou(CURRENT_USER_ID),
    []
  );

  const sorted = useMemo(() => {
    return [...OUTCOMES].sort((a, b) => {
      const aN = needsYouByOutcome[a.id]?.total ?? 0;
      const bN = needsYouByOutcome[b.id]?.total ?? 0;
      if (aN !== bN) return bN - aN; // higher needs-you count first
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    });
  }, [needsYouByOutcome]);

  const visible = useMemo(() => {
    if (!onlyMine) return sorted;
    return sorted.filter((o) => (needsYouByOutcome[o.id]?.total ?? 0) > 0);
  }, [sorted, onlyMine, needsYouByOutcome]);

  const counts = LIFECYCLE_METRICS.map((m) => ({
    ...m,
    count: OUTCOMES.filter((o) => getLifecycle(o) === m.lifecycle).length,
  }));

  return (
    <AppShell activeSidebar="outcomes">
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-8">
        <header className="flex items-start justify-between gap-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Outcomes{" "}
              <span className="text-muted-foreground">({OUTCOMES.length})</span>
            </h1>
            <p className="mt-1 text-base text-muted-foreground">
              All transformation outcomes across the organization
            </p>
          </div>
          <div className="flex shrink-0 overflow-hidden rounded-lg border border-card-border bg-card">
            <div
              className={cn(
                "flex min-w-[7.5rem] items-center gap-2 px-4 py-3 border-r border-card-border",
                totalNeedsYou > 0 && "bg-warning/5"
              )}
              data-testid="needs-you-tile"
            >
              <CircleAlert
                className={cn(
                  "size-4",
                  totalNeedsYou > 0 ? "text-warning" : "text-muted-foreground"
                )}
              />
              <span
                className={cn(
                  "text-base font-medium",
                  totalNeedsYou > 0 && "text-warning"
                )}
              >
                {totalNeedsYou}
              </span>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">
                Need you
              </span>
            </div>
            {counts.map((m, i) => (
              <div
                key={m.label}
                className={cn(
                  "flex min-w-[7.5rem] items-center gap-2 px-4 py-3",
                  i !== counts.length - 1 && "border-r border-card-border"
                )}
              >
                <m.Icon className="size-4 text-muted-foreground" />
                <span className="text-base font-medium">{m.count}</span>
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  {m.label}
                </span>
              </div>
            ))}
          </div>
        </header>

        <FilterRow onlyMine={onlyMine} onToggleOnlyMine={setOnlyMine} />

        <div className="overflow-hidden rounded-xl border border-card-border bg-card">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 text-left font-medium">Outcome</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Needs you</th>
                <th className="px-4 py-3 text-left font-medium">Priority</th>
                <th className="px-4 py-3 text-left font-medium">Owner</th>
                <th className="px-4 py-3 text-left font-medium">Team</th>
                <th className="px-4 py-3 text-left font-medium">Progress</th>
                <th className="px-4 py-3 text-left font-medium">Updated</th>
              </tr>
            </thead>
            <tbody data-testid="outcomes-tbody">
              {visible.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    No outcomes match the current filter.
                  </td>
                </tr>
              ) : (
                visible.map((o) => {
                  const lifecycle = getLifecycle(o);
                  const progress = getProgress(o);
                  const phase = getPhase(activePhase(o.phasesApproved));
                  const needsYou = needsYouByOutcome[o.id]?.total ?? 0;
                  const team =
                    COLLABORATION[o.id]?.stakeholders.filter(
                      (s) => s.role !== "owner"
                    ) ?? [];

                  return (
                    <tr
                      key={o.id}
                      data-needs-you={needsYou}
                      className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
                    >
                      <td className="max-w-md px-4 py-4 align-top">
                        <Link
                          href={`/outcomes/${o.id}`}
                          className="text-sm font-medium text-foreground hover:underline"
                        >
                          {o.name}
                        </Link>
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                          {o.summary}
                        </p>
                      </td>
                      <td className="px-4 py-4 align-top">
                        <StatusBadge lifecycle={lifecycle} />
                      </td>
                      <td className="px-4 py-4 align-top">
                        {needsYou > 0 ? (
                          <NeedsYouPill
                            count={needsYou}
                            href={`/outcomes/${o.id}`}
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground/60">
                            —
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <PriorityBadge priority={o.priority} />
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="flex items-center gap-3">
                          <Avatar size="sm">
                            <AvatarFallback>
                              {o.ownerName
                                .split(" ")
                                .map((p) => p[0])
                                .join("")
                                .slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="text-sm font-medium leading-tight">
                              {o.ownerName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {o.department}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top">
                        {team.length === 0 ? (
                          <span className="text-xs italic text-muted-foreground/70">
                            No team
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <AvatarGroup spacing="tight">
                              {team.slice(0, 3).map((s) => (
                                <Avatar
                                  key={s.id}
                                  size="sm"
                                  className="size-6"
                                >
                                  <AvatarFallback
                                    style={{
                                      backgroundColor: `hsl(${s.avatarHue}, 35%, 30%)`,
                                    }}
                                    className="text-foreground text-[10px]"
                                  >
                                    {s.name
                                      .split(" ")
                                      .map((p) => p[0])
                                      .join("")
                                      .slice(0, 2)}
                                  </AvatarFallback>
                                </Avatar>
                              ))}
                            </AvatarGroup>
                            {team.length > 3 ? (
                              <span className="text-xs text-muted-foreground">
                                +{team.length - 3}
                              </span>
                            ) : null}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <Progress
                              value={progress}
                              tone={lifecycle === "completed" ? "success" : "primary"}
                              className="w-32"
                            />
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {progress}%
                            </span>
                          </div>
                          {phase && lifecycle !== "completed" ? (
                            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                              <CircleAlert className="mr-0.5 inline size-2.5" />
                              {phase.label}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-top text-xs text-muted-foreground">
                        {o.updatedRelative}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-border bg-background/50 px-4 py-2 text-xs text-muted-foreground">
            <span>
              {visible.length} of {OUTCOMES.length} outcomes
              {onlyMine ? " · filtered to ones that need you" : null}
            </span>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function FilterRow({
  onlyMine,
  onToggleOnlyMine,
}: {
  onlyMine: boolean;
  onToggleOnlyMine: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">
        Filters
      </span>
      <button
        type="button"
        onClick={() => onToggleOnlyMine(!onlyMine)}
        aria-pressed={onlyMine}
        data-testid="only-mine-filter"
        className={cn(
          "flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors",
          onlyMine
            ? "border-warning/40 bg-warning/10 text-warning"
            : "border-input bg-card/40 text-foreground hover:bg-accent"
        )}
      >
        <CircleAlert className="size-3.5" />
        Show only outcomes that need me
      </button>
      {["All Statuses", "All Priorities", "All Departments"].map((label) => (
        <button
          key={label}
          type="button"
          className="flex h-8 items-center gap-1.5 rounded-md border border-input bg-card/40 px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
        >
          {label}
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </button>
      ))}
    </div>
  );
}
