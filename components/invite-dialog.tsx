"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Mail, Plus, Search, Send, UserPlus, X } from "lucide-react";

import { RoleBadge } from "@/components/role-badge";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  getOrgDirectory,
  ROLE_DEFINITIONS,
  type Role,
  type Stakeholder,
} from "@/lib/collaboration";
import { DISCOVERY_DIMENSIONS, type DimensionId } from "@/lib/section-state";
import { cn } from "@/lib/utils";

const ROLES: Role[] = ["owner", "approver", "contributor", "viewer"];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface InviteSubmission {
  stakeholder: Stakeholder;
  dimensions: DimensionId[];
  message: string;
  /** Was this an existing org member, or a brand-new email invite? */
  source: "directory" | "invite";
}

type Mode = "directory" | "invite";

export function InviteDialog({
  open,
  onOpenChange,
  outcomeName,
  onInvite,
  defaultRole = "contributor",
  /** Stakeholders already on this outcome — excluded from the directory list. */
  existingIds = [],
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  outcomeName: string;
  onInvite: (submission: InviteSubmission) => void;
  defaultRole?: Role;
  existingIds?: string[];
}) {
  const [mode, setMode] = useState<Mode>("directory");

  useEffect(() => {
    if (!open) setMode("directory");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            {mode === "invite" ? (
              <button
                type="button"
                onClick={() => setMode("directory")}
                aria-label="Back to team directory"
                className="flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" />
              </button>
            ) : (
              <UserPlus className="size-4" />
            )}
            {mode === "directory" ? "Add member" : "Invite by email"}
          </DialogTitle>
          <DialogDescription>
            {mode === "directory" ? (
              <>
                Add an existing team member to{" "}
                <span className="text-foreground">{outcomeName}</span>.
              </>
            ) : (
              <>
                Send an invite to someone not yet in the org directory.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {mode === "directory" ? (
          <DirectoryMode
            existingIds={existingIds}
            defaultRole={defaultRole}
            onAdd={(submission) => onInvite(submission)}
            onSwitchToInvite={() => setMode("invite")}
          />
        ) : (
          <InviteMode
            defaultRole={defaultRole}
            onInvite={(submission) => {
              onInvite(submission);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function DirectoryMode({
  existingIds,
  defaultRole,
  onAdd,
  onSwitchToInvite,
}: {
  existingIds: string[];
  defaultRole: Role;
  onAdd: (submission: InviteSubmission) => void;
  onSwitchToInvite: () => void;
}) {
  const [query, setQuery] = useState("");
  const [justAdded, setJustAdded] = useState<string[]>([]);

  const directory = useMemo(() => getOrgDirectory(), []);
  const excluded = useMemo(
    () => new Set([...existingIds, ...justAdded]),
    [existingIds, justAdded]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const available = directory.filter((p) => !excluded.has(p.id));
    if (!q) return available;
    return available.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q)
    );
  }, [directory, excluded, query]);

  function handleAdd(person: Stakeholder, role: Role) {
    onAdd({
      stakeholder: {
        ...person,
        role,
        lastActiveRelative: "Just added",
      },
      dimensions: [],
      message: "",
      source: "directory",
    });
    setJustAdded((prev) => [...prev, person.id]);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, or title"
          autoFocus
          className="pl-8"
        />
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="font-medium uppercase tracking-wide text-muted-foreground">
          Available team members
        </span>
        <span className="text-muted-foreground">{filtered.length}</span>
      </div>

      <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <li className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-card-border px-4 py-6 text-center">
            <p className="text-xs text-muted-foreground">
              {query
                ? `No team members match "${query}".`
                : "Everyone in the directory is already on this outcome."}
            </p>
            <button
              type="button"
              onClick={onSwitchToInvite}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Mail className="size-3" />
              Invite by email
            </button>
          </li>
        ) : (
          filtered.map((p) => (
            <DirectoryRow
              key={p.id}
              person={p}
              defaultRole={defaultRole}
              onAdd={(role) => handleAdd(p, role)}
            />
          ))
        )}
      </ul>

      <div className="flex items-center justify-between border-t border-border pt-3">
        <p className="text-xs text-muted-foreground">Don&apos;t see them?</p>
        <button
          type="button"
          onClick={onSwitchToInvite}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Mail className="size-3" />
          Invite by email
        </button>
      </div>

      <DialogFooter>
        <DialogClose
          render={
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Done
            </button>
          }
        />
      </DialogFooter>
    </div>
  );
}

function DirectoryRow({
  person,
  defaultRole,
  onAdd,
}: {
  person: Stakeholder;
  defaultRole: Role;
  onAdd: (role: Role) => void;
}) {
  const [role, setRole] = useState<Role>(defaultRole);
  const initials = person.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <li className="flex items-center gap-3 rounded-lg border border-card-border bg-card/40 px-3 py-2 transition-colors hover:bg-accent/30">
      <Avatar size="sm" className="size-8 shrink-0">
        <AvatarFallback
          style={{ backgroundColor: `hsl(${person.avatarHue}, 35%, 30%)` }}
          className="text-[11px] text-foreground"
        >
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{person.name}</span>
        <span className="truncate text-[11px] text-muted-foreground">
          {person.title}
        </span>
      </div>
      <select
        value={role}
        onChange={(e) => setRole(e.target.value as Role)}
        aria-label={`Role for ${person.name}`}
        className="h-7 rounded-md border border-card-border bg-card/40 px-1.5 text-xs text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {ROLE_DEFINITIONS[r].short}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => onAdd(role)}
        aria-label={`Add ${person.name}`}
        className="inline-flex h-7 items-center gap-1 rounded-md bg-primary px-2 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <Plus className="size-3" />
        Add
      </button>
    </li>
  );
}

function InviteMode({
  defaultRole,
  onInvite,
}: {
  defaultRole: Role;
  onInvite: (submission: InviteSubmission) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<Role>(defaultRole);
  const [dimensions, setDimensions] = useState<DimensionId[]>([]);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const nameError = submitted && name.trim().length < 2 ? "Enter a name" : null;
  const emailError =
    submitted && !EMAIL_RE.test(email.trim()) ? "Enter a valid email" : null;
  const canSubmit = name.trim().length >= 2 && EMAIL_RE.test(email.trim());

  function toggleDimension(d: DimensionId) {
    setDimensions((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (!canSubmit) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const slug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const stakeholder: Stakeholder = {
      id: `${slug}-${Date.now().toString(36).slice(-4)}`,
      name: cleanName,
      title: title.trim() || ROLE_DEFINITIONS[role].label,
      email: cleanEmail,
      role,
      avatarHue: Math.floor(Math.random() * 360),
      lastActiveRelative: "Pending invite",
    };

    onInvite({
      stakeholder,
      dimensions: role === "contributor" ? dimensions : [],
      message: message.trim(),
      source: "invite",
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Field label="Name" error={nameError}>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jamie Cole"
          autoFocus
          aria-invalid={!!nameError}
        />
      </Field>

      <Field label="Email" error={emailError}>
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jamie.cole@broadcom.com"
          aria-invalid={!!emailError}
        />
      </Field>

      <Field label="Title (optional)">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Senior Data Engineer"
        />
      </Field>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Role
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {ROLES.map((r) => {
            const def = ROLE_DEFINITIONS[r];
            const active = role === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                aria-pressed={active}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors",
                  active
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-card-border bg-card/40 text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <RoleBadge role={r} size="sm" />
                  {active ? (
                    <span className="text-[10px] uppercase tracking-wide text-primary">
                      Selected
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] leading-snug text-muted-foreground">
                  {def.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {role === "contributor" ? (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Scope to dimensions (optional)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {DISCOVERY_DIMENSIONS.map((d) => {
              const active = dimensions.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDimension(d.id)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "bg-success/15 text-success"
                      : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Leave empty to give access to all dimensions.
          </p>
        </div>
      ) : null}

      <Field label="Message (optional)">
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="A short note for the invitee."
          rows={2}
        />
      </Field>

      <DialogFooter>
        <DialogClose
          render={
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-card-border bg-card/40 px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" />
              Cancel
            </button>
          }
        />
        <button
          type="submit"
          disabled={submitted && !canSubmit}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Send className="size-3.5" />
          Send invite
        </button>
      </DialogFooter>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </label>
      {children}
      {error ? <span className="text-[11px] text-destructive">{error}</span> : null}
    </div>
  );
}
