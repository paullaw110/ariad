"use client";

import { Bot, MessageSquare } from "lucide-react";

import {
  useAllLiveThreads,
  useFeedbackDecisions,
} from "@/lib/feedback-threads-store";
import { openInspector } from "@/lib/finding-focus";
import type { DimensionId } from "@/lib/section-state";

/**
 * Two header-level rail entry points shown alongside `Ask team...`:
 *
 *   - "Ask Ariad about [Dim]" — opens the rail to the Ariad tab (walkthrough,
 *     interview, free Q&A about the dimension as a whole). Replaces the
 *     always-on dim chat in the rail with an explicit, on-demand action.
 *   - "Threads (N)" — opens the rail to the Threads inbox, scoped to this
 *     dim. Lets the lead scan everything pending in one place without keeping
 *     the rail permanently open.
 */
export function DimensionAskAriadButton({
  dimensionLabel,
}: {
  dimensionLabel: string;
}) {
  return (
    <button
      type="button"
      onClick={() => openInspector({ tab: "copilot" })}
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-primary/30 bg-primary/[0.06] px-3 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
    >
      <Bot className="size-3.5" />
      Ask Ariad about {dimensionLabel}
    </button>
  );
}

export function DimensionThreadsPill({
  dimensionId,
  /** Server-seeded pending FeedbackItem IDs for this dim. The pill combines
   *  these with in-session live threads and minus anything the user has
   *  decided this session so the count stays honest. */
  seededFeedbackIds,
}: {
  dimensionId: DimensionId;
  seededFeedbackIds: string[];
}) {
  const liveThreads = useAllLiveThreads();
  const feedbackDecisions = useFeedbackDecisions();

  const liveCount = liveThreads.filter(
    (t) =>
      (t.state === "in_thread" || t.state === "pending") &&
      t.seed.section === `discovery.${dimensionId}`
  ).length;
  // Subtract decided ones — Accept/Reject in this session moves them out of
  // the open queue even though the seed still says pending.
  const pendingSeeded = seededFeedbackIds.filter(
    (id) => !feedbackDecisions.has(id)
  ).length;
  const openCount = liveCount + pendingSeeded;

  if (openCount === 0) return null;

  return (
    <button
      type="button"
      onClick={() => openInspector({ tab: "feedback" })}
      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-warning/30 bg-warning/10 px-3 text-xs font-medium text-warning transition-colors hover:bg-warning/20"
      title="Open the threads inbox in the inspector"
    >
      <MessageSquare className="size-3.5" />
      {openCount} open {openCount === 1 ? "thread" : "threads"}
    </button>
  );
}
