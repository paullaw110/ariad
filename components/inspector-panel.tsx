"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import {
  Check,
  MessageSquare,
  Sparkles,
  X,
} from "lucide-react";

import { AriadChat } from "@/components/ariad-chat";
import { FindingDetailPane } from "@/components/finding-detail-pane";
import { RoleBadge } from "@/components/role-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { OutcomeCollaboration, FeedbackItem } from "@/lib/collaboration";
import { getOpenAiFindings } from "@/lib/copilot-findings";
import { useDiscoveryState } from "@/lib/discovery-state";
import {
  liveThreadToFeedbackItem,
  useAllLiveThreads,
  useFeedbackDecisions,
  useFeedbackThreadActions,
  useReopenThread,
  type FeedbackDecision,
  type LiveThread,
} from "@/lib/feedback-threads-store";
import {
  requestEditFinding,
  requestRevealFindingThread,
} from "@/lib/finding-events";
import {
  consumePendingFocusFinding,
  consumePendingRailTab,
  useFocusFindingListener,
  useSetRailTabListener,
  useUnfocusFindingListener,
  type FocusKind,
  type RailTab,
} from "@/lib/finding-focus";
import { scrollToFinding } from "@/lib/scroll-helpers";
import { cn } from "@/lib/utils";

export function InspectorPanel({
  outcomeId,
  collaboration,
  activeSection,
  open,
  onClose,
}: {
  outcomeId: string;
  collaboration: OutcomeCollaboration | undefined;
  activeSection: string;
  open: boolean;
  onClose: () => void;
}) {
  const [focused, setFocused] = useState<{ id: string; kind: FocusKind } | null>(
    () => {
      const p = consumePendingFocusFinding();
      return p ? { id: p.findingId, kind: p.kind ?? "finding" } : null;
    }
  );
  const liveThreads = useAllLiveThreads();
  const reopenThread = useReopenThread();
  const feedbackDecisions = useFeedbackDecisions();
  const { setState: setThreadState, decideFeedback } =
    useFeedbackThreadActions();
  const discovery = useDiscoveryState();

  // Card-chip / dependency-row clicks → focus this item in the rail.
  useFocusFindingListener(
    useCallback((d) => {
      setFocused({ id: d.findingId, kind: d.kind ?? "finding" });
    }, [])
  );
  useUnfocusFindingListener(
    useCallback(() => {
      setFocused(null);
    }, [])
  );

  // Dim-scope tabs (Assistant | Threads). The page-header buttons dispatch
  // "copilot" / "feedback" tab intents — map those onto the two tabs.
  const [dimTab, setDimTab] = useState<"assistant" | "threads">(() =>
    consumePendingRailTab() === "feedback" ? "threads" : "assistant"
  );
  useSetRailTabListener(
    useCallback((t: RailTab) => {
      setDimTab(t === "feedback" ? "threads" : "assistant");
    }, [])
  );

  // Resolve the focused finding + its dim. Other entity types (dependencies,
  // skill gaps, governance gaps, compliance) expand inline on the page rather
  // than scoping the rail, so only findings reach the item-scoped pane.
  const focusedContext = (() => {
    if (!focused) return null;
    for (const d of discovery.dimensions) {
      const f = d.findings.find((x) => x.id === focused.id);
      if (f) return { kind: "finding" as const, finding: f, dimension: d };
    }
    return null;
  })();
  const focusedStakeholders = collaboration?.stakeholders ?? [];

  // Overview already has Change requests + Activity rendered on-page, so the
  // inspector hides the Threads section there.
  const isOverview = activeSection === "overview";

  const liveThreadsForSection = liveThreads
    .filter((t) => t.state === "in_thread")
    .filter((t) => sectionMatches(t.seed.section, activeSection));

  const allFeedback = collaboration?.feedback ?? [];
  // Overlay client-side decisions on top of the seed status, then split.
  const effectiveFeedback = allFeedback.map((f) => {
    const dec = feedbackDecisions.get(f.id);
    if (!dec) return f;
    return {
      ...f,
      status: dec.state,
      decisionBy: dec.by,
      decisionRelative: dec.atRelative,
    };
  });
  const pendingForSection = effectiveFeedback
    .filter((f) => f.status === "pending")
    .filter((f) => sectionMatches(f.section, activeSection));
  const decidedForSection = effectiveFeedback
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

  // Single aside that animates width — closed: w-0, open: w-[400px] in both
  // dim- and item-scope so the panel doesn't resize when a finding is selected.
  // Always mounted so the transition has something to animate from; content is
  // read-only when closed (pointer-events disabled, overflow hidden).
  const widthClass = !open ? "w-0" : "w-[400px]";

  if (focusedContext) {
    return (
      <aside
        data-rail-open={open}
        data-rail-scope="item"
        className={cn(
          "flex shrink-0 flex-col overflow-hidden border-l border-sidebar-border bg-sidebar/30 transition-[width] duration-200 ease-out",
          widthClass,
          !open && "pointer-events-none"
        )}
      >
        <FindingDetailPane
          finding={focusedContext.finding}
          dimensionId={focusedContext.dimension.id}
          dimensionLabel={focusedContext.dimension.label}
          stakeholders={focusedStakeholders}
          onBack={() => setFocused(null)}
          onClose={onClose}
        />
      </aside>
    );
  }

  // Tabs mirror the item panel (Assistant | Threads). Overview hides Threads
  // (it renders change requests + activity on-page), so only the chat shows.
  const showThreadsTab = !isOverview;
  const effectiveDimTab =
    dimTab === "threads" && showThreadsTab ? "threads" : "assistant";

  return (
    <aside
      data-rail-open={open}
      data-rail-scope="dim"
      className={cn(
        "flex shrink-0 flex-col overflow-hidden border-l border-sidebar-border bg-sidebar/30 transition-[width] duration-200 ease-out",
        widthClass,
        !open && "pointer-events-none"
      )}
    >
      <header className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border px-3 text-[10px] uppercase tracking-wide text-muted-foreground/70">
        <span className="truncate">Scope: {prettySection(activeSection)}</span>
        <div className="flex items-center gap-1.5">
          <Link
            href={`/outcomes/${outcomeId}/activity`}
            className="hover:text-foreground"
          >
            View all →
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="inline-flex size-5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        </div>
      </header>

      {showThreadsTab ? (
        <div className="flex shrink-0 items-center gap-1 border-b border-sidebar-border px-2">
          <DimTabBtn
            active={effectiveDimTab === "assistant"}
            onClick={() => setDimTab("assistant")}
            icon={<Sparkles className="size-3.5" />}
            count={aiForSection.length}
          >
            AI Interview
          </DimTabBtn>
          <DimTabBtn
            active={effectiveDimTab === "threads"}
            onClick={() => setDimTab("threads")}
            icon={<MessageSquare className="size-3.5" />}
            count={feedbackBadgeCount}
          >
            Comments
          </DimTabBtn>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col">
        {effectiveDimTab === "threads" ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
            <FeedbackList
              items={pendingForSection}
              decidedItems={decidedForSection}
              liveThreads={liveThreadsForSection}
              onDecideFeedback={(item, state) =>
                decideFeedback(item.id, state, {
                  summary: item.summary,
                  submittedBy: item.submittedBy,
                })
              }
              onReopenThread={(itemId) => {
                // Expand the thread's messages, then ask the finding card to
                // expand + open its comments so the thread is actually mounted
                // and on screen. The card scrolls itself into view once shown.
                reopenThread(itemId);
                requestRevealFindingThread(itemId);
              }}
              onApplyAsCorrection={(thread) => {
                scrollToFinding(thread.itemId);
                const lastMessage =
                  thread.messages[thread.messages.length - 1]?.body ??
                  thread.seed.proposedValue;
                window.setTimeout(() => {
                  requestEditFinding({
                    findingId: thread.itemId,
                    contextNote: lastMessage,
                  });
                }, 250);
                setThreadState(thread.itemId, "approved");
              }}
            />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col px-3 py-3">
            <AriadChat
              outcomeId={outcomeId}
              section={activeSection}
              aiFindings={aiForSection}
            />
          </div>
        )}
      </div>
    </aside>
  );
}

function DimTabBtn({
  active,
  onClick,
  icon,
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "-mb-px inline-flex items-center gap-1.5 border-b-2 px-2 py-2 text-sm font-medium transition-colors",
        active
          ? "border-primary text-primary"
          : "border-transparent text-muted-foreground hover:text-foreground"
      )}
    >
      {icon}
      {children}
      {count && count > 0 ? (
        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-border bg-background px-1 text-[10px] font-medium text-foreground">
          {count}
        </span>
      ) : null}
    </button>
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
  decidedItems,
  liveThreads,
  onReopenThread,
  onApplyAsCorrection,
  onDecideFeedback,
}: {
  items: FeedbackItem[];
  decidedItems: FeedbackItem[];
  liveThreads: LiveThread[];
  onReopenThread: (itemId: string) => void;
  onApplyAsCorrection: (thread: LiveThread) => void;
  onDecideFeedback: (item: FeedbackItem, state: FeedbackDecision["state"]) => void;
}) {
  if (
    items.length === 0 &&
    liveThreads.length === 0 &&
    decidedItems.length === 0
  ) {
    return (
      <EmptyState
        icon={<Check className="size-4 text-success" />}
        title="No feedback yet"
        sub="Pending requests and recent decisions will show here."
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
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {t.anchor === "discovery.finding" ? (
                <>
                  <button
                    type="button"
                    onClick={() => scrollToFinding(t.itemId)}
                    className="rounded-md border border-card-border bg-card/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    → Finding
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyAsCorrection(t)}
                    className="rounded-md border border-success/40 bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success transition-colors hover:bg-success/20"
                    title="Open the finding in edit mode with the team's response as context"
                  >
                    Apply as correction
                  </button>
                </>
              ) : null}
              <button
                type="button"
                onClick={() => onReopenThread(t.itemId)}
                className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Open thread →
              </button>
            </div>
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
              onClick={() => onDecideFeedback(f, "rejected")}
              className="rounded-md px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="inline size-3" /> Reject
            </button>
            <button
              type="button"
              onClick={() => onDecideFeedback(f, "accepted")}
              className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Check className="inline size-3" /> Accept
            </button>
          </div>
        </li>
      ))}
      {decidedItems.length > 0 ? (
        <>
          <li className="mt-2 px-1 text-[10px] uppercase tracking-wide text-muted-foreground/70">
            Recent decisions
          </li>
          {decidedItems.map((f) => {
            const accepted = f.status === "accepted";
            return (
              <li
                key={`decided-${f.id}`}
                className="flex items-start gap-2 rounded-md border border-border bg-background/30 px-2 py-1.5"
              >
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
        </>
      ) : null}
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
