"use client";

import { useState } from "react";

import { ProcessCard } from "@/components/process-card";
import type { Stakeholder } from "@/lib/collaboration";
import type { DiscoveryFinding } from "@/lib/discovery";
import { useRevealFindingThreadRequest } from "@/lib/finding-events";
import type { DimensionId } from "@/lib/section-state";

import type { Confirmation } from "./dimension-findings-list";

/**
 * Business Processes get their own section (like System Dependencies / Data
 * Flows) rather than mixing into the findings list — a multi-step process is a
 * composite object, a different granularity than the atomic findings above it.
 */
export function BusinessProcesses({
  processes,
  stakeholders,
  confirmations,
  onStatusChange,
  dimensionId,
  dimensionLabel,
}: {
  processes: DiscoveryFinding[];
  stakeholders: Stakeholder[];
  confirmations: Record<string, Confirmation>;
  onStatusChange: (id: string, next: Confirmation) => void;
  dimensionId: DimensionId;
  dimensionLabel: string;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [autoCommentsId, setAutoCommentsId] = useState<string | null>(null);

  useRevealFindingThreadRequest(({ findingId }) => {
    if (!processes.some((p) => p.id === findingId)) return;
    setExpandedId(findingId);
    setAutoCommentsId(findingId);
  });

  if (processes.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Business Processes</h2>
      <ul className="flex flex-col gap-2">
        {processes.map((p) => (
          <li key={p.id}>
            <ProcessCard
              finding={p}
              stakeholders={stakeholders}
              dimensionId={dimensionId}
              dimensionLabel={dimensionLabel}
              status={confirmations[p.id] ?? "pending"}
              onStatusChange={(next) => onStatusChange(p.id, next)}
              expanded={expandedId === p.id}
              autoOpenComments={autoCommentsId === p.id}
              onToggle={() => {
                setExpandedId((cur) => (cur === p.id ? null : p.id));
                setAutoCommentsId(null);
              }}
              onOpenComments={() => {
                setExpandedId(p.id);
                setAutoCommentsId(p.id);
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
