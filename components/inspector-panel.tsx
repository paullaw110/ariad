"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bot,
  Check,
  Inbox,
  MessageSquare,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { RoleBadge } from "@/components/role-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { OutcomeCollaboration, FeedbackItem } from "@/lib/collaboration";
import { getDiscovery, type DiscoveryFinding } from "@/lib/discovery";
import { cn } from "@/lib/utils";

type TabId = "feedback" | "copilot" | "people" | "activity";

const TABS: Array<{ id: TabId; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: "feedback", label: "Feedback", Icon: MessageSquare },
  { id: "copilot", label: "Co-pilot", Icon: Bot },
  { id: "people", label: "People", Icon: Users },
  { id: "activity", label: "Activity", Icon: Inbox },
];

export function InspectorPanel({
  outcomeId,
  collaboration,
  activeSection,
}: {
  outcomeId: string;
  collaboration: OutcomeCollaboration | undefined;
  activeSection: string;
}) {
  const [tab, setTab] = useState<TabId>("feedback");

  const allFeedback = collaboration?.feedback ?? [];
  const pendingForSection = allFeedback
    .filter((f) => f.status === "pending")
    .filter((f) => sectionMatches(f.section, activeSection));
  const decidedForSection = allFeedback
    .filter((f) => f.status !== "pending")
    .filter((f) => sectionMatches(f.section, activeSection));

  const discovery = getDiscovery(outcomeId);
  const allAiSurfaced = (discovery?.dimensions ?? []).flatMap((d) =>
    d.findings
      .filter((f) => f.aiSurfaced && f.status === "open" && f.approval !== "rejected")
      .map((f) => ({ finding: f, dimensionLabel: d.label, dimensionId: d.id }))
  );
  const aiForSection = allAiSurfaced.filter((item) => {
    if (!activeSection || activeSection === "overview") return true;
    if (activeSection === "discovery") return true;
    if (activeSection.startsWith("discovery.")) {
      const dim = activeSection.split(".")[1];
      return item.dimensionId === dim;
    }
    return false;
  });

  return (
    <aside className="flex w-[320px] shrink-0 flex-col border-l border-sidebar-border bg-sidebar/30">
      <div className="flex h-9 shrink-0 items-center gap-1 border-b border-sidebar-border px-2">
        {TABS.map((t) => {
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                isActive
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <t.Icon className="size-3.5" />
              {t.label}
              {t.id === "feedback" && pendingForSection.length > 0 ? (
                <span className="rounded-full bg-warning/20 px-1.5 text-[10px] font-semibold text-warning">
                  {pendingForSection.length}
                </span>
              ) : null}
              {t.id === "copilot" && aiForSection.length > 0 ? (
                <span className="rounded-full bg-primary/20 px-1.5 text-[10px] font-semibold text-primary">
                  {aiForSection.length}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-wide text-muted-foreground/70">
          <span>Scope: {prettySection(activeSection)}</span>
          <Link
            href={`/outcomes/${outcomeId}/activity`}
            className="hover:text-foreground"
          >
            View all →
          </Link>
        </div>

        {tab === "feedback" ? (
          <FeedbackList items={pendingForSection} />
        ) : tab === "copilot" ? (
          <CopilotList items={aiForSection} outcomeId={outcomeId} />
        ) : tab === "people" ? (
          <PeopleList
            stakeholders={collaboration?.stakeholders ?? []}
            outcomeId={outcomeId}
          />
        ) : (
          <ActivityList items={decidedForSection} />
        )}
      </div>
    </aside>
  );
}

function sectionMatches(itemSection: string, active: string): boolean {
  if (!active || active === "overview") {
    // Overview is the landing; show only overview-tagged feedback
    return itemSection === "overview";
  }
  if (active === "discovery") return itemSection.startsWith("discovery");
  return itemSection === active || itemSection.startsWith(active + ".");
}

function prettySection(s: string) {
  if (s === "overview") return "Overview";
  if (s === "discovery") return "Discovery";
  if (s.startsWith("discovery.")) {
    const dim = s.split(".")[1];
    return `Discovery · ${dim.charAt(0).toUpperCase() + dim.slice(1)}`;
  }
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function FeedbackList({ items }: { items: FeedbackItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Check className="size-4 text-success" />}
        title="No pending feedback"
        sub="Nothing waiting on a decision in this section."
      />
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {items.map((f) => (
        <li
          key={f.id}
          className="flex flex-col gap-2 rounded-lg border border-card-border bg-card p-3"
        >
          <header className="flex items-center gap-2">
            <Avatar size="sm" className="size-6">
              <AvatarFallback className="text-[10px]">
                {f.submittedBy
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-xs font-medium">{f.submittedBy}</span>
              <span className="text-[10px] text-muted-foreground">
                {f.submittedRelative} · {f.targetSection}
              </span>
            </div>
            <RoleBadge role={f.submittedByRole} size="sm" />
          </header>
          <p className="text-xs leading-snug text-foreground">{f.summary}</p>
          {f.downstreamImpact.length > 0 ? (
            <p className="flex items-center gap-1 text-[10px] text-warning">
              <Sparkles className="size-3" />
              {f.downstreamImpact.length} downstream section
              {f.downstreamImpact.length === 1 ? "" : "s"} would regenerate
            </p>
          ) : null}
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              className="rounded-md px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="inline size-3" /> Reject
            </button>
            <button
              type="button"
              className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Check className="inline size-3" /> Accept
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function PeopleList({
  stakeholders,
  outcomeId,
}: {
  stakeholders: OutcomeCollaboration["stakeholders"];
  outcomeId: string;
}) {
  const inviteHref = `/outcomes/${outcomeId}/activity?invite=1`;
  if (stakeholders.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <EmptyState
          icon={<Users className="size-4 text-muted-foreground" />}
          title="No collaborators yet"
          sub="Invite contributors and approvers to this outcome."
        />
        <Link
          href={inviteHref}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <UserPlus className="size-3.5" />
          Invite collaborator
        </Link>
      </div>
    );
  }
  return (
    <>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
          {stakeholders.length} on this outcome
        </span>
        <Link
          href={inviteHref}
          className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary transition-colors hover:bg-primary/15"
        >
          <UserPlus className="size-3" />
          Invite
        </Link>
      </div>
      <ul className="flex flex-col gap-1">
      {stakeholders.map((s) => (
        <li
          key={s.id}
          className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent/40"
        >
          <Avatar size="sm" className="size-7">
            <AvatarFallback
              style={{ backgroundColor: `hsl(${s.avatarHue}, 35%, 30%)` }}
              className="text-foreground text-[10px]"
            >
              {s.name
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-xs font-medium">{s.name}</span>
            <span className="truncate text-[10px] text-muted-foreground">
              {s.title}
            </span>
          </div>
          <RoleBadge role={s.role} size="sm" />
        </li>
      ))}
      </ul>
    </>
  );
}

function CopilotList({
  items,
  outcomeId,
}: {
  items: { finding: DiscoveryFinding; dimensionLabel: string; dimensionId: string }[];
  outcomeId: string;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Bot className="size-4 text-muted-foreground" />}
        title="No AI suggestions"
        sub="The co-pilot will surface findings here as connectors return data."
      />
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {items.map(({ finding, dimensionLabel, dimensionId }) => (
        <li
          key={finding.id}
          className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3"
        >
          <header className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
              <Bot className="size-2.5" />
              AI · {dimensionLabel}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {finding.updatedRelative}
            </span>
          </header>
          <p className="text-xs font-medium leading-snug">{finding.title}</p>
          <p className="line-clamp-2 text-[11px] text-muted-foreground">
            {finding.description}
          </p>
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              className="rounded-md px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              Dismiss
            </button>
            <Link
              href={`/outcomes/${outcomeId}/discovery/${dimensionId}`}
              className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Open in {dimensionLabel}
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ActivityList({ items }: { items: FeedbackItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Inbox className="size-4 text-muted-foreground" />}
        title="No recent activity"
        sub="Decisions in this section will show here."
      />
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-border">
      {items.map((f) => {
        const accepted = f.status === "accepted";
        return (
          <li key={f.id} className="flex items-start gap-2 py-2">
            <span
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[10px]",
                accepted
                  ? "bg-success/15 text-success"
                  : "bg-destructive/15 text-destructive"
              )}
            >
              {accepted ? <Check className="size-3" /> : <X className="size-3" />}
            </span>
            <div className="flex flex-col">
              <span className="text-xs">
                <span className="font-medium">{f.submittedBy}</span>
                <span className="text-muted-foreground"> · {f.summary}</span>
              </span>
              <span className="text-[10px] text-muted-foreground">
                {accepted ? "Accepted" : "Rejected"} by {f.decisionBy ?? "—"} ·{" "}
                {f.decisionRelative ?? "—"}
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function EmptyState({
  icon,
  title,
  sub,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-border bg-background/30 px-3 py-6 text-center">
      <div className="flex size-7 items-center justify-center rounded-full bg-muted">
        {icon}
      </div>
      <p className="text-xs font-medium">{title}</p>
      <p className="text-[10px] text-muted-foreground">{sub}</p>
    </div>
  );
}
