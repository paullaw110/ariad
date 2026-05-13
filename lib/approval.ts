export type ApprovalState =
  | "pending"
  | "approved"
  | "rejected"
  | "in_thread";

export interface ApprovalTone {
  badge: string;
  badgeText: string;
  iconColor: string;
  label: string;
}

export function approvalTone(state: ApprovalState): ApprovalTone {
  switch (state) {
    case "approved":
      return {
        badge: "bg-success/15",
        badgeText: "text-success",
        iconColor: "text-success",
        label: "Approved",
      };
    case "rejected":
      return {
        badge: "bg-destructive/15",
        badgeText: "text-destructive",
        iconColor: "text-destructive",
        label: "Rejected",
      };
    case "in_thread":
      return {
        badge: "bg-primary/15",
        badgeText: "text-primary",
        iconColor: "text-primary",
        label: "In discussion",
      };
    case "pending":
    default:
      return {
        badge: "bg-warning/15",
        badgeText: "text-warning",
        iconColor: "text-warning",
        label: "Pending",
      };
  }
}
