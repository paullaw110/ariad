"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  History,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { FeedbackThread } from "@/components/feedback-thread";
import { InviteDialog, type InviteSubmission } from "@/components/invite-dialog";
import { RoleBadge } from "@/components/role-badge";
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
  | { kind: "invited"; summary: string };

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

  useEffect(() => {
    if (autoOpenInvite) setInviteOpen(true);
  }, [autoOpenInvite]);

  const pending = feedback.filter((f) => f.status === "pending");
  const decided = feedback.filter((f) => f.status !== "pending");

  function flashToast(t: Toast) {
    setToast(t);
    setTimeout(() => setToast(null), 3500);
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

  function handleInvite({ stakeholder }: InviteSubmission) {
    setStakeholders((prev) => [...prev, { ...stakeholder, invited: true }]);
    flashToast({
      kind: "invited",
      summary: `${stakeholder.name} invited as ${ROLE_DEFINITIONS[stakeholder.role].label}`,
    });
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
            label="Pending feedback"
            value={pending.length}
            sub={pending.length === 1 ? "awaiting decision" : "awaiting decision"}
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

      <section className="rounded-2xl border border-card-border bg-card">
        <header className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="size-4 text-muted-foreground" />
            <h3 className="text-sm font-semibold">Feedback queue</h3>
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
              No feedback waiting on a decision right now.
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
                />
              </li>
            ))}
          </ul>
        )}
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
      </div>
    </div>
  );
}
