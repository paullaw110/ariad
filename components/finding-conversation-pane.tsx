"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bot,
  Check,
  ChevronDown,
  MessageSquare,
  Send,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import type { Stakeholder } from "@/lib/collaboration";
import type { DiscoveryFinding, FindingPatch } from "@/lib/discovery";
import { useDiscoveryState, effectiveFinding } from "@/lib/discovery-state";
import {
  useFindingConversation,
  useFindingConversations,
  type ConversationChannel,
  type ConversationMessage,
} from "@/lib/finding-conversation-store";
import { unfocusFinding } from "@/lib/finding-focus";
import { scrollToFinding } from "@/lib/scroll-helpers";
import { cn } from "@/lib/utils";

const FIELD_LABELS: Record<keyof FindingPatch, string> = {
  title: "title",
  version: "version",
  location: "location",
  description: "description",
  category: "category",
  severity: "severity",
};

/**
 * Rail pane shown when the inspector is scoped to a specific finding.
 * Renders the chronological feed for that finding and an input box with a
 * channel toggle (→ Ariad / → Team). Replaces the inline TellAriadComposer +
 * AskTeamComposer + FindingThreadBlock on cards.
 */
export function FindingConversationPane({
  finding,
  dimensionLabel,
  stakeholders,
  onBack,
}: {
  finding: DiscoveryFinding;
  dimensionLabel: string;
  stakeholders: Stakeholder[];
  onBack: () => void;
}) {
  const discovery = useDiscoveryState();
  const live = effectiveFinding(finding, discovery);
  const convo = useFindingConversation(finding.id);
  const { sendUserMessage, resolvePatch } = useFindingConversations();
  const [draft, setDraft] = useState("");
  const [channel, setChannel] = useState<ConversationChannel>("ariad");
  const [showRecipientPicker, setShowRecipientPicker] = useState(false);
  const [recipientId, setRecipientId] = useState<string | null>(null);
  const feedRef = useRef<HTMLOListElement>(null);

  // Auto-scroll to bottom when new messages appear.
  useEffect(() => {
    feedRef.current?.scrollTo({
      top: feedRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [convo?.messages.length]);

  function send() {
    if (!draft.trim()) return;
    sendUserMessage(finding, draft, channel);
    setDraft("");
  }

  const recipient =
    channel === "team" && recipientId
      ? stakeholders.find((s) => s.id === recipientId)
      : null;

  return (
    <div className="flex h-full flex-col">
      {/* Breadcrumb */}
      <header className="flex shrink-0 items-center gap-2 border-b border-sidebar-border px-3 py-2">
        <button
          type="button"
          onClick={() => {
            onBack();
            unfocusFinding();
          }}
          className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="Back to dimension"
        >
          <ArrowLeft className="size-3.5" />
        </button>
        <div className="flex min-w-0 flex-col">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
            {dimensionLabel}
          </span>
          <button
            type="button"
            onClick={() => scrollToFinding(finding.id)}
            className="truncate text-left text-xs font-semibold hover:underline"
            title="Scroll to finding on page"
          >
            {live.title}
          </button>
        </div>
      </header>

      {/* Feed */}
      <ol
        ref={feedRef}
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 py-3"
      >
        {!convo || convo.messages.length === 0 ? (
          <li className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-card-border bg-background/30 px-3 py-6 text-center">
            <div className="flex size-7 items-center justify-center rounded-full bg-primary/15">
              <Sparkles className="size-3.5 text-primary" />
            </div>
            <p className="text-xs font-medium">No conversation yet</p>
            <p className="text-[10px] leading-snug text-muted-foreground">
              Tell Ariad what&apos;s wrong, ask the team, or just chat about
              this finding.
            </p>
          </li>
        ) : (
          convo.messages.map((m) => (
            <MessageRow
              key={m.id}
              message={m}
              finding={live}
              onApply={() => resolvePatch(finding.id, m.id, "applied")}
              onDiscard={() => resolvePatch(finding.id, m.id, "discarded")}
            />
          ))
        )}
      </ol>

      {/* Composer */}
      <footer className="flex shrink-0 flex-col gap-2 border-t border-sidebar-border bg-sidebar/40 p-3">
        {/* Channel + recipient row */}
        <div className="flex items-center gap-1.5 text-[10px]">
          <span className="text-muted-foreground/70">Sending to</span>
          <button
            type="button"
            onClick={() =>
              setChannel((c) => (c === "ariad" ? "team" : "ariad"))
            }
            className={cn(
              "inline-flex h-5 items-center gap-1 rounded-full px-2 font-medium transition-colors",
              channel === "ariad"
                ? "bg-primary/15 text-primary hover:bg-primary/25"
                : "bg-success/15 text-success hover:bg-success/25"
            )}
          >
            {channel === "ariad" ? (
              <>
                <Bot className="size-2.5" />
                Ariad
              </>
            ) : (
              <>
                <Users className="size-2.5" />
                Team
              </>
            )}
          </button>
          {channel === "team" ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowRecipientPicker((v) => !v)}
                className="inline-flex h-5 items-center gap-1 rounded-full bg-accent px-2 font-medium text-foreground transition-colors hover:bg-accent/80"
              >
                {recipient ? recipient.name : "Anyone"}
                <ChevronDown className="size-2.5" />
              </button>
              {showRecipientPicker ? (
                <RecipientPicker
                  stakeholders={stakeholders}
                  selected={recipientId}
                  onPick={(id) => {
                    setRecipientId(id);
                    setShowRecipientPicker(false);
                  }}
                />
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex items-end gap-1.5">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            placeholder={
              channel === "ariad"
                ? "Tell Ariad what's actually true, or ask a question…"
                : `Message ${recipient?.name ?? "the team"}…`
            }
            className="flex-1 resize-none rounded-md border border-input bg-card/40 px-2.5 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <button
            type="button"
            onClick={send}
            disabled={!draft.trim()}
            className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            title="⌘↵ to send"
          >
            <Send className="size-3" />
            Send
          </button>
        </div>
      </footer>
    </div>
  );
}

function RecipientPicker({
  stakeholders,
  selected,
  onPick,
}: {
  stakeholders: Stakeholder[];
  selected: string | null;
  onPick: (id: string | null) => void;
}) {
  return (
    <ul className="absolute bottom-full left-0 z-10 mb-1 flex w-44 flex-col gap-0.5 rounded-md border border-card-border bg-card p-1 shadow-lg">
      <li>
        <button
          type="button"
          onClick={() => onPick(null)}
          className={cn(
            "flex w-full items-center gap-2 rounded-sm px-2 py-1 text-left text-xs transition-colors hover:bg-accent",
            !selected ? "bg-accent text-foreground" : "text-muted-foreground"
          )}
        >
          <Users className="size-3" />
          Anyone on the team
        </button>
      </li>
      {stakeholders.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => onPick(s.id)}
            className={cn(
              "flex w-full items-center gap-2 rounded-sm px-2 py-1 text-left text-xs transition-colors hover:bg-accent",
              selected === s.id
                ? "bg-accent text-foreground"
                : "text-muted-foreground"
            )}
          >
            <span className="truncate">{s.name}</span>
            <span className="ml-auto truncate text-[10px] text-muted-foreground/70">
              {s.role}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function MessageRow({
  message,
  finding,
  onApply,
  onDiscard,
}: {
  message: ConversationMessage;
  finding: DiscoveryFinding;
  onApply: () => void;
  onDiscard: () => void;
}) {
  const isUser = message.role === "user";
  const isAriad = message.role === "ariad";
  const isStakeholder = message.role === "stakeholder";
  const isPatch = message.kind === "patch-proposal";

  // Patch proposal renders as a rich Ariad message with the diff + actions.
  if (isPatch) {
    const state = message.patchState ?? "pending";
    return (
      <li className="mr-auto flex max-w-[95%] flex-col gap-2 rounded-md rounded-bl-sm border border-primary/30 bg-primary/[0.06] p-2.5">
        <header className="flex items-center gap-1.5 text-[10px] font-medium text-primary">
          <Sparkles className="size-3" />
          Ariad&apos;s proposed update
          {state !== "pending" ? (
            <span
              className={cn(
                "ml-auto inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5",
                state === "applied"
                  ? "bg-success/15 text-success"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {state === "applied" ? (
                <>
                  <Check className="size-2.5" />
                  Applied
                </>
              ) : (
                <>
                  <X className="size-2.5" />
                  Discarded
                </>
              )}
            </span>
          ) : null}
        </header>
        {message.text ? (
          <p className="text-xs leading-snug text-foreground/85">
            {message.text}
          </p>
        ) : null}
        {message.patch ? (
          <ul className="flex flex-col gap-0.5 rounded-md border border-primary/15 bg-background/40 p-2">
            {(Object.keys(message.patch) as Array<keyof FindingPatch>).map(
              (k) => (
                <li
                  key={k}
                  className="font-mono text-[10px] leading-snug text-muted-foreground"
                >
                  <span className="text-muted-foreground/70">
                    {FIELD_LABELS[k]}:
                  </span>{" "}
                  <span className="text-destructive/80 line-through">
                    {String(finding[k] ?? "—").slice(0, 40)}
                  </span>{" "}
                  →{" "}
                  <span className="text-success">
                    {String(message.patch?.[k] ?? "—").slice(0, 60)}
                  </span>
                </li>
              )
            )}
          </ul>
        ) : null}
        {message.rationale &&
        Object.values(message.rationale).filter(Boolean).length > 0 ? (
          <p className="text-[10px] italic text-muted-foreground/80">
            {Object.values(message.rationale).filter(Boolean).join(" · ")}
          </p>
        ) : null}
        {state === "pending" ? (
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={onDiscard}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <X className="size-3" />
              Discard
            </button>
            <button
              type="button"
              onClick={onApply}
              className="inline-flex h-6 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Check className="size-3" />
              Apply
            </button>
          </div>
        ) : null}
      </li>
    );
  }

  // Plain text message.
  return (
    <li
      className={cn(
        "flex max-w-[88%] flex-col gap-1 rounded-md p-2",
        isUser
          ? "ml-auto rounded-br-sm border border-card-border bg-card/60"
          : isAriad
          ? "mr-auto rounded-bl-sm border border-primary/15 bg-background/40"
          : isStakeholder
          ? "mr-auto rounded-bl-sm border border-success/30 bg-success/[0.06]"
          : "mx-auto border border-card-border bg-background/20"
      )}
    >
      <header className="flex items-center gap-1 text-[10px] text-muted-foreground/80">
        {isAriad ? (
          <Bot className="size-2.5 text-primary" />
        ) : isStakeholder ? (
          <MessageSquare className="size-2.5 text-success" />
        ) : null}
        <span className="font-medium">{message.authorLabel}</span>
        {message.channel === "team" ? (
          <span className="text-success/80">→ team</span>
        ) : message.channel === "ariad" ? (
          <span className="text-primary/80">→ Ariad</span>
        ) : null}
      </header>
      <p className="whitespace-pre-wrap text-xs leading-snug text-foreground/90">
        {message.text}
      </p>
    </li>
  );
}
