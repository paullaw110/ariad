"use client";

import { Check, MessageSquare, X } from "lucide-react";

import { approvalTone, type ApprovalState } from "@/lib/approval";
import { cn } from "@/lib/utils";

export function ApprovalTriplet({
  state,
  isOpen,
  onApprove,
  onReject,
  onFeedback,
  size = "default",
  variant = "buttons",
}: {
  state: ApprovalState;
  /** Whether an inline feedback thread is currently expanded. Drives the
   *  feedback button label (Feedback / Close thread / Reopen thread). */
  isOpen?: boolean;
  onApprove?: () => void;
  onReject?: () => void;
  onFeedback?: () => void;
  size?: "default" | "sm";
  /** `buttons` = full action triplet. `status` = compact read-only chip showing current state. */
  variant?: "buttons" | "status";
}) {
  const tone = approvalTone(state);

  if (variant === "status") {
    const Icon =
      state === "approved" ? Check : state === "rejected" ? X : MessageSquare;
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
          tone.badge,
          tone.badgeText
        )}
      >
        <Icon className="size-3" />
        {tone.label}
      </span>
    );
  }

  const btnSize = size === "sm" ? "h-7 px-2 text-[11px]" : "h-8 px-3 text-xs";
  const iconSize = size === "sm" ? "size-3" : "size-3.5";

  return (
    <div className="flex items-center gap-1">
      {state === "approved" || state === "rejected" || state === "in_thread" ? (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
            tone.badge,
            tone.badgeText
          )}
        >
          {state === "approved" ? (
            <Check className="size-3" />
          ) : state === "rejected" ? (
            <X className="size-3" />
          ) : (
            <MessageSquare className="size-3" />
          )}
          {tone.label}
        </span>
      ) : null}

      <div className="ml-auto flex items-center gap-1">
        <button
          type="button"
          onClick={onReject}
          aria-label="Reject"
          className={cn(
            "inline-flex items-center gap-1 rounded-md border border-card-border bg-card/40 font-medium transition-colors",
            "hover:bg-destructive/10 hover:text-destructive",
            state === "rejected"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "text-muted-foreground",
            btnSize
          )}
        >
          <X className={iconSize} />
          Reject
        </button>
        <button
          type="button"
          onClick={onFeedback}
          aria-label={isOpen ? "Close feedback thread" : state === "in_thread" ? "Reopen feedback thread" : "Open feedback thread"}
          className={cn(
            "inline-flex items-center gap-1 rounded-md border border-card-border bg-card/40 font-medium transition-colors",
            "hover:bg-primary/10 hover:text-primary",
            state === "in_thread"
              ? "border-primary/40 bg-primary/10 text-primary"
              : "text-muted-foreground",
            btnSize
          )}
        >
          <MessageSquare className={iconSize} />
          {isOpen ? "Close thread" : state === "in_thread" ? "Reopen thread" : "Feedback"}
        </button>
        <button
          type="button"
          onClick={onApprove}
          aria-label="Approve"
          className={cn(
            "inline-flex items-center gap-1 rounded-md font-medium transition-colors",
            state === "approved"
              ? "bg-success/15 text-success"
              : "bg-primary text-primary-foreground hover:bg-primary/90",
            btnSize
          )}
        >
          <Check className={iconSize} />
          {state === "approved" ? "Approved" : "Approve"}
        </button>
      </div>
    </div>
  );
}
