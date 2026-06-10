"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  MessageSquare,
  Send,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";

import { MessageRow } from "@/components/finding-conversation-pane";
import type { Stakeholder } from "@/lib/collaboration";
import type { DiscoveryFinding, ProcessAutomation } from "@/lib/discovery";
import { effectiveFinding, useDiscoveryState } from "@/lib/discovery-state";
import {
  useFindingConversation,
  useFindingConversations,
  type ConversationChannel,
} from "@/lib/finding-conversation-store";
import { unfocusFinding } from "@/lib/finding-focus";
import { scrollToFinding } from "@/lib/scroll-helpers";
import type { DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

type Tab = "assistant" | "threads";

/**
 * Item-scoped rail body, chat-forward (per the Ariad/Feedback Figma):
 *   - Header: title + compact Reject / Confirm + close.
 *   - Detail card: identity + metadata + description (fixed at top).
 *   - Tabs: Assistant (Ariad chat) / Threads (team).
 *   - Persistent composer pinned at the bottom; sends to the active tab's
 *     channel via the finding-conversation store.
 */
export function FindingDetailPane({
  finding,
  dimensionId,
  dimensionLabel,
  stakeholders,
  onBack,
  onClose,
}: {
  finding: DiscoveryFinding;
  dimensionId: DimensionId;
  dimensionLabel: string;
  stakeholders: Stakeholder[];
  onBack: () => void;
  onClose: () => void;
}) {
  const discovery = useDiscoveryState();
  const live = effectiveFinding(finding, discovery);
  const convo = useFindingConversation(finding.id);
  const { sendUserMessage, resolvePatch } = useFindingConversations();

  const status =
    discovery.findingConfirmation.get(finding.id) ??
    (live.status === "confirmed" ? "confirmed" : "pending");
  const isConfirmed = status === "confirmed";
  const isRejected = status === "rejected";

  const [tab, setTab] = useState<Tab>("assistant");
  const [draft, setDraft] = useState("");
  const feedRef = useRef<HTMLDivElement>(null);

  const messages = convo?.messages ?? [];
  const ariadMessages = messages.filter(
    (m) => m.role === "ariad" || (m.role === "user" && m.channel === "ariad")
  );
  const teamMessages = messages.filter(
    (m) => m.role === "stakeholder" || (m.role === "user" && m.channel === "team")
  );
  const shown = tab === "assistant" ? ariadMessages : teamMessages;
  const activeChannel: ConversationChannel = tab === "assistant" ? "ariad" : "team";

  // Stakeholders aren't messaged in this prototype build — quiet the linter.
  void stakeholders;

  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [shown.length, tab]);

  function send() {
    if (!draft.trim()) return;
    sendUserMessage(finding, draft, activeChannel);
    setDraft("");
  }

  const isProcess = Boolean(live.processSteps && live.processSteps.length > 0);

  return (
    <div className="flex h-full flex-col">
      {/* Header — title + decision + close. */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-sidebar-border px-3 py-2">
        <div className="flex min-w-0 flex-col">
          <button
            type="button"
            onClick={() => {
              onBack();
              unfocusFinding();
            }}
            className="w-fit text-left text-[10px] uppercase tracking-wide text-muted-foreground/70 transition-colors hover:text-foreground"
            title="Back to dimension view"
          >
            {dimensionLabel}
          </button>
          <button
            type="button"
            onClick={() => scrollToFinding(finding.id)}
            className="truncate text-left text-xs font-semibold hover:underline"
            title="Scroll to finding on page"
          >
            {live.title}
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {isConfirmed || isRejected ? (
            <>
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[11px] font-medium",
                  isConfirmed ? "text-success" : "text-muted-foreground"
                )}
              >
                {isConfirmed ? <Check className="size-3" /> : <X className="size-3" />}
                {isConfirmed ? "Approved" : "Rejected"}
              </span>
              <button
                type="button"
                onClick={() => discovery.setFindingConfirmation(finding.id, "pending")}
                className="inline-flex h-6 items-center rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                Undo
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => discovery.setFindingConfirmation(finding.id, "rejected")}
                title="Reject"
                className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => discovery.setFindingConfirmation(finding.id, "confirmed")}
                className="inline-flex h-6 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Check className="size-3" />
                Confirm
              </button>
            </>
          )}
          <span className="mx-0.5 h-4 w-px bg-sidebar-border" aria-hidden />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      </header>

      {/* Detail card — identity + metadata + description + (for processes) the
          Process Flow + Identified Issues. Fixed at the top, capped so it can't
          squeeze the conversation; scrolls internally if it runs long. */}
      <div className="flex max-h-[58%] shrink-0 flex-col gap-2 overflow-y-auto border-b border-sidebar-border bg-card/40 px-4 py-3">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-sm font-semibold leading-tight">{live.title}</span>
            {live.category ? (
              <span className="text-xs text-muted-foreground">{live.category}</span>
            ) : null}
          </div>
          {live.version || live.location ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {[live.version, live.location].filter(Boolean).map((part, i) => (
                <span key={i} className="flex items-center gap-2">
                  {i > 0 ? <span className="h-2.5 w-px bg-border" aria-hidden /> : null}
                  {part}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        {live.description ? (
          <p className="text-xs leading-relaxed text-foreground/90">{live.description}</p>
        ) : null}
        {isProcess ? (
          <div className="flex flex-col gap-3 pt-1">
            <CollapsibleSection title="Process Flow" icon={Workflow} defaultOpen>
              <ProcessFlowBody
                steps={live.processSteps!}
                throughput={live.processThroughput}
                avgDuration={live.processAvgDuration}
              />
            </CollapsibleSection>
            {live.processIssues && live.processIssues.length > 0 ? (
              <CollapsibleSection
                title="Identified Issues"
                icon={AlertTriangle}
                tone="warning"
                count={live.processIssues.length}
                defaultOpen
              >
                <IdentifiedIssuesBody issues={live.processIssues} />
              </CollapsibleSection>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Tabs. */}
      <div className="flex shrink-0 items-center gap-1 border-b border-sidebar-border px-2">
        <TabBtn
          active={tab === "assistant"}
          onClick={() => setTab("assistant")}
          icon={<Sparkles className="size-3.5" />}
          count={ariadMessages.length}
        >
          Assistant
        </TabBtn>
        <TabBtn
          active={tab === "threads"}
          onClick={() => setTab("threads")}
          count={teamMessages.length}
        >
          Threads
        </TabBtn>
      </div>

      {/* Conversation feed. */}
      <div ref={feedRef} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
        {shown.length === 0 ? (
          <EmptyConversation tab={tab} />
        ) : (
          <ol className="flex flex-col gap-2">
            {shown.map((m) => (
              <MessageRow
                key={m.id}
                message={m}
                finding={live}
                onApply={() => resolvePatch(finding.id, m.id, "applied")}
                onDiscard={() => resolvePatch(finding.id, m.id, "discarded")}
              />
            ))}
          </ol>
        )}
      </div>

      {/* Persistent composer — sends to the active tab's channel. */}
      <div className="flex shrink-0 items-center gap-1.5 border-t border-sidebar-border p-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={
            tab === "assistant"
              ? "Ask Ariad about this…"
              : "Message the team…"
          }
          className="h-8 flex-1 rounded-lg border border-input bg-card/40 px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        />
        <button
          type="button"
          onClick={send}
          disabled={!draft.trim()}
          aria-label="Send"
          className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
        >
          <Send className="size-4" />
        </button>
      </div>
    </div>
  );
}

function EmptyConversation({ tab }: { tab: Tab }) {
  return (
    <div className="m-auto flex max-w-[260px] flex-col items-center gap-1.5 text-center">
      <div className="flex size-8 items-center justify-center rounded-full bg-primary/15">
        {tab === "assistant" ? (
          <Sparkles className="size-4 text-primary" />
        ) : (
          <MessageSquare className="size-4 text-primary" />
        )}
      </div>
      <p className="text-xs font-medium">
        {tab === "assistant" ? "Ask Ariad about this" : "No team messages yet"}
      </p>
      <p className="text-[10px] leading-snug text-muted-foreground">
        {tab === "assistant"
          ? "Tell Ariad what's off and it'll propose a structured update, or just ask a question."
          : "Message the team to ask for clarification or flag something on this finding."}
      </p>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  icon,
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "-mb-px inline-flex items-center gap-1.5 border-b-2 px-2 py-2 text-sm font-medium transition-colors",
        active
          ? "border-primary text-primary"
          : "border-transparent text-muted-foreground hover:text-foreground"
      )}
    >
      {icon}
      {children}
      {count && count > 0 ? (
        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-border bg-background px-1 text-[10px] font-medium text-foreground">
          {count}
        </span>
      ) : null}
    </button>
  );
}

function CollapsibleSection({
  title,
  icon: Icon,
  count,
  tone = "muted",
  defaultOpen = false,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
  tone?: "muted" | "warning" | "primary";
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const toneClass =
    tone === "warning"
      ? "text-warning/90"
      : tone === "primary"
      ? "text-primary/80"
      : "text-muted-foreground/70";
  return (
    <section className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={cn(
          "flex items-center gap-1.5 text-[10px] uppercase tracking-wide transition-colors hover:opacity-80",
          toneClass
        )}
      >
        <Icon className="size-3" />
        {title}
        {count != null ? (
          <span className="rounded-full bg-muted/60 px-1.5 text-[9px] font-semibold normal-case tracking-normal text-muted-foreground">
            {count}
          </span>
        ) : null}
        <ChevronDown
          className={cn("ml-auto size-3 transition-transform", open ? "" : "-rotate-90")}
        />
      </button>
      {open ? children : null}
    </section>
  );
}

const AUTOMATION_BADGE: Record<
  ProcessAutomation,
  { label: string; className: string }
> = {
  manual: { label: "Manual", className: "border-destructive/40 bg-destructive/10 text-destructive" },
  automated: { label: "Automated", className: "border-success/40 bg-success/10 text-success" },
  "semi-auto": { label: "Semi-auto", className: "border-warning/40 bg-warning/10 text-warning" },
};

function ProcessFlowBody({
  steps,
  throughput,
  avgDuration,
}: {
  steps: NonNullable<DiscoveryFinding["processSteps"]>;
  throughput?: string;
  avgDuration?: string;
}) {
  const meta = [throughput, avgDuration, `${steps.length} steps`].filter(
    Boolean
  ) as string[];
  return (
    <div className="flex flex-col gap-2">
      {meta.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
          {meta.map((m, i) => (
            <span key={i} className="flex items-center gap-2">
              {i > 0 ? <span className="h-2.5 w-px bg-border" aria-hidden /> : null}
              {m}
            </span>
          ))}
        </div>
      ) : null}
      <ol className="flex flex-col">
        {steps.map((step, i) => {
          const badge = AUTOMATION_BADGE[step.automation];
          const sub = [step.owner, step.duration].filter(Boolean).join(" · ");
          return (
            <li key={i} className="flex gap-2.5">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "mt-1 size-2 shrink-0 rounded-full",
                    step.flagged
                      ? "bg-destructive"
                      : step.automation === "automated"
                      ? "bg-success"
                      : "bg-primary/60"
                  )}
                />
                {i < steps.length - 1 ? (
                  <span className="my-0.5 w-px flex-1 bg-border" />
                ) : null}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5 pb-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium leading-tight">{step.name}</span>
                  <div className="flex shrink-0 items-center gap-1">
                    {step.flagged ? (
                      <AlertTriangle className="size-3 text-destructive" />
                    ) : null}
                    <span
                      className={cn(
                        "inline-flex items-center rounded-md border px-1.5 py-0 text-[9px] font-medium",
                        badge.className
                      )}
                    >
                      {badge.label}
                    </span>
                  </div>
                </div>
                {sub ? (
                  <span className="text-[10px] text-muted-foreground">{sub}</span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function IdentifiedIssuesBody({ issues }: { issues: string[] }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {issues.map((issue, i) => (
        <li
          key={i}
          className="flex items-start gap-2 rounded-md border border-warning/25 bg-warning/[0.05] px-2.5 py-1.5 text-[11px] leading-snug text-foreground/90"
        >
          <AlertTriangle className="mt-0.5 size-3 shrink-0 text-warning" />
          <span>{issue}</span>
        </li>
      ))}
    </ul>
  );
}
