import type { PhaseId } from "./phases";

export const DISCOVERY_DIMENSIONS = [
  { id: "technology", label: "Technology" },
  { id: "data", label: "Data" },
  { id: "process", label: "Process" },
  { id: "people", label: "People" },
  { id: "governance", label: "Governance" },
] as const;

export type DimensionId = (typeof DISCOVERY_DIMENSIONS)[number]["id"];

export interface ActiveContext {
  /** The phase the user is navigated to, or null on non-phase routes (overview, summary). */
  phase: PhaseId | null;
  /** Rail item id — drives active-state styling. */
  itemId: string;
  dimension?: DimensionId;
  tab?: string;
}

export function deriveActive(pathname: string, outcomeId: string): ActiveContext {
  const base = `/outcomes/${outcomeId}`;
  const rest = pathname.startsWith(base) ? pathname.slice(base.length) : "";

  if (!rest || rest === "/") return { phase: null, itemId: "overview" };

  const parts = rest.split("/").filter(Boolean);
  const head = parts[0];
  const sub = parts[1];

  switch (head) {
    case "summary":
      return { phase: null, itemId: "summary" };
    case "discovery": {
      if (sub === "connectors") {
        return { phase: "discovery", itemId: "discovery.connectors" };
      }
      if (sub === "gap") {
        return { phase: "discovery", itemId: "discovery.gap" };
      }
      const dim = (sub as DimensionId) ?? undefined;
      const validDim = DISCOVERY_DIMENSIONS.find((d) => d.id === dim);
      return {
        phase: "discovery",
        itemId: validDim ? `discovery.${validDim.id}` : "discovery",
        dimension: validDim?.id,
      };
    }
    case "orchestrate":
      return { phase: "orchestrate", itemId: "orchestrate" };
    case "automate":
      return { phase: "automate", itemId: "automate" };
    case "testing":
      return { phase: "testing", itemId: "testing" };
    case "transformation":
    case "plan":
      return { phase: "plan", itemId: "plan" };
    case "activity":
    case "collaboration":
      // Legacy routes — Overview IS activity now. The rail highlights Overview.
      return { phase: null, itemId: "overview" };
    default:
      return { phase: null, itemId: "overview" };
  }
}

export type SectionState =
  | "ready"
  | "needs_you"
  | "in_review"
  | "ready_for_approval"
  | "awaiting_upstream"
  | "approved";

export interface SectionStatus {
  state: SectionState;
  /** Count of items needing the user's attention, for badge display. */
  count?: number;
}
