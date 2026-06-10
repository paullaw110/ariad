"use client";

import { useDiscoveryState } from "./discovery-state";
import { useAllLiveThreads } from "./feedback-threads-store";

/**
 * Aggregate "is there anything to talk about on this finding?" counts.
 * Drives the small history chip we render on each card.
 *
 *   - threadOpen / threadResolved / threadPending — team thread on this item
 *   - corrections — total Ariad corrections logged against it
 *   - pendingCorrections — corrections waiting for approval
 *
 * Total is the headline count rendered on the chip. The chip is hidden
 * entirely when total === 0 to keep clean cards uncluttered.
 */
export function useFindingHistory(findingId: string) {
  const discovery = useDiscoveryState();
  const liveThreads = useAllLiveThreads();

  const thread = liveThreads.find((t) => t.itemId === findingId);
  const corrections = discovery.correctionLog.filter(
    (e) => e.findingId === findingId
  );
  const pendingCorrections = corrections.filter((e) => e.status === "pending");

  const hasOpenThread =
    thread?.state === "in_thread" || thread?.state === "pending";
  const hasResolvedThread =
    thread?.state === "approved" || thread?.state === "rejected";

  // Headline count — team thread (if any) + corrections.
  const total =
    (hasOpenThread || hasResolvedThread ? 1 : 0) + corrections.length;

  return {
    total,
    hasOpenThread,
    hasResolvedThread,
    threadMessageCount: thread?.messages.length ?? 0,
    corrections: corrections.length,
    pendingCorrections: pendingCorrections.length,
  };
}
