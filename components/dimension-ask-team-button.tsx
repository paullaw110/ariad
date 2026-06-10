"use client";

import { useState } from "react";
import { MessageSquarePlus, Send } from "lucide-react";

import { useAriadThread } from "@/lib/ariad-chat-store";
import { cn } from "@/lib/utils";

/**
 * Page-level "Ask team..." action. Opens an inline composer that drops a
 * dimension-scoped question into the right-rail Ariad thread. Used at the top
 * of every dimension page (matches Figma's header action).
 */
export function DimensionAskTeamButton({
  outcomeId,
  dimensionId,
  dimensionLabel,
}: {
  outcomeId: string;
  dimensionId: string;
  dimensionLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const thread = useAriadThread(outcomeId, `discovery.${dimensionId}`);

  function send() {
    const trimmed = text.trim();
    if (!trimmed) return;
    thread.appendUser(trimmed);
    thread.appendAriad(
      `Drafted a message to the ${dimensionLabel} team. You can review it in Threads before it goes out.`,
      { eventId: `ask-team-${dimensionId}-${Date.now()}` }
    );
    setText("");
    setOpen(false);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
      >
        <MessageSquarePlus className="size-3.5" />
        Ask team...
      </button>
    );
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-2 rounded-lg border border-primary/30 bg-primary/[0.04] p-3 md:w-80">
      <label className="text-[10px] uppercase tracking-wide text-primary/80">
        Ask the {dimensionLabel} team
      </label>
      <textarea
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder={`What do you want to ask about ${dimensionLabel}?`}
        className={cn(
          "w-full resize-none rounded-md border border-input bg-card px-2 py-1.5 text-xs leading-relaxed",
          "outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        )}
      />
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setText("");
            setOpen(false);
          }}
          className="inline-flex h-7 items-center rounded-md px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={send}
          disabled={text.trim().length === 0}
          className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-40"
        >
          <Send className="size-3" />
          Send
        </button>
      </div>
    </div>
  );
}
