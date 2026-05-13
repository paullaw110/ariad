import Link from "next/link";
import {
  BadgeCheck,
  ChevronDown,
  CircleAlert,
  CircleDashed,
  ClipboardList,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { PriorityBadge, StatusBadge } from "@/components/status-badge";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { COLLABORATION } from "@/lib/collaboration";
import { getLifecycle, getProgress, OUTCOMES } from "@/lib/outcomes";
import {
  activePhase,
  getPhase,
  type OutcomeLifecycle,
} from "@/lib/phases";
import { cn } from "@/lib/utils";

const METRICS: Array<{
  lifecycle: OutcomeLifecycle | "active_active";
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  match: (l: OutcomeLifecycle) => boolean;
}> = [
  {
    lifecycle: "active",
    label: "Active",
    Icon: CircleDashed,
    match: (l) => l === "active",
  },
  {
    lifecycle: "planning",
    label: "Planning",
    Icon: ClipboardList,
    match: (l) => l === "planning",
  },
  {
    lifecycle: "completed",
    label: "Completed",
    Icon: BadgeCheck,
    match: (l) => l === "completed",
  },
];

export default function HomePage() {
  const counts = METRICS.map((m) => ({
    ...m,
    count: OUTCOMES.filter((o) => m.match(getLifecycle(o))).length,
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

        <FilterRow />

        <div className="overflow-hidden rounded-xl border border-card-border bg-card">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 text-left font-medium">Outcome</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Priority</th>
                <th className="px-4 py-3 text-left font-medium">Owner</th>
                <th className="px-4 py-3 text-left font-medium">Team</th>
                <th className="px-4 py-3 text-left font-medium">Progress</th>
                <th className="px-4 py-3 text-left font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {OUTCOMES.map((o) => {
                const lifecycle = getLifecycle(o);
                const progress = getProgress(o);
                const phase = getPhase(activePhase(o.phasesApproved));
                const team =
                  COLLABORATION[o.id]?.stakeholders.filter(
                    (s) => s.role !== "owner"
                  ) ?? [];

                return (
                  <tr
                    key={o.id}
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
              })}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-border bg-background/50 px-4 py-2 text-xs text-muted-foreground">
            <span>
              {OUTCOMES.length} of {OUTCOMES.length} outcomes
            </span>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function FilterRow() {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">
        Filters
      </span>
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
