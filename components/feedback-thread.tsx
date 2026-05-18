"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CornerDownRight,
  Send,
  Sparkles,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { RoleBadge } from "@/components/role-badge";
import type { FeedbackItem, Role } from "@/lib/collaboration";
import { cn } from "@/lib/utils";

export interface ThreadMessage {
  id: string;
  author: string;
  role: Role;
  relative: string;
  body: string;
}

export function FeedbackThread({
  item,
  onAccept,
  onReject,
  currentUser = { name: "Sarah Chen", role: "owner" },
  initialMessages,
  messages: controlledMessages,
  onReply,
  density = "default",
  summary = false,
}: {
  item: FeedbackItem;
  onAccept: () => void;
  onReject: () => void;
  currentUser?: { name: string; role: Role };
  initialMessages?: ThreadMessage[];
  /** When provided, the thread is fully controlled — caller manages persistence. */
  messages?: ThreadMessage[];
  /** Called with the reply body when the user submits. Used together with `messages`. */
  onReply?: (body: string) => void;
  density?: "default" | "compact";
  /** When true, omit the Current/Proposed diff and the downstream-impact callout.
   *  Use on triage surfaces (e.g. the outcome overview queue) where the goal is to
   *  scan many items rather than weigh each one. */
  summary?: boolean;
}) {
  const seed: ThreadMessage[] =
    initialMessages ??
    (item.rationale
      ? [
          {
            id: `${item.id}-msg-0`,
            author: item.submittedBy,
            role: item.submittedByRole,
            relative: item.submittedRelative,
            body: item.rationale,
          },
        ]
      : []);
  const [localMessages, setLocalMessages] = useState<ThreadMessage[]>(seed);
  const messages = controlledMessages ?? localMessages;
  const [draft, setDraft] = useState("");

  function addReply() {
    const body = draft.trim();
    if (!body) return;
    if (onReply) {
      onReply(body);
    } else {
      setLocalMessages((prev) => [
        ...prev,
        {
          id: `${item.id}-msg-${prev.length}`,
          author: currentUser.name,
          role: currentUser.role,
          relative: "just now",
          body,
        },
      ]);
    }
    setDraft("");
  }

  const hasImpact = item.downstreamImpact.length > 0;
  const isCompact = density === "compact";
  const padX = isCompact ? "px-4" : "px-6";

  return (
    <article className={cn("flex flex-col gap-4 py-5", padX)}>
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar size="sm">
            <AvatarFallback>
              {item.submittedBy
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">{item.submittedBy}</span>
              <RoleBadge role={item.submittedByRole} size="sm" />
              <span className="text-xs text-muted-foreground">
                · {item.submittedRelative}
              </span>
            </div>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <CornerDownRight className="size-3" />
              <span>
                {item.targetStepLabel} · <span className="text-foreground/80">{item.targetSection}</span>
              </span>
            </p>
          </div>
        </div>
      </header>

      <p className="text-sm font-medium text-foreground">{item.summary}</p>

      {summary ? null : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-background/40 p-3">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Current
              </span>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {item.currentValue}
              </p>
            </div>
            <div className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
              <span className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-primary">
                <Sparkles className="size-3" />
                Proposed
              </span>
              <p className="text-xs leading-relaxed text-foreground">
                {item.proposedValue}
              </p>
            </div>
          </div>

          {hasImpact ? (
            <div className="flex flex-col gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-warning">
                <AlertTriangle className="size-3.5" />
                If accepted, the following will regenerate
              </div>
              <ul className="flex flex-col gap-1.5 text-xs">
                {item.downstreamImpact.map((imp) => (
                  <li key={imp.step} className="flex items-start gap-2">
                    <ArrowRight className="mt-0.5 size-3 shrink-0 text-warning" />
                    <span>
                      <span className="font-medium text-foreground">{imp.label}:</span>{" "}
                      <span className="text-muted-foreground">{imp.hint}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs italic text-muted-foreground">
              No downstream sections will regenerate.
            </p>
          )}
        </>
      )}

      <section className="flex flex-col gap-2 rounded-lg border border-border bg-background/30 p-3">
        <header className="flex items-center justify-between">
          <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Thread · {messages.length}{" "}
            {messages.length === 1 ? "message" : "messages"}
          </span>
        </header>
        <ul className="flex flex-col gap-3">
          {messages.map((m) => (
            <li key={m.id} className="flex items-start gap-2">
              <Avatar size="sm" className="size-6">
                <AvatarFallback className="text-[10px]">
                  {m.author
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium">{m.author}</span>
                  <RoleBadge role={m.role} size="sm" />
                  <span className="text-[10px] text-muted-foreground">
                    · {m.relative}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-xs leading-snug text-foreground/90">
                  {m.body}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex items-end gap-2 border-t border-border pt-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Reply to the thread… (Cmd+Enter to send)"
            rows={2}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                addReply();
              }
            }}
            className="flex-1 resize-none rounded-md border border-input bg-card/40 px-2 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <button
            type="button"
            onClick={addReply}
            disabled={!draft.trim()}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="size-3" />
            Reply
          </button>
        </div>
      </section>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onReject}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <X className="size-3.5" />
          Reject
        </button>
        <button
          type="button"
          onClick={onAccept}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Check className="size-3.5" />
          {hasImpact ? "Accept & regenerate" : "Accept"}
        </button>
      </div>
    </article>
  );
}
