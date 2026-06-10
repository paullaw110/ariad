"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronRight,
  CornerDownRight,
  History,
  Mail,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CopilotFindingsList } from "@/components/copilot-findings-list";
import { FeedbackThread } from "@/components/feedback-thread";
import { InviteDialog, type InviteSubmission } from "@/components/invite-dialog";
import { MembersDialog } from "@/components/members-dialog";
import { RoleBadge } from "@/components/role-badge";
import { getOpenAiFindings } from "@/lib/copilot-findings";
import {
  ROLE_DEFINITIONS,
  type FeedbackItem,
  type OutcomeCollaboration,
  type Role,
  type Stakeholder,
} from "@/lib/collaboration";
import { cn } from "@/lib/utils";

type LocalFeedback = FeedbackItem & { dirty?: boolean };
type LocalStakeholder = Stakeholder & { invited?: boolean };
type Toast =
  | { kind: "accepted" | "rejected"; summary: string }
  | { kind: "invited"; summary: string }
  | { kind: "updated"; summary: string }
  | { kind: "removed"; summary: string; onUndo: () => void };

type ActivityEventKind = "left" | "accepted" | "rejected";
type ActivityEvent = {
  id: string;
  kind: ActivityEventKind;
  summary: string;
  actor: string;
  timestamp: string;
};

function buildActivityFeed(items: LocalFeedback[]): ActivityEvent[] {
  const events: ActivityEvent[] = [];
  for (const f of items) {
    if (f.status === "accepted" || f.status === "rejected") {
      events.push({
        id: `${f.id}-${f.status}`,
        kind: f.status,
        summary: f.summary,
        actor: f.decisionBy ?? "Sarah Chen",
        timestamp: f.decisionRelative ?? "—",
      });
    } else {
      events.push({
        id: `${f.id}-left`,
        kind: "left",
        summary: f.summary,
        actor: f.submittedBy,
        timestamp: f.submittedRelative,
      });
    }
  }
  return events;
}

type AriadMessage = {
  id: string;
  role: "user" | "ariad";
  body: string;
  timestamp: string;
  ctas?: { label: string; href: string }[];
};

function generateAriadResponse(
  prompt: string,
  ctx: {
    pending: LocalFeedback[];
    aiFindings: { dimensionLabel: string }[];
    outcomeId: string;
  }
): AriadMessage {
  const p = prompt.toLowerCase();
  const id = `a-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const discPending = ctx.pending.filter((c) =>
    c.section.startsWith("discovery")
  ).length;

  if (/(stuck|blocked|hold).*?(discov|going)/.test(p) || /why/.test(p)) {
    return {
      id,
      role: "ariad",
      timestamp: "just now",
      body: `Discovery is held up by ${discPending} pending change requests spanning Technology, Data, Process, and Governance. None of them block each other — they can be decided in any order. The highest-leverage one is Anika's PII column flag, because Testing & Validation regenerates from it.`,
      ctas: [
        { label: "Review change requests", href: "#change-requests" },
        {
          label: "Open Discovery",
          href: `/outcomes/${ctx.outcomeId}/discovery`,
        },
      ],
    };
  }

  if (/(accept all|accepted all|approve all|if i accept)/.test(p)) {
    return {
      id,
      role: "ariad",
      timestamp: "just now",
      body: `Accepting all ${ctx.pending.length} would trigger 12 downstream regenerations: Automate gets new KMS rules, PII masking, and cluster-aware topology; Testing & Validation gets encryption-coverage + PII regression tests; Orchestrate gets cutover sequencing. Estimated regen time: ~6 minutes. The only cost-impacting one is Anika's data-volume update (+1.8 TB ≈ +$11K/mo).`,
    };
  }

  if (/(24h|24 hour|last day|recent|today|yesterday|since|change)/.test(p)) {
    return {
      id,
      role: "ariad",
      timestamp: "just now",
      body: `In the last 24 hours: 3 new change requests landed (Anika — PII columns 3h ago; James — quarter-end freeze window 5h ago; David — Oracle RAC clusters 2h ago). Sarah Chen approved the migration coordinator assignment 20h ago. The Technology connector scan picked up 4 additional RAC clusters yesterday.`,
    };
  }

  if (/(waiting|who|stakeholder|people|owner)/.test(p)) {
    return {
      id,
      role: "ariad",
      timestamp: "just now",
      body: `Currently waiting on you (Sarah Chen): James Rodriguez (5h, freeze-window request), Anika Patel (3h, PII columns + overview metrics), David Park (2h, RAC clusters), Maria Thompson (30m, encryption controls). Nobody is downstream-blocked — all five are decisional, not dependency-locked.`,
    };
  }

  return {
    id,
    role: "ariad",
    timestamp: "just now",
    body: `I can help with active change requests, downstream impact of accepting them, recent activity, who's waiting on what, or specific findings I've surfaced. Try one of the prompt chips or ask about a specific person, dimension, or finding.`,
  };
}

