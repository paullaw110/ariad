"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bot,
  Check,
  Inbox,
  MessageSquare,
  Sparkles,
  X,
} from "lucide-react";

import { AriadChat } from "@/components/ariad-chat";
import { RoleBadge } from "@/components/role-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { OutcomeCollaboration, FeedbackItem } from "@/lib/collaboration";
import { getOpenAiFindings } from "@/lib/copilot-findings";
import {
  liveThreadToFeedbackItem,
  useAllLiveThreads,
  useReopenThread,
  type LiveThread,
} from "@/lib/feedback-threads-store";
import { cn } from "@/lib/utils";

type TabId = "feedback" | "copilot" | "activity";

const TABS: Array<{ id: TabId; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: "copilot", label: "Ariad", Icon: Bot },
  { id: "feedback", label: "Requests", Icon: MessageSquare },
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
  const [tab, setTab] = useState<TabId>("copilot");
  const liveThreads = useAllLiveThreads();
  const reopenThread = useReopenThread();

  // Overview already has Change requests + Activity rendered on-page, so the
  // inspector only needs Ariad there.
  const isOverview = activeSection === "overview";
  const visibleTabs = isOverview
    ? TABS.filter((t) => t.id === "copilot")
    : TABS;
  const effectiveTab: TabId = isOverview ? "copilot" : tab;

  const liveThreadsForSection = liveThreads
    .filter((t) => t.state === "in_thread")
    .filter((t) => sectionMatches(t.seed.section, activeSection));

  const allFeedback = collaboration?.feedback ?? [];
  const pendingForSection = allFeedback
    .filter((f) => f.status === "pending")
    .filter((f) => sectionMatches(f.section, activeSection));
  const decidedForSection = allFeedback
    .filter((f) => f.status !== "pending")
    .filter((f) => sectionMatches(f.section, activeSection));
  const feedbackBadgeCount = pendingForSection.length + liveThreadsForSection.length;

  const allAiSurfaced = getOpenAiFindings(outcomeId);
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
        {visibleTabs.map((t) => {
          const isActive = effectiveTab === t.id;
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
              {t.id === "feedback" && feedbackBadgeCount > 0 ? (
                <span className="rounded-full bg-warning/20 px-1.5 text-[10px] font-semibold text-warning">
                  {feedbackBadgeCount}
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

      <div className="flex min-h-0 flex-1 flex-col p-3">
        <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-wide text-muted-foreground/70">
          <span>Scope: {prettySection(activeSection)}</span>
          <Link
            href={`/outcomes/${outcomeId}/activity`}
            className="hover:text-foreground"
          >
            View all →
          </Link>
        </div>

        {effectiveTab === "feedback" ? (
          <div className="flex-1 overflow-y-auto">
            <FeedbackList
              items={pendingForSection}
              liveThreads={liveThreadsForSection}
              onReopenThread={(itemId) => {
                reopenThread(itemId);
                if (typeof document !== "undefined") {
                  requestAnimationFrame(() => {
                    document
                      .getElementById(`thread-${itemId}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  });
                }
              }}
            />
          </div>
        ) : effectiveTab === "copilot" ? (
          <AriadChat
            outcomeId={outcomeId}
            section={activeSection}
            aiFindings={aiForSection}
          />
        ) : (
          <div className="flex-1 overflow-y-auto">
            <ActivityList items={decidedForSection} />
          </div>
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

function FeedbackList({
  items,
  liveThreads,
  onReopenThread,
}: {
  items: FeedbackItem[];
  liveThreads: LiveThread[];
  onReopenThread: (itemId: string) => void;
}) {
  if (items.length === 0 && liveThreads.length === 0) {
    return (
      <EmptyState
        icon={<Check className="size-4 text-success" />}
        title="No pending requests"
        sub="Nothing waiting on a decision in this section."
      />
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {liveThreads.map((t) => {
        const item = liveThreadToFeedbackItem(t, { name: "you", role: "owner" });
        return (
          <li
            key={`live-${t.itemId}`}
            className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/[0.04] p-3"
          >
            <header className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                <MessageSquare className="size-2.5" />
                Live thread
              </span>
              <span className="ml-auto text-[10px] text-muted-foreground">
                {t.messages.length} {t.messages.length === 1 ? "reply" : "replies"}
              </span>
            </header>
            <p className="text-xs font-medium leading-snug">{item.summary || t.seed.targetSection}</p>
            <p className="line-clamp-2 text-[10px] text-muted-foreground">
              {t.seed.targetStepLabel}
            </p>
            <button
              type="button"
              onClick={() => onReopenThread(t.itemId)}
              className="self-end rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Open thread →
            </button>
          </li>
        );
      })}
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
