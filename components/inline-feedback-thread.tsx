"use client";

import { FeedbackThread } from "@/components/feedback-thread";
import type { ApprovalState } from "@/lib/approval";
import {
  liveThreadToFeedbackItem,
  useAllLiveThreads,
  useThread,
  type ThreadSeed,
} from "@/lib/feedback-threads-store";

/**
 * Inline feedback thread used wherever an `ApprovalTriplet` lives. Wires the
 * shared store to the existing `<FeedbackThread />`.
 *
 * Render it conditionally based on `useThread(seed, fallback).isOpen`.
 */
export function InlineFeedbackThread({
  seed,
  fallbackApproval,
}: {
  seed: ThreadSeed;
  fallbackApproval: ApprovalState;
}) {
  const thread = useThread(seed, fallbackApproval);
  const live = useAllLiveThreads().find((t) => t.itemId === seed.itemId);
  if (!live) return null;
  const item = liveThreadToFeedbackItem(live, thread.currentUser);

  return (
    <div className="mt-1 rounded-xl border border-primary/30 bg-primary/[0.04]">
      <FeedbackThread
        item={item}
        messages={live.messages}
        currentUser={thread.currentUser}
        density="compact"
        onAccept={() => thread.setState("approved")}
        onReject={() => thread.setState("rejected")}
        onReply={(body) => thread.appendMessage(body)}
      />
    </div>
  );
}
