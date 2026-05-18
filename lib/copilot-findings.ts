import { getDiscovery, type DiscoveryFinding } from "@/lib/discovery";

export interface CopilotFindingItem {
  finding: DiscoveryFinding;
  dimensionLabel: string;
  dimensionId: string;
}

/** All open AI-surfaced findings across an outcome's discovery dimensions,
 *  excluding any that have been rejected. */
export function getOpenAiFindings(outcomeId: string): CopilotFindingItem[] {
  const discovery = getDiscovery(outcomeId);
  return (discovery?.dimensions ?? []).flatMap((d) =>
    d.findings
      .filter(
        (f) => f.aiSurfaced && f.status === "open" && f.approval !== "rejected"
      )
      .map((f) => ({
        finding: f,
        dimensionLabel: d.label,
        dimensionId: d.id,
      }))
  );
}