const ROLE_ORDER: Role[] = ["owner", "approver", "contributor", "viewer"];

export function ActivityClient({
  collaboration,
  outcomeName,
  autoOpenInvite = false,
  variant = "standalone",
}: {
  collaboration: OutcomeCollaboration;
  outcomeName: string;
  autoOpenInvite?: boolean;
  /**
   * `home` skips the redundant "Collaboration & Roles" wrapper header — the
   * Overview page provides its own header. `standalone` keeps the original.
   */
  variant?: "home" | "standalone";
}) {
  const [feedback, setFeedback] = useState<LocalFeedback[]>(collaboration.feedback);
  const [stakeholders, setStakeholders] = useState<LocalStakeholder[]>(
    collaboration.stakeholders
  );
  const [toast, setToast] = useState<Toast | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);

  useEffect(() => {
    if (autoOpenInvite) setInviteOpen(true);
  }, [autoOpenInvite]);

  const pending = feedback.filter((f) => f.status === "pending");
  const decided = feedback.filter((f) => f.status !== "pending");
  const aiFindings = useMemo(
    () => getOpenAiFindings(collaboration.outcomeId),
    [collaboration.outcomeId]
  );

  const quickInsight = useMemo(() => {
    const discoveryPending = pending.filter((p) =>
      p.section.startsWith("discovery")
    ).length;
    if (pending.length === 0) {
      return {
        title: "All caught up.",
        body: "No change requests waiting on a decision. Move into Discovery when you're ready.",
        cta: { href: `/outcomes/${collaboration.outcomeId}/discovery`, label: "Open Discovery" },
      };
    }
    if (discoveryPending > 0) {
      const noun = discoveryPending === 1 ? "request" : "requests";
      return {
        title: `Your next move: clear the ${discoveryPending} change ${noun} blocking Discovery.`,
        body:
          aiFindings.length > 0
            ? `Once cleared, Ariad has ${aiFindings.length} follow-up ${aiFindings.length === 1 ? "finding" : "findings"} queued for review.`
            : "Decide them to advance to Orchestrate.",
        cta: { href: "#change-requests", label: "Review queue" },
      };
    }
    const noun = pending.length === 1 ? "request needs" : "requests need";
    return {
      title: `${pending.length} change ${noun} your decision.`,
      body: "Decide them to keep the outcome moving.",
      cta: { href: "#change-requests", label: "Review queue" },
    };
  }, [pending, aiFindings.length, collaboration.outcomeId]);

  const [askDraft, setAskDraft] = useState("");
  const [conversation, setConversation] = useState<AriadMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const askSuggestions = [
    "Why is Discovery stuck?",
    `What if I accepted all ${pending.length} change requests?`,
    "What changed in the last 24h?",
    "Who's blocked on what?",
  ];

  function handleAsk(override?: string) {
    const body = (override ?? askDraft).trim();
    if (!body || isThinking) return;
    setAskDraft("");
    const userMsg: AriadMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      body,
      timestamp: "just now",
    };
    setConversation((prev) => [...prev, userMsg]);
    setIsThinking(true);
    setTimeout(() => {
      const response = generateAriadResponse(body, {
        pending,
        aiFindings,
        outcomeId: collaboration.outcomeId,
      });
      setConversation((prev) => [...prev, response]);
      setIsThinking(false);
    }, 900);
  }

  function flashToast(t: Toast) {
    setToast(t);
    const ms = t.kind === "removed" ? 6000 : 3500;
    setTimeout(() => setToast((current) => (current === t ? null : current)), ms);
  }

  function decide(id: string, kind: "accepted" | "rejected") {
    setFeedback((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              status: kind,
              decisionBy: "Sarah Chen",
              decisionRelative: "just now",
              dirty: true,
            }
          : f
      )
    );
    const item = feedback.find((f) => f.id === id);
    if (item) flashToast({ kind, summary: item.summary });
  }

  function handleInvite({ stakeholder, source }: InviteSubmission) {
    const fromDirectory = source === "directory";
    setStakeholders((prev) => [
      ...prev,
      { ...stakeholder, invited: !fromDirectory },
    ]);
    flashToast({
      kind: "invited",
      summary: fromDirectory
        ? `${stakeholder.name} added as ${ROLE_DEFINITIONS[stakeholder.role].label}`
        : `${stakeholder.name} invited as ${ROLE_DEFINITIONS[stakeholder.role].label}`,
    });
  }

  function handleRoleChange(id: string, nextRole: Role) {
    setStakeholders((prev) =>
      prev.map((s) => (s.id === id ? { ...s, role: nextRole } : s))
    );
    const person = stakeholders.find((s) => s.id === id);
    if (person) {
      flashToast({
        kind: "updated",
        summary: `${person.name} is now ${ROLE_DEFINITIONS[nextRole].label}`,
      });
    }
  }

  function handleRemove(id: string) {
    const index = stakeholders.findIndex((s) => s.id === id);
    if (index === -1) return;
    const snapshot = stakeholders[index];
    setStakeholders((prev) => prev.filter((s) => s.id !== id));
    flashToast({
      kind: "removed",
      summary: `${snapshot.name} removed from this outcome`,
      onUndo: () => {
        setStakeholders((prev) => {
          if (prev.some((s) => s.id === snapshot.id)) return prev;
          const next = [...prev];
          next.splice(Math.min(index, next.length), 0, snapshot);
          return next;
        });
        setToast(null);
      },
    });
  }

  if (variant === "home") {
    const isEmpty =
      pending.length === 0 &&
      decided.length === 0 &&
      aiFindings.length === 0;

    const activityEvents = buildActivityFeed(feedback).slice(0, 4);

    return (
      <div className="flex flex-col gap-4">
        {isEmpty ? (
          /* First-visit empty state: send the user to Discovery */
          <section className="rounded-2xl border border-primary/40 bg-primary/[0.06] p-6">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Sparkles className="size-4" />
              </div>
              <div className="flex flex-col gap-2">
                <h2 className="text-base font-semibold">
                  This outcome is brand new.
                </h2>
                <p className="text-xs text-muted-foreground">
                  We haven&apos;t pulled any data in yet. Start with Discovery
                  — connect a source or answer a few interview questions, and
                  Ariad will populate the rest.
                </p>
                <Link
                  href={`/outcomes/${collaboration.outcomeId}/discovery`}
                  className="inline-flex h-8 w-fit items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Start with Discovery
                  <ArrowRight className="size-3" />
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        {/* Where to focus */}
        <section className="rounded-2xl border border-primary/30 bg-primary/[0.04]">
          <header className="flex items-center gap-2 px-4 pb-2 pt-3">
            <Sparkles className="size-3.5 text-primary" />
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-foreground/90">
              Where to focus
            </h3>
          </header>
          <div className="flex flex-col gap-2 px-4 pb-4 pt-1">
            <p className="text-sm font-semibold text-foreground">
              {quickInsight.title}
            </p>
            <p className="text-xs text-muted-foreground">{quickInsight.body}</p>
            <Link
              href={quickInsight.cta.href}
              className="mt-1 inline-flex h-7 w-fit items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              {quickInsight.cta.label}
              <ArrowRight className="size-3" />
            </Link>
          </div>
        </section>

        {/* Members */}
        <section className="rounded-2xl border border-card-border bg-card">
          <header className="flex items-center gap-2 px-4 pb-2 pt-3">
            <Users className="size-3.5 text-muted-foreground" />
            <h3 className="text-[11px] font-semibold uppercase tracking-wide">
              Members
            </h3>
            <span className="text-[10px] text-muted-foreground">
              {stakeholders.length}
            </span>
            <button
              type="button"
              onClick={() => setMembersOpen(true)}
              className="ml-auto inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              View all
              <ArrowRight className="size-3" />
            </button>
          </header>
          <div className="flex items-center gap-1.5 px-4 pb-4 pt-1">
            {stakeholders.slice(0, 4).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setMembersOpen(true)}
                title={`${s.name} · ${ROLE_DEFINITIONS[s.role].short}`}
                className="rounded-full transition-transform hover:scale-105"
                aria-label={`View team — ${s.name}, ${ROLE_DEFINITIONS[s.role].short}`}
              >
                <Avatar size="sm" className="size-8 border border-card-border">
                  <AvatarFallback
                    style={{
                      backgroundColor: `hsl(${s.avatarHue}, 35%, 30%)`,
                    }}
                    className="text-[10px] text-foreground"
                  >
                    {s.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="flex size-8 items-center justify-center rounded-full border border-dashed border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Invite member"
            >
              <UserPlus className="size-3.5" />
            </button>
          </div>
        </section>

        {/* Change requests */}
        <section
          id="change-requests"
          className="scroll-mt-24 rounded-2xl border border-card-border bg-card"
        >
          <header className="flex items-center gap-2 border-b border-border px-4 py-3">
            <MessageSquare className="size-3.5 text-muted-foreground" />
            <h3 className="text-[11px] font-semibold uppercase tracking-wide">
              Change requests
            </h3>
            <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-warning">
              {pending.length} pending
            </span>
          </header>
          {pending.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center">
              <CheckCircle2 className="size-5 text-success" />
              <p className="text-xs font-medium">Inbox zero</p>
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {pending.map((f) => (
                <CompactRequestRow
                  key={f.id}
                  item={f}
                  onAccept={() => decide(f.id, "accepted")}
                  onReject={() => decide(f.id, "rejected")}
                />
              ))}
            </ul>
          )}
        </section>

        {/* Activity */}
        <section className="rounded-2xl border border-card-border bg-card">
          <header className="flex items-center gap-2 border-b border-border px-4 py-3">
            <History className="size-3.5 text-muted-foreground" />
            <h3 className="text-[11px] font-semibold uppercase tracking-wide">
              Activity
            </h3>
          </header>
          {activityEvents.length === 0 ? (
            <p className="px-4 py-6 text-center text-[10px] text-muted-foreground">
              No activity yet.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {activityEvents.map((evt) => (
                <ActivityEventRow key={evt.id} event={evt} />
              ))}
            </ul>
          )}
        </section>

        {toast ? <ActivityToast toast={toast} /> : null}

        <InviteDialog
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          outcomeName={outcomeName}
          onInvite={handleInvite}
          existingIds={stakeholders.map((s) => s.id)}
        />

        <MembersDialog
          open={membersOpen}
          onOpenChange={setMembersOpen}
          outcomeName={outcomeName}
          members={stakeholders}
          onAddMember={() => setInviteOpen(true)}
          onRoleChange={handleRoleChange}
          onRemove={handleRemove}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        {variant === "standalone" ? (
          <div className="flex items-start justify-between gap-6">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                Collaboration &amp; Roles
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Who can change <span className="text-foreground">{outcomeName}</span>, what
                they can change, and what happens when feedback is accepted.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Users className="size-4" />
              Invite collaborator
            </button>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-md bg-primary/10 px-3 text-sm font-medium text-primary transition-colors hover:bg-primary/15"
            >
              <Users className="size-4" />
              Invite collaborator
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <StatTile
            icon={<MessageSquare className="size-4 text-warning" />}
            label="Pending requests"
            value={pending.length}
            sub="awaiting decision"
          />
          <StatTile
            icon={<Users className="size-4 text-primary" />}
            label="Active collaborators"
            value={stakeholders.length}
            sub="across 4 roles"
          />
          <StatTile
            icon={<ShieldCheck className="size-4 text-success" />}
            label="Decisions this week"
            value={decided.filter((d) => d.dirty).length + decided.length}
            sub="approvals + rejections"
          />
        </div>
      </header>

      <section
        id="change-requests"
        className="scroll-mt-24 rounded-2xl border border-card-border bg-card"
      >
        <header className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="size-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Change requests</h3>
            <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-warning">
              {pending.length} pending
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Approvers review proposed changes before they update the source of truth.
          </p>
        </header>

        {pending.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <CheckCircle2 className="size-6 text-success" />
            <p className="text-sm font-medium">Inbox zero</p>
            <p className="text-xs text-muted-foreground">
              No change requests waiting on a decision right now.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {pending.map((f) => (
              <li key={f.id}>
                <FeedbackThread
                  item={f}
                  onAccept={() => decide(f.id, "accepted")}
                  onReject={() => decide(f.id, "rejected")}
                  summary
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-card-border bg-card">
        <header className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
          <div className="flex items-center gap-2">
            <Bot className="size-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Ask Ariad</h3>
          </div>
          <p className="text-xs text-muted-foreground">
            Pull mode: ask anything about this outcome, or pick up where Ariad has flagged something.
          </p>
        </header>
        <div className="flex flex-col gap-4 px-6 py-5">
          <div className="flex items-end gap-2">
            <textarea
              value={askDraft}
              onChange={(e) => setAskDraft(e.target.value)}
              placeholder="Ask Ariad about this outcome…"
              rows={2}
              className="flex-1 resize-none rounded-md border border-input bg-background/40 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            <button
              type="button"
              disabled={!askDraft.trim()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="size-3.5" />
              Ask
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
              Try
            </span>
            {askSuggestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setAskDraft(q)}
                className="rounded-full border border-card-border bg-background/40 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {q}
              </button>
            ))}
          </div>

          {aiFindings.length > 0 ? (
            <>
              <div className="flex items-center gap-2 border-t border-border pt-4">
                <Sparkles className="size-3.5 text-primary" />
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground/70">
                  Ariad has flagged
                </span>
                <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                  {aiFindings.length} open
                </span>
              </div>
              <CopilotFindingsList
                items={aiFindings}
                outcomeId={collaboration.outcomeId}
              />
            </>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-card-border bg-card">
        <header className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Stakeholders</h3>
            <span className="text-xs text-muted-foreground">
              {stakeholders.length} people
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Contributors suggest. Approvers validate. Owner finalizes.
          </p>
        </header>
        <StakeholderTable stakeholders={stakeholders} />
      </section>

      <section className="rounded-2xl border border-card-border bg-card">
        <header className="flex items-center gap-2 border-b border-border px-6 py-4">
          <ShieldCheck className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Role reference</h3>
        </header>
        <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
          {ROLE_ORDER.map((id) => {
            const r = ROLE_DEFINITIONS[id];
            return (
              <div
                key={id}
                className="flex flex-col gap-3 rounded-lg border border-card-border bg-background/40 p-4"
              >
                <div className="flex items-center justify-between">
                  <RoleBadge role={id} />
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {stakeholders.filter((s) => s.role === id).length} active
                  </span>
                </div>
                <p className="text-sm font-medium">{r.label}</p>
                <p className="text-xs text-muted-foreground">{r.description}</p>
                <ul className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                  {r.permissions.map((p) => (
                    <li key={p} className="flex items-start gap-1.5">
                      <Check className="mt-0.5 size-3 shrink-0 text-success" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-card-border bg-card">
        <header className="flex items-center gap-2 border-b border-border px-6 py-4">
          <History className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">Decision history</h3>
          <span className="text-xs text-muted-foreground">
            {decided.length} {decided.length === 1 ? "entry" : "entries"}
          </span>
        </header>
        {decided.length === 0 ? (
          <p className="px-6 py-8 text-center text-xs text-muted-foreground">
            No decisions recorded yet.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {decided.map((f) => (
              <DecisionRow key={f.id} item={f} />
            ))}
          </ul>
        )}
      </section>

      {toast ? <ActivityToast toast={toast} /> : null}

      <InviteDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        outcomeName={outcomeName}
        onInvite={handleInvite}
      />
    </div>
  );
}

function ConversationMessage({ msg }: { msg: AriadMessage }) {
  if (msg.role === "user") {
    return (
      <li className="flex justify-end">
        <div className="max-w-[85%] rounded-lg bg-primary/15 px-3 py-1.5">
          <p className="whitespace-pre-wrap text-xs text-foreground/90">
            {msg.body}
          </p>
        </div>
      </li>
    );
  }
  return (
    <li className="flex flex-col gap-1.5 rounded-lg border border-primary/30 bg-primary/[0.04] px-3 py-2">
      <header className="flex items-center gap-1.5">
        <Bot className="size-3 text-primary" />
        <span className="text-[10px] font-medium uppercase tracking-wide text-primary">
          Ariad
        </span>
        <span className="text-[10px] text-muted-foreground">
          · {msg.timestamp}
        </span>
      </header>
      <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
        {msg.body}
      </p>
      {msg.ctas && msg.ctas.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {msg.ctas.map((c) => (
            <Link
              key={c.href + c.label}
              href={c.href}
              className="inline-flex h-6 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {c.label}
              <ArrowRight className="size-3" />
            </Link>
          ))}
        </div>
      ) : null}
    </li>
  );
}

function CompactRequestRow({
  item,
  onAccept,
  onReject,
}: {
  item: LocalFeedback;
  onAccept: () => void;
  onReject: () => void;
}) {
  return (
    <li className="flex flex-col gap-1.5 px-4 py-3">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Avatar size="sm" className="size-6 shrink-0">
            <AvatarFallback className="text-[10px]">
              {item.submittedBy
                .split(" ")
                .map((p) => p[0])
                .join("")
                .slice(0, 2)}
            </AvatarFallback>
          </Avatar>
          <span className="truncate text-xs font-medium">
            {item.submittedBy}
          </span>
          <RoleBadge role={item.submittedByRole} size="sm" />
          <span className="shrink-0 text-[10px] text-muted-foreground">
            · {item.submittedRelative}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onReject}
            className="inline-flex h-6 items-center gap-1 rounded-md border border-card-border bg-card/40 px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <X className="size-3" />
            Reject
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="inline-flex h-6 items-center gap-1 rounded-md bg-primary px-2 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Check className="size-3" />
            Accept
          </button>
        </div>
      </header>
      <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
        <CornerDownRight className="size-2.5" />
        <span>
          {item.targetStepLabel} ·{" "}
          <span className="text-foreground/80">{item.targetSection}</span>
        </span>
      </p>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <ChevronRight className="size-3 shrink-0 text-muted-foreground" />
          <p className="truncate text-xs text-foreground/90">{item.summary}</p>
        </div>
        {item.rationale ? (
          <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] text-warning">
            <MessageSquare className="size-2.5" />2
          </span>
        ) : null}
      </div>
    </li>
  );
}

function ActivityEventRow({ event }: { event: ActivityEvent }) {
  const conf =
    event.kind === "accepted"
      ? {
          chip: "bg-success/15 text-success",
          icon: <Check className="size-3" />,
          title: (
            <>
              <span className="text-muted-foreground">Change to </span>
              <span className="font-medium">&ldquo;{event.summary}&rdquo;</span>
            </>
          ),
          subtitle: `Approved by ${event.actor}`,
        }
      : event.kind === "rejected"
      ? {
          chip: "bg-destructive/15 text-destructive",
          icon: <X className="size-3" />,
          title: (
            <>
              <span className="text-muted-foreground">Change to </span>
              <span className="font-medium">&ldquo;{event.summary}&rdquo;</span>
            </>
          ),
          subtitle: `Rejected by ${event.actor}`,
        }
      : {
          chip: "bg-warning/15 text-warning",
          icon: <MessageSquare className="size-3" />,
          title: (
            <>
              <span className="text-muted-foreground">Feedback </span>
              <span className="font-medium">&ldquo;{event.summary}&rdquo;</span>
            </>
          ),
          subtitle: `Left by ${event.actor}`,
        };

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
          conf.chip
        )}
      >
        {conf.icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-xs leading-snug">{conf.title}</p>
        <p className="text-[10px] text-muted-foreground">{conf.subtitle}</p>
      </div>
      <span className="shrink-0 text-[10px] text-muted-foreground">
        {event.timestamp}
      </span>
    </li>
  );
}

function StatTile({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-card-border bg-card/60 px-4 py-3">
      <div>
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{sub}</p>
      </div>
      <div className="flex size-9 items-center justify-center rounded-lg bg-background/60">
        {icon}
      </div>
    </div>
  );
}

function FeedbackCard({
  item,
  onAccept,
  onReject,
}: {
  item: LocalFeedback;
  onAccept: () => void;
  onReject: () => void;
}) {
  const hasImpact = item.downstreamImpact.length > 0;
  return (
    <li className="flex flex-col gap-4 px-6 py-5">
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
            <p className="text-xs text-muted-foreground">
              Submitted to {item.targetStepLabel} · {item.targetSection}
            </p>
          </div>
        </div>
      </header>

      <p className="text-sm font-medium text-foreground">{item.summary}</p>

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

      {item.rationale ? (
        <div className="flex flex-col gap-1 rounded-lg border border-border bg-background/40 p-3">
          <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
            Rationale
          </span>
          <p className="text-xs leading-relaxed text-foreground/80">{item.rationale}</p>
        </div>
      ) : null}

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

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onReject}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background/40 px-3 text-sm font-medium text-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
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
    </li>
  );
}

function StakeholderTable({ stakeholders }: { stakeholders: LocalStakeholder[] }) {
  const ordered = useMemo(
    () =>
      [...stakeholders].sort(
        (a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role)
      ),
    [stakeholders]
  );

  return (
    <div className="overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-6 py-3 text-left font-medium">Person</th>
            <th className="px-6 py-3 text-left font-medium">Role</th>
            <th className="px-6 py-3 text-left font-medium">Email</th>
            <th className="px-6 py-3 text-left font-medium">Last active</th>
            <th className="px-6 py-3" />
          </tr>
        </thead>
        <tbody>
          {ordered.map((s) => (
            <tr
              key={s.id}
              className="border-b border-border last:border-0 transition-colors hover:bg-accent/30"
            >
              <td className="px-6 py-3">
                <div className="flex items-center gap-3">
                  <Avatar size="sm">
                    <AvatarFallback
                      style={{ backgroundColor: `hsl(${s.avatarHue}, 35%, 30%)` }}
                      className="text-foreground"
                    >
                      {s.name
                        .split(" ")
                        .map((p) => p[0])
                        .join("")
                        .slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium leading-tight">{s.name}</span>
                      {s.invited ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-1.5 py-0 text-[10px] font-medium text-primary">
                          <UserPlus className="size-2.5" />
                          Pending invite
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs text-muted-foreground">{s.title}</span>
                  </div>
                </div>
              </td>
              <td className="px-6 py-3">
                <RoleBadge role={s.role} />
              </td>
              <td className="px-6 py-3 text-xs text-muted-foreground">{s.email}</td>
              <td className="px-6 py-3 text-xs text-muted-foreground">
                {s.lastActiveRelative}
              </td>
              <td className="px-6 py-3 text-right">
                <button
                  type="button"
                  className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  Manage
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DecisionRow({ item }: { item: LocalFeedback }) {
  const accepted = item.status === "accepted";
  return (
    <li className="flex items-center gap-4 px-6 py-3 text-sm">
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-full",
          accepted ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
        )}
      >
        {accepted ? <Check className="size-3.5" /> : <X className="size-3.5" />}
      </span>
      <div className="flex flex-1 flex-col">
        <span className="text-sm">
          <span className="font-medium">{item.submittedBy}</span>
          <span className="text-muted-foreground"> proposed </span>
          <span className="text-foreground">"{item.summary}"</span>
        </span>
        <span className="text-xs text-muted-foreground">
          {accepted ? "Accepted" : "Rejected"} by {item.decisionBy ?? "Sarah Chen"} ·{" "}
          {item.decisionRelative ?? "—"} · target: {item.targetStepLabel}
        </span>
      </div>
    </li>
  );
}

function ActivityToast({ toast }: { toast: Toast }) {
  const conf =
    toast.kind === "accepted"
      ? {
          border: "border-success/40 bg-success/10",
          chip: "bg-success/20 text-success",
          icon: <Check className="size-4" />,
          title: "Accepted — regenerating downstream",
        }
      : toast.kind === "rejected"
      ? {
          border: "border-destructive/40 bg-destructive/10",
          chip: "bg-destructive/20 text-destructive",
          icon: <X className="size-4" />,
          title: "Rejected",
        }
      : toast.kind === "removed"
      ? {
          border: "border-destructive/40 bg-destructive/10",
          chip: "bg-destructive/20 text-destructive",
          icon: <X className="size-4" />,
          title: "Member removed",
        }
      : toast.kind === "updated"
      ? {
          border: "border-primary/40 bg-primary/10",
          chip: "bg-primary/20 text-primary",
          icon: <Check className="size-4" />,
          title: "Role updated",
        }
      : {
          border: "border-primary/40 bg-primary/10",
          chip: "bg-primary/20 text-primary",
          icon: <Mail className="size-4" />,
          title: "Invite sent",
        };

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-50">
      <div
        className={cn(
          "pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg text-foreground",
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
          <p className="text-sm font-medium">{conf.title}</p>
          <p className="text-xs text-muted-foreground">{toast.summary}</p>
        </div>
        {toast.kind === "removed" ? (
          <button
            type="button"
            onClick={toast.onUndo}
            className="ml-2 inline-flex h-7 shrink-0 items-center rounded-md border border-card-border bg-card/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
          >
            Undo
          </button>
        ) : null}
      </div>
    </div>
  );
}
