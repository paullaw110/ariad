"use client";

import { Lightbulb } from "lucide-react";

import { AriadCorrectionLog } from "@/components/ariad-correction-log";
import { DimensionConfidenceCard } from "@/components/dimension-confidence-card";
import { DimensionDetailsClient } from "@/components/dimension-details-client";
import { DimensionEmptyState } from "@/components/dimension-empty-state";
import { confidenceFromPercent } from "@/components/confidence-meter";
import type { Stakeholder } from "@/lib/collaboration";
import { useDiscoveryChatBridge } from "@/lib/discovery-chat-bridge";
import type { DiscoveryDimension } from "@/lib/discovery";
import { useDiscoveryState } from "@/lib/discovery-state";

export function DimensionBody({
  outcomeId,
  dimension,
  stakeholders,
}: {
  outcomeId: string;
  dimension: DiscoveryDimension;
  stakeholders: Stakeholder[];
}) {
  const state = useDiscoveryState();
  useDiscoveryChatBridge(outcomeId, dimension.id, dimension.label);
  const discovered = state.discoveredFindings.get(dimension.id) ?? [];
  const merged = [...dimension.findings, ...discovered];

  const findingsCount = merged.length;
  const isEmpty = findingsCount === 0;
  const confirmed = merged.filter((f) => f.status === "confirmed").length;
  const completion =
    findingsCount === 0 ? 0 : Math.round((confirmed / findingsCount) * 100);

  return (
    <>
      {!isEmpty ? (
        <DimensionConfidenceCard
          dimensionLabel={dimension.label}
          level={confidenceFromPercent(completion)}
          summary={dimension.summary}
        />
      ) : null}

      {dimension.aiPrompt && !isEmpty ? (
        <div className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/[0.04] px-3 py-2">
          <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-primary" />
          <p className="text-xs italic leading-relaxed text-muted-foreground">
            {dimension.aiPrompt}
          </p>
        </div>
      ) : null}

      {isEmpty ? (
        <DimensionEmptyState
          dimensionId={dimension.id}
          dimensionLabel={dimension.label}
        />
      ) : (
        <>
          <AriadCorrectionLog dimensionId={dimension.id} />
          <DimensionDetailsClient
            outcomeId={outcomeId}
            findings={merged}
            stakeholders={stakeholders}
            dependencyCount={dimension.dependencyCount ?? 0}
            dependenciesNeedInfo={dimension.dependenciesNeedInfo ?? 0}
            dependencies={dimension.dependencies ?? []}
            dataFlows={dimension.dataFlows ?? []}
            skillGaps={dimension.skillGaps ?? []}
            governanceGaps={dimension.governanceGaps ?? []}
            complianceFrameworks={dimension.complianceFrameworks ?? []}
            approvalGates={dimension.approvalGates ?? []}
            auditFindings={dimension.auditFindings ?? []}
            dimensionId={dimension.id}
            dimensionLabel={dimension.label}
          />
        </>
      )}
    </>
  );
}
