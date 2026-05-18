"use client";

import Link from "next/link";
import { ArrowRight, CircleAlert } from "lucide-react";

import {
  findingsWithConfirmation,
  useDiscoveryState,
} from "@/lib/discovery-state";
import { DISCOVERY_DIMENSIONS } from "@/lib/section-state";

export function DiscoveryNeedsYouCta({ outcomeId }: { outcomeId: string }) {
  const state = useDiscoveryState();

  for (const d of state.dimensions) {
    const live = findingsWithConfirmation(d, state);
    const pending = live.filter((f) => f.effectiveConfirmation === "pending");
    if (pending.length > 0) {
      const dim = DISCOVERY_DIMENSIONS.find((x) => x.id === d.id);
      return (
        <PillLink
          href={`/outcomes/${outcomeId}/discovery/${d.id}`}
          label={`${pending.length} finding${
            pending.length === 1 ? "" : "s"
          } in ${dim?.label ?? d.label} need${
            pending.length === 1 ? "s" : ""
          } your input`}
        />
      );
    }
  }

  const unsynced = state.connectors.filter((c) => c.status !== "synced").length;
  if (unsynced > 0) {
    return (
      <PillLink
        href={`/outcomes/${outcomeId}/discovery/connectors`}
        label={`${unsynced} source${
          unsynced === 1 ? "" : "s"
        } not yet synced — connect to populate findings`}
      />
    );
  }

  return null;
}

function PillLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex w-fit items-center gap-2 rounded-full border border-warning/40 bg-warning/10 px-3 py-1.5 text-xs font-medium text-warning transition-colors hover:bg-warning/15"
    >
      <CircleAlert className="size-3.5" />
      <span>{label}</span>
      <ArrowRight className="size-3 opacity-70 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
