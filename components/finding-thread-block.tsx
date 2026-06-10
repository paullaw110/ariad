"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Sparkles,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  useAllLiveThreads,
  useFeedbackThreadActions,
  type LiveThread,
} from "@/lib/feedback-threads-store";
import { requestEditFinding } from "@/lib/finding-events";
import { cn } from "@/lib/utils";

/**
 * Card-level thread surface — renders inline on a finding card when there's
 * a live or resolved thread anchored to it. Shows the conversation,
 * exposes a reply composer, and surfaces resolution actions (Apply as
 * correction / Mark resolved).
 *
 * Reads from useAllLiveThreads keyed by finding.id, so adding messages here
 * automatically refreshes the Inspector → Feedback queue and vice versa.
 */
export function FindingThreadBlock({ findingId }: { findingId: string }) {
  const liveThreads = useAllLiveThreads();
  const thread = liveThreads.find((t) => t.itemId === findingId);

  if (!thread) return null;

  if (thread.state === "approved" || thread.state === "rejected") {
    return <ResolvedThread thread={thread} />;
  }

  return <ActiveThread thread={thread} />;
}

function ActiveThread({ thread }: { thread: LiveThread }) {
  const { appendMessage, setState, close, reopenById } = useFeedbackThreadActions();
  const [reply, setReply] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const replyRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (composerOpen) {
      replyRef.current?.focus();
    }
  }, [composerOpen]);

  // Respect the store's `open` flag — the Inspector's "Open thread →" sets
  // this to true via reopenById, and we expose a chevron toggle so users can
  // collapse a noisy thread when they want to focus on the finding content.
  const isOpen = thread.open;

  function toggleOpen() {
    if (isOpen) {
      close(thread.itemId);
    } else {
      reopenById(thread.itemId);
    }
  }

  const messageCount = thread.messages.length;
  const lastMessage = thread.messages[messageCount - 1];
  const summary = thread.seed.summary;
  // Pull the @assignee out of the summary text — set by AskTeamComposer as
  // "Ask {assignee.name}: ...". This is a small string-parsing concession to
  // avoid extending ThreadSeed with a dedicated field for the prototype.
  const assigneeName = summary.match(/^Ask\s+([^:]+):/)?.[1]?.trim() ?? null;

  function sendReply() {
    const trimmed = reply.trim();
    if (!trimmed) return;
    appendMessage(thread.itemId, trimmed);
    setReply("");
    setComposerOpen(false);
  }

  function applyAsCorrection() {
    // Use the most recent message as context — same flow as the Inspector
    // button. requestEditFinding triggers the SystemCard listener.
    const context =
      lastMessage?.body ?? thread.seed.proposedValue ?? "";
    requestEditFinding({ findingId: thread.itemId, contextNote: context });
    setState(thread.itemId, "approved");
  }

  function markResolved() {
    // Close the thread without applying any patch. Item stays as-is; the
    // audit trail keeps the conversation. (Closes via "approved" because
    // that's the resolution lane in the existing store.)
    setState(thread.itemId, "approved");
  }

  return (
    <section
      id={`thread-${thread.itemId}`}
      aria-label="Thread on this finding"
      className="flex flex-col gap-2 rounded-lg border border-primary/30 bg-primary/[0.04] p-3"
    >
      <header className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={toggleOpen}
          className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary/25"
          title={isOpen ? "Collapse thread" : "Expand thread"}
          aria-expanded={isOpen}
        >
          <MessageSquare className="size-2.5" />
          In discussion
          {isOpen ? (
            <ChevronUp className="size-2.5" />
          ) : (
            <ChevronDown className="size-2.5" />
          )}
        </button>
        {assigneeName ? (
          <span className="text-[10px] text-muted-foreground">
            waiting on <span className="font-medium text-foreground/80">@{assigneeName}</span>
          </span>
        ) : null}
        <span className="ml-auto text-[10px] text-muted-foreground/70">
          {messageCount} {messageCount === 1 ? "message" : "messages"}
        </span>
      </header>

      {!isOpen && lastMessage ? (
        <button
          type="button"
          onClick={toggleOpen}
          className="flex items-start gap-2 rounded-md border border-transparent px-1 py-0.5 text-left transition-colors hover:border-primary/20 hover:bg-background/40"
        >
          <Avatar size="sm" className="size-5">
            <AvatarFallback className="text-[9px]">
              {lastMessage.author
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-1 flex-col">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <span className="text-[11px] font-medium leading-snug">
                {lastMessage.author}
              </span>
              <span className="text-[9px] uppercase tracking-wide text-muted-foreground/70">
                {lastMessage.relative}
              </span>
            </div>
            <p className="line-clamp-1 text-xs leading-snug text-foreground/80">
              {lastMessage.body}
            </p>
          </div>
        </button>
      ) : null}

      {!isOpen ? null : (
      <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-1.5">
        {thread.messages.map((m) => (
          <li key={m.id} className="flex items-start gap-2">
            <Avatar size="sm" className="size-5">
              <AvatarFallback className="text-[9px]">
                {m.author
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-1 flex-col">
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="text-[11px] font-medium leading-snug">
                  {m.author}
                </span>
                <span className="text-[9px] uppercase tracking-wide text-muted-foreground/70">
                  {m.relative}
                </span>
              </div>
              <p className="text-xs leading-snug text-foreground/90">
                {m.body}
              </p>
            </div>
          </li>
        ))}
      </ul>

      {composerOpen ? (
        <div className="flex flex-col gap-1.5">
          <textarea
            ref={replyRef}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                sendReply();
              }
            }}
            rows={2}
            placeholder="Reply to this thread…"
            className="w-full resize-none rounded-md border border-input bg-card/40 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <div className="flex items-center justify-end gap-1.5">
            <span className="text-[10px] text-muted-foreground/70">
              ⌘↵ to send
            </span>
            <button
              type="button"
              onClick={() => {
                setReply("");
                setComposerOpen(false);
              }}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={sendReply}
              disabled={!reply.trim()}
              className="inline-flex h-6 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      ) : (
        <footer className="flex flex-wrap items-center justify-end gap-1.5 border-t border-primary/15 pt-2">
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <MessageSquare className="size-3" />
            Reply
          </button>
          <button
            type="button"
            onClick={markResolved}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            title="Close the thread without applying any change"
          >
            <Check className="size-3" />
            Mark resolved
          </button>
          <button
            type="button"
            onClick={applyAsCorrection}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-success/40 bg-success/10 px-2 text-[11px] font-medium text-success transition-colors hover:bg-success/20"
            title="Open the finding in edit mode with the latest reply as context"
          >
            <Sparkles className="size-3" />
            Apply as correction
          </button>
        </footer>
      )}
      </div>
      )}
    </section>
  );
}

