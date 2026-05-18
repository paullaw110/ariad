"use client";

import { Check, X } from "lucide-react";

import { useThreadToast } from "@/lib/feedback-threads-store";
import { cn } from "@/lib/utils";

export function FeedbackThreadToast() {
  const { toast, dismiss } = useThreadToast();
  if (!toast) return null;

  const conf =
    toast.kind === "accepted"
      ? {
          border: "border-success/40 bg-success/10",
          chip: "bg-success/20 text-success",
          icon: <Check className="size-4" />,
        }
      : {
          border: "border-destructive/40 bg-destructive/10",
          chip: "bg-destructive/20 text-destructive",
          icon: <X className="size-4" />,
        };

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-50">
      <button
        type="button"
        onClick={dismiss}
        className={cn(
          "pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 text-left shadow-lg text-foreground",
          conf.border
        )}
      >
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full",
            conf.chip
          )}
        >
          {conf.icon}
        </span>
        <div className="flex flex-col">
          <p className="text-sm font-medium">{toast.title}</p>
          <p className="text-xs text-muted-foreground">{toast.body}</p>
        </div>
      </button>
    </div>
  );
}
