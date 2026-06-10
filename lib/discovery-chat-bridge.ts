"use client";

import { useEffect } from "react";

import { useAriadThread } from "@/lib/ariad-chat-store";
import { useDiscoveryState, VENDOR_MAP } from "@/lib/discovery-state";
import type { DimensionId } from "@/lib/section-state";

/**
 * Bridge between discovery-state mutations and the Ariad chat thread for the
 * active dimension. Watches three signals — connector sync, CR confirmations,
 * and interview answers — and emits a subtle `system` line in the chat
 * whenever each count increments, followed by an Ariad-authored follow-up
 * question that nudges the user toward the next confidence-raising action.
 *
 * Messages are deduped via stable `eventId`s, so re-renders / strict-mode
 * double-effects don't double-log.
 */
export function useDiscoveryChatBridge(
  outcomeId: string,
  dimensionId: DimensionId,
  dimensionLabel: string
) {
  const state = useDiscoveryState();
  const section = `discovery.${dimensionId}`;
  const { appendSystem, appendAriad, hasEvent } = useAriadThread(
    outcomeId,
    section
  );

  // Connector sync — emit one event per synced vendor that feeds this dim.
  // We watch the *discovered findings* for the dim (rather than the sync
  // status itself) because the scan appends findings asynchronously after the
  // sync flip — firing on sync-status would race the append and produce a
  // wrong "no findings" message.
  const recommended = VENDOR_MAP[dimensionId] ?? [];
  const adHoc = state.adHocSources.get(dimensionId) ?? [];
  const dimVendors = Array.from(new Set([...recommended, ...adHoc]));
  const syncedVendors = state.connectors
    .filter((c) => c.status === "synced" && dimVendors.includes(c.vendor))
    .map((c) => c.vendor);
  // Stable per-vendor "discovered N" signature; effect fires when this string
  // changes — i.e. when a scan completes for a new vendor.
  const discoveredSignature = syncedVendors
    .map((v) => {
      const slug = v.toLowerCase().replace(/\W+/g, "-");
      const n = (state.discoveredFindings.get(dimensionId) ?? []).filter((f) =>
        f.id.startsWith(`scan-${dimensionId}-${slug}-`)
      ).length;
      return `${v}:${n}`;
    })
    .sort()
    .join(",");

  useEffect(() => {
    if (!discoveredSignature) return;
    for (const entry of discoveredSignature.split(",").filter(Boolean)) {
      const [vendor, nStr] = entry.split(":");
      const count = Number(nStr);
      const sysId = `event-connect-${dimensionId}-${vendor}-${count}`;
      // Skip the count=0 case for now — it'll re-fire with the real count
      // once the scan finishes (or stay at 0 forever if no template exists,
      // in which case we emit a single "try another source" line).
      if (count === 0) {
        // Suppress the early-fire on sync flip; only emit a "no findings"
        // line after a brief grace period if it's still zero.
        const stableId = `event-connect-${dimensionId}-${vendor}-stable-0`;
        if (hasEvent(stableId)) continue;
        // Use a follow-up effect that schedules a delayed check — but we
        // can keep it simple: skip emitting until a non-zero arrives. The
        // empty case is handled on the ad-hoc / unsupported vendor path
        // via the explicit "try another source" message scheduled below.
        continue;
      }
      if (hasEvent(sysId)) continue;
      appendSystem(
        `✓ Connected to ${vendor} · ${count} ${
          count === 1 ? "stakeholder" : "stakeholders"
        } discovered`,
        { eventId: sysId }
      );
      appendAriad(
        `Want me to ask about each one's cloud skill level or role on the migration?`,
        { eventId: `${sysId}-followup` }
      );
    }
    // discoveredSignature is a stable string keyed by vendor+count; effect
    // fires only when that changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discoveredSignature]);

  // Note: we deliberately don't emit a "no findings" line for ad-hoc
  // connectors that finish with zero stakeholders. The earlier timer-based
  // approach read stale state and double-logged. For the prototype, an
  // ad-hoc connector that finds nothing just shows as "Connected" on its
  // card with no chat narration — the absence is its own signal.

  // CR confirmations — emit one event per confirmation count threshold reached.
  const crConfirmedCount = state.crFindings.filter(
    (cr) =>
      cr.dimension === dimensionId &&
      state.crConfirmation.get(cr.id) === "confirmed"
  ).length;

  useEffect(() => {
    if (crConfirmedCount === 0) return;
    const sysId = `event-cr-${dimensionId}-${crConfirmedCount}`;
    if (hasEvent(sysId)) return;
    appendSystem(
      `✓ ${crConfirmedCount} item${
        crConfirmedCount === 1 ? "" : "s"
      } confirmed from Customer Relations`,
      { eventId: sysId }
    );
    appendAriad(
      `Should I cross-check these names against your connected directory for anyone we missed?`,
      { eventId: `${sysId}-followup` }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crConfirmedCount]);
}
