"use client";

import { useEffect, useSyncExternalStore } from "react";

import type { DimensionId } from "./section-state";

/**
 * Lightweight pub/sub bridging cards / page-header actions and the InspectorPanel.
 *
 * Three concerns the rail needs to react to:
 *   1. Open the rail at all (when collapsed by default).
 *   2. Scope to a specific finding (item-scoped detail pane).
 *   3. Scope to a dimension and a tab (Ariad chat vs Threads inbox).
 *
 * Cards / page-headers dispatch one of these intents; OutcomeWorkspaceShell
 * listens for "open" and forces the rail open; InspectorPanel listens for
 * scope changes and swaps its body.
 */

export type RailTab = "copilot" | "feedback";

/** What kind of entity the item-scoped pane is showing. Only findings scope
 *  the rail today — other entity types (dependencies, skill gaps, governance
 *  gaps, compliance) expand inline on the page instead. */
export type FocusKind = "finding";

const EVENT_OPEN = "ariad:open-inspector";
const EVENT_CLOSE = "ariad:close-inspector";
const EVENT_FOCUS_FINDING = "ariad:focus-finding";
const EVENT_UNFOCUS_FINDING = "ariad:unfocus-finding";
const EVENT_SET_TAB = "ariad:set-rail-tab";

// Module-level holders so requests that fire while the inspector is
// unmounted (rail collapsed) aren't lost — the inspector reads + clears
// these on mount and after each event.
let pendingRailTab: RailTab | null = null;
let pendingFocusFinding: FocusFindingDetail | null = null;

// Module-level "currently focused finding id". Finding cards subscribe via
// useFocusedFindingId() so they can render a selected state when the rail is
// scoped to them. Kept here (rather than in InspectorPanel state) so any
// descendant of the workspace can read it without prop-drilling.
let currentFocusedId: string | null = null;
let currentFocusedKind: FocusKind = "finding";
const focusSubscribers = new Set<() => void>();

function setCurrentFocused(id: string | null, kind: FocusKind = "finding") {
  if (currentFocusedId === id && currentFocusedKind === kind) return;
  currentFocusedId = id;
  currentFocusedKind = kind;
  focusSubscribers.forEach((fn) => fn());
}

function subscribeFocus(cb: () => void) {
  focusSubscribers.add(cb);
  return () => {
    focusSubscribers.delete(cb);
  };
}

export function useFocusedFindingId(): string | null {
  return useSyncExternalStore(
    subscribeFocus,
    () => (currentFocusedKind === "finding" ? currentFocusedId : null),
    () => null
  );
}


export function consumePendingRailTab(): RailTab | null {
  const t = pendingRailTab;
  pendingRailTab = null;
  return t;
}

export function consumePendingFocusFinding(): FocusFindingDetail | null {
  const f = pendingFocusFinding;
  pendingFocusFinding = null;
  return f;
}

export interface OpenInspectorDetail {
  /** Set when opening into an item-scoped view. */
  findingId?: string;
  findingLabel?: string;
  /** Entity kind for the item-scoped view. Defaults to "finding". */
  kind?: FocusKind;
  /** When opening into the dim-scoped tabs view, pick which tab. */
  tab?: RailTab;
  /** Which dim is in scope (used by the item-scoped pane to find the finding). */
  dimensionId?: DimensionId;
}

export interface FocusFindingDetail {
  findingId: string;
  findingLabel?: string;
  kind?: FocusKind;
}

export function openInspector(detail: OpenInspectorDetail = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT_OPEN, { detail }));
  if (detail.findingId) {
    const kind = detail.kind ?? "finding";
    // Stash for the inspector to read on first mount — covers the race
    // where the rail is collapsed and the focus event fires before the
    // pane has registered its listener.
    pendingFocusFinding = {
      findingId: detail.findingId,
      findingLabel: detail.findingLabel,
      kind,
    };
    setCurrentFocused(detail.findingId, kind);
    window.dispatchEvent(
      new CustomEvent(EVENT_FOCUS_FINDING, {
        detail: {
          findingId: detail.findingId,
          findingLabel: detail.findingLabel,
          kind,
        } satisfies FocusFindingDetail,
      })
    );
  } else {
    setCurrentFocused(null);
    window.dispatchEvent(new CustomEvent(EVENT_UNFOCUS_FINDING));
    if (detail.tab) {
      // Stash for mount-time pickup AND fire the live event for already-
      // mounted listeners. Either path sets the tab; consumer clears the
      // holder so a stale value doesn't bleed into a later open.
      pendingRailTab = detail.tab;
      window.dispatchEvent(
        new CustomEvent(EVENT_SET_TAB, { detail: { tab: detail.tab } })
      );
    }
  }
}

export function focusFinding(detail: FocusFindingDetail) {
  openInspector({ findingId: detail.findingId, findingLabel: detail.findingLabel });
}


export function unfocusFinding() {
  setCurrentFocused(null);
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT_UNFOCUS_FINDING));
}

export function closeInspector() {
  setCurrentFocused(null);
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT_CLOSE));
}

export function useCloseInspectorListener(handler: () => void) {
  useEffect(() => {
    window.addEventListener(EVENT_CLOSE, handler);
    return () => window.removeEventListener(EVENT_CLOSE, handler);
  }, [handler]);
}

export function useOpenInspectorListener(
  handler: (d: OpenInspectorDetail) => void
) {
  useEffect(() => {
    function onOpen(e: Event) {
      const detail = (e as CustomEvent<OpenInspectorDetail>).detail ?? {};
      handler(detail);
    }
    window.addEventListener(EVENT_OPEN, onOpen);
    return () => window.removeEventListener(EVENT_OPEN, onOpen);
  }, [handler]);
}

export function useFocusFindingListener(
  handler: (d: FocusFindingDetail) => void
) {
  useEffect(() => {
    function onFocus(e: Event) {
      const detail = (e as CustomEvent<FocusFindingDetail>).detail;
      if (!detail) return;
      handler(detail);
    }
    window.addEventListener(EVENT_FOCUS_FINDING, onFocus);
    return () => window.removeEventListener(EVENT_FOCUS_FINDING, onFocus);
  }, [handler]);
}

export function useUnfocusFindingListener(handler: () => void) {
  useEffect(() => {
    window.addEventListener(EVENT_UNFOCUS_FINDING, handler);
    return () => window.removeEventListener(EVENT_UNFOCUS_FINDING, handler);
  }, [handler]);
}

export function useSetRailTabListener(handler: (tab: RailTab) => void) {
  useEffect(() => {
    function onSet(e: Event) {
      const detail = (e as CustomEvent<{ tab: RailTab }>).detail;
      if (!detail?.tab) return;
      handler(detail.tab);
    }
    window.addEventListener(EVENT_SET_TAB, onSet);
    return () => window.removeEventListener(EVENT_SET_TAB, onSet);
  }, [handler]);
}
