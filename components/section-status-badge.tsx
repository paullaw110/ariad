import { Check, CircleAlert, Lock } from "lucide-react";

import type { SectionStatus } from "@/lib/section-state";
import { cn } from "@/lib/utils";

export function SectionStatusBadge({
  status,
  size = "default",
}: {
  status: SectionStatus;
  size?: "default" | "sm";
}) {
  if (status.state === "ready" || status.state === "approved") {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-success/15 text-success",
          size === "sm" ? "size-4" : "size-5"
        )}
        aria-label="Ready"
      >
        <Check className={size === "sm" ? "size-2.5" : "size-3"} />
      </span>
    );
  }
  if (status.state === "awaiting_upstream" || status.state === "in_review") {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-muted text-muted-foreground",
          size === "sm" ? "size-4" : "size-5"
        )}
        aria-label={
          status.state === "in_review" ? "In review" : "Awaiting upstream"
        }
        title={
          status.state === "in_review" ? "In review" : "Awaiting upstream"
        }
      >
        <Lock className={size === "sm" ? "size-2.5" : "size-3"} />
      </span>
    );
  }
  if (status.state === "needs_you") {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center gap-0.5 rounded-full bg-warning/15 px-1.5 font-semibold text-warning tabular-nums",
          size === "sm" ? "h-4 text-[10px]" : "h-5 text-[10px]"
        )}
        aria-label={`Needs you${status.count ? `: ${status.count} item${status.count === 1 ? "" : "s"}` : ""}`}
      >
        <CircleAlert className={size === "sm" ? "size-2.5" : "size-3"} />
        {status.count ?? ""}
      </span>
    );
  }
  if (status.state === "ready_for_approval") {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full bg-primary/15 text-primary",
          size === "sm" ? "size-4" : "size-5"
        )}
        aria-label="Ready for approval"
        title="Ready for approval"
      >
        <Check className={size === "sm" ? "size-2.5" : "size-3"} />
      </span>
    );
  }
  return null;
}