function ResolvedThread({ thread }: { thread: LiveThread }) {
  const [expanded, setExpanded] = useState(false);
  const resolved = thread.state === "approved";
  const lastMessage = thread.messages[thread.messages.length - 1];

  return (
    <section
      id={`thread-${thread.itemId}`}
      aria-label="Resolved thread"
      className={cn(
        "flex flex-col gap-2 rounded-lg border bg-card/40 p-3",
        resolved ? "border-success/30" : "border-destructive/30"
      )}
    >
      <header className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
            resolved
              ? "bg-success/15 text-success"
              : "bg-destructive/15 text-destructive"
          )}
        >
          {resolved ? <Check className="size-2.5" /> : <X className="size-2.5" />}
          Thread resolved
        </span>
        <span className="text-[10px] text-muted-foreground">
          {thread.messages.length}{" "}
          {thread.messages.length === 1 ? "message" : "messages"}
        </span>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="ml-auto text-[10px] text-muted-foreground transition-colors hover:text-foreground"
        >
          {expanded ? "Hide" : "Show"} thread
        </button>
      </header>

      {!expanded && lastMessage ? (
        <p className="text-[11px] leading-snug text-muted-foreground">
          Last:{" "}
          <span className="text-foreground/80">&ldquo;{lastMessage.body}&rdquo;</span>{" "}
          — {lastMessage.author} · {lastMessage.relative}
        </p>
      ) : null}

      {expanded ? (
        <ul className="flex flex-col gap-1.5 border-t border-border pt-2">
          {thread.messages.map((m) => (
            <li key={m.id} className="flex items-start gap-2">
              <Avatar size="sm" className="size-5">
                <AvatarFallback className="text-[9px]">
                  {m.author
                    .split(" ")
                    .map((p) => p[0])
                    .join("")
                    .slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-1 flex-col">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="text-[11px] font-medium leading-snug">
                    {m.author}
                  </span>
                  <span className="text-[9px] uppercase tracking-wide text-muted-foreground/70">
                    {m.relative}
                  </span>
                </div>
                <p className="text-xs leading-snug text-foreground/90">
                  {m.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
