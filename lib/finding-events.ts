"use client";

import { useEffect } from "react";

/**
 * Lightweight event channel for cross-component intents that don't fit cleanly
 * into the discovery state provider. Today: the Inspector's "Apply as
 * correction" button needs to ask a SystemCard (rendered elsewhere in the
 * tree) to enter edit mode. Window CustomEvent is simpler than threading a
 * shared ref through the layout.
 */
const EDIT_FINDING_EVENT = "ariad:request-edit-finding";

interface EditFindingDetail {
  findingId: string;
  /** Optional context message — e.g. the assignee's most recent thread reply.
   *  The card can render this as a banner above the edit form. */
  contextNote?: string;
}

export function requestEditFinding(detail: EditFindingDetail): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<EditFindingDetail>(EDIT_FINDING_EVENT, { detail })
  );
}

/**
 * Subscribe to edit-finding requests. The callback receives the full detail
 * payload; consumers should check `findingId` matches before reacting.
 */
export function useEditFindingRequest(
  callback: (detail: EditFindingDetail) => void
): void {
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<EditFindingDetail>;
      callback(ce.detail);
    };
    window.addEventListener(EDIT_FINDING_EVENT, handler);
    return () => window.removeEventListener(EDIT_FINDING_EVENT, handler);
  }, [callback]);
}

// ── Reveal-thread intent ──────────────────────────────────────────────────
// The Inspector's "Open thread →" lives in a different part of the tree from
// the finding cards. Flipping the thread's `open` flag isn't enough — the
// card may be collapsed, so the thread isn't even mounted. This asks the
// card's list to expand the finding and open its comment section, after which
// the detail scrolls itself into view.
const REVEAL_THREAD_EVENT = "ariad:request-reveal-finding-thread";

interface RevealThreadDetail {
  findingId: string;
}

export function requestRevealFindingThread(findingId: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<RevealThreadDetail>(REVEAL_THREAD_EVENT, {
      detail: { findingId },
    })
  );
}

export function useRevealFindingThreadRequest(
  callback: (detail: RevealThreadDetail) => void
): void {
  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<RevealThreadDetail>;
      callback(ce.detail);
    };
    window.addEventListener(REVEAL_THREAD_EVENT, handler);
    return () => window.removeEventListener(REVEAL_THREAD_EVENT, handler);
  }, [callback]);
}
